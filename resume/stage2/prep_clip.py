#!/usr/bin/env python3
"""Turn a raw recording into a resume clip, then rebuild media/clips.js.

    python3 resume/stage2/prep_clip.py RAW_VIDEO VIEW_ID [--from 0:02] [--to 0:44]
                                       [--poster-at 3] [--captions take.srt]
    python3 resume/stage2/prep_clip.py --rebuild      # only regenerate media/clips.js

VIEW_ID is the panel view the clip belongs to: overview, role:bloomberg, metric:staleness,
concept:sdbg, skill:kafka ... (the same ids as data.js). Writes, under resume/media/:

    <view>.mp4   H.264 + AAC, at most 1280x720, 30 fps, loudness-normalised, streams from the start
    <view>.jpg   poster frame
    <view>.vtt   captions: from --captions (.srt or .vtt), else transcribed with whisper if installed

AI-rendered clips (stage2/gen_clip.py) go through the same steps and also keep <view>.ai.txt, the
script they were rendered from; the player labels those clips as AI-generated. Preparing a real
recording for a view removes that file. Needs ffmpeg. Captions are optional but strongly recommended, because hover playback is muted.
Standard library only.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
RESUME = os.path.dirname(HERE)
MEDIA = os.path.join(RESUME, "media")
MANIFEST = os.path.join(MEDIA, "clips.js")


def die(msg):
    sys.exit(f"prep_clip: {msg}")


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


def check_ffmpeg():
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            die(f"{tool} not found. Install it with:  brew install ffmpeg")
        r = subprocess.run([tool, "-version"], capture_output=True, text=True)
        if r.returncode != 0:
            first = (r.stderr or r.stdout).strip().splitlines()[:1]
            die(f"{tool} is installed but does not start ({first[0] if first else 'unknown error'}).\n"
                "Repair it with:  brew upgrade ffmpeg")


def probe(path):
    out = run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", path],
              capture_output=True, text=True).stdout
    info = json.loads(out)
    video = next((s for s in info["streams"] if s.get("codec_type") == "video"), None)
    if not video:
        die(f"{path} has no video stream")
    num, _, den = (video.get("avg_frame_rate") or "0/1").partition("/")
    return {
        "fps": float(num) / float(den or 1) if float(den or 1) else 0.0,
        "audio": any(s.get("codec_type") == "audio" for s in info["streams"]),
        "duration": float(info["format"].get("duration") or 0),
        "w": int(video["width"]),
        "h": int(video["height"]),
    }


def resume_index():
    """View ids and a vocabulary hint for the transcriber, read from data.js with node (optional)."""
    if not shutil.which("node"):
        return None, ""
    js = ("globalThis.window={};require(process.argv[1]);const R=window.RESUME;"
          "const views=['overview',...R.roles.map(r=>'role:'+r.id),"
          "...Object.keys(R.skills).map(k=>'skill:'+k),...Object.keys(R.metrics).map(k=>'metric:'+k),"
          "...Object.keys(R.concepts).map(k=>'concept:'+k)];"
          "const words=[R.person.name,...R.roles.map(r=>r.company),...Object.values(R.skills).map(s=>s.label)];"
          "console.log(JSON.stringify({views,words}))")
    r = subprocess.run(["node", "-e", js, os.path.join(RESUME, "data.js")], capture_output=True, text=True)
    if r.returncode != 0:
        return None, ""
    data = json.loads(r.stdout)
    return set(data["views"]), ", ".join(dict.fromkeys(data["words"])) + "."


def slug(view):
    return view.replace(":", "-")


def view_of(stem):
    return stem if stem == "overview" else stem.replace("-", ":", 1)


def encode(src, dst, info, start, end):
    vf = ("scale=w=1280:h=720:force_original_aspect_ratio=decrease,"
          "scale=trunc(iw/2)*2:trunc(ih/2)*2" + (",fps=30" if info["fps"] > 30.5 else ""))
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-stats", "-i", src]
    if start:
        cmd += ["-ss", start]
    if end:
        cmd += ["-to", end]
    cmd += ["-map", "0:v:0", "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", "26",
            "-maxrate", "2M", "-bufsize", "4M", "-profile:v", "high", "-pix_fmt", "yuv420p"]
    if info["audio"]:
        cmd += ["-map", "0:a:0", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-c:a", "aac", "-b:a", "128k", "-ac", "1", "-ar", "48000"]
    cmd += ["-movflags", "+faststart", dst]
    run(cmd)


def poster(video, dst, at):
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", str(at), "-i", video,
         "-frames:v", "1", "-q:v", "3", dst])


def transcribe(video, dst, prompt):
    """Write WebVTT captions with whichever whisper is installed. Returns the tool used, or None."""
    cpp, model = shutil.which("whisper-cli"), os.environ.get("WHISPER_MODEL")
    py = shutil.which("whisper")
    if not ((cpp and model) or py):
        return None
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "audio.wav")
        run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", video,
             "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav])
        if cpp and model:   # whisper.cpp: brew install whisper-cpp, plus a ggml model file
            run([cpp, "-m", model, "-f", wav, "-l", "en", "-ovtt", "-of", os.path.join(tmp, "audio"),
                 "--prompt", prompt], capture_output=True)
            tool = "whisper.cpp"
        else:               # openai-whisper: pip install openai-whisper
            run([py, wav, "--model", "base.en", "--output_format", "vtt", "--output_dir", tmp,
                 "--initial_prompt", prompt, "--verbose", "False"], capture_output=True)
            tool = "whisper"
        shutil.move(os.path.join(tmp, "audio.vtt"), dst)
    return tool


def rebuild(views=None):
    entries = []
    for name in sorted(os.listdir(MEDIA)):
        stem, ext = os.path.splitext(name)
        if ext != ".mp4" or stem.endswith(".tmp"):
            continue
        view = view_of(stem)
        if views is not None and view not in views:
            print(f"  ! media/{name} matches no view in data.js (skipped)")
            continue
        info = probe(os.path.join(MEDIA, name))
        entry = {"src": f"media/{name}"}
        for key, ext2 in (("poster", ".jpg"), ("captions", ".vtt")):
            if os.path.exists(os.path.join(MEDIA, stem + ext2)):
                entry[key] = f"media/{stem}{ext2}"
        entry.update(duration=round(info["duration"], 1), w=info["w"], h=info["h"])
        if os.path.exists(os.path.join(MEDIA, stem + ".ai.txt")):
            entry["ai"] = True
        entries.append((view, entry))
    body = "".join(f"  {json.dumps(v)}: {json.dumps(e)},\n" for v, e in entries)
    with open(MANIFEST, "w") as f:
        f.write("/* Generated by stage2/prep_clip.py: do not edit by hand.\n"
                "   Maps a panel view (\"overview\", \"role:<id>\", \"skill:<id>\", \"metric:<id>\", \"concept:<id>\")\n"
                "   to its video clip. A view with no entry shows no player. */\n"
                "window.RESUME.clips = {" + (f"\n{body}" if body else "") + "};\n")
    print(f"media/clips.js: {len(entries)} clip(s)" + "".join(
        f"\n  {v:<28} {e['duration']:>5.1f}s  {'captions' if 'captions' in e else 'NO CAPTIONS'}{'  AI' if e.get('ai') else ''}"
        for v, e in entries))


def check_view(view, views):
    if not re.fullmatch(r"overview|(role|skill|metric|concept):[a-z0-9_]+", view):
        die(f"'{view}' is not a view id (try role:bloomberg or metric:staleness)")
    if views is not None and view not in views:
        die(f"'{view}' is not in data.js")


def prepare(raw, view, start=None, end=None, poster_at=None, captions=None, ai_script=None, prompt=""):
    """Encode RAW as the clip for VIEW, with poster and captions. ai_script marks an AI-rendered clip."""
    base = os.path.join(MEDIA, slug(view))
    mp4, jpg, vtt, ai = base + ".mp4", base + ".jpg", base + ".vtt", base + ".ai.txt"
    was_ai = os.path.exists(ai)
    info = probe(raw)
    print(f"encoding {os.path.basename(raw)} ({info['w']}x{info['h']}, {info['duration']:.1f}s) -> media/{slug(view)}.mp4")
    tmp = base + ".tmp.mp4"
    try:
        encode(raw, tmp, info, start, end)
        os.replace(tmp, mp4)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    out = probe(mp4)
    poster(mp4, jpg, poster_at if poster_at is not None else min(1.5, out["duration"] / 3))

    if captions:
        run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", captions, vtt])
        print(f"captions: converted {os.path.basename(captions)}")
    else:
        tool = transcribe(mp4, vtt, prompt)
        if tool:
            print(f"captions: transcribed with {tool}. Read media/{slug(view)}.vtt and fix any names it misheard.")
        else:
            print("captions: none. Hover playback is muted, so add them: pass --captions FILE (.srt/.vtt from\n"
                  "  your recorder), or install a transcriber (pip install openai-whisper) and rerun.")
            if os.path.exists(vtt) and was_ai and ai_script is None:
                os.remove(vtt)   # those captions were the AI script's
            elif os.path.exists(vtt):
                print(f"  (kept the existing media/{slug(view)}.vtt; delete it if it no longer matches)")
    if ai_script is None:
        if os.path.exists(ai):
            os.remove(ai)   # a real recording replaced an AI clip
    else:
        with open(ai, "w") as f:
            f.write(ai_script.strip() + "\n")
    if not info["audio"]:
        print("warning: the recording has no audio track")
    mb = os.path.getsize(mp4) / 1e6
    print(f"clip: {out['w']}x{out['h']}, {out['duration']:.1f}s, {mb:.1f} MB" + ("  (large: trim it or keep it under ~60s)" if mb > 12 else ""))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("raw", nargs="?", help="the raw recording (mov, mp4, webm ...)")
    ap.add_argument("view", nargs="?", help="view id, e.g. role:bloomberg")
    ap.add_argument("--from", dest="start", help="trim: start time (seconds or mm:ss)")
    ap.add_argument("--to", dest="end", help="trim: end time, on the raw recording's clock")
    ap.add_argument("--poster-at", type=float, help="poster frame time in the finished clip (default 1.5s)")
    ap.add_argument("--captions", help=".srt or .vtt timed to the finished (trimmed) clip")
    ap.add_argument("--rebuild", action="store_true", help="only regenerate media/clips.js")
    a = ap.parse_args()
    sys.stdout.reconfigure(line_buffering=True)   # keep our lines in order with ffmpeg's progress

    check_ffmpeg()
    os.makedirs(MEDIA, exist_ok=True)
    views, prompt = resume_index()
    if a.rebuild:
        return rebuild(views)
    if not (a.raw and a.view):
        ap.error("give RAW_VIDEO and VIEW_ID, or --rebuild")
    if not os.path.isfile(a.raw):
        die(f"no such file: {a.raw}")
    check_view(a.view, views)
    if a.captions and not os.path.isfile(a.captions):
        die(f"no such file: {a.captions}")
    prepare(a.raw, a.view, a.start, a.end, a.poster_at, a.captions, prompt=prompt)
    rebuild(views)
    print(f"preview: from the repo root run  python3 -m http.server 8765\n"
          f"         then open http://localhost:8765/resume/#{a.view}")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as e:
        die(f"command failed ({e.returncode}): {' '.join(map(str, e.cmd[:3]))} ...")
