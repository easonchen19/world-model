#!/usr/bin/env python3
"""Render resume clips with your HeyGen AI twin, from the scripts in RECORDING.md.

    python3 resume/stage2/gen_clip.py --setup             # find your avatar and voice ids
    python3 resume/stage2/gen_clip.py --list              # every script and its state
    python3 resume/stage2/gen_clip.py role:bloomberg      # render one clip (or name several)
    python3 resume/stage2/gen_clip.py --all               # render every script that is ready

A script is the blockquote under a "### n · `view-id`" heading in RECORDING.md. Scripts with an
unfilled [bracket] are skipped. Each render runs on HeyGen (POST /v3/videos), comes back with SRT
captions, and goes through the same steps as prep_clip.py. media/<view>.ai.txt keeps the script a
clip was rendered from, so an unchanged script is never paid for twice, and the player labels the
clip AI-generated. A view that has your own recording is never overwritten without --force.

Settings come from the environment or from resume/stage2/.env (ignored by git):
    HEYGEN_API_KEY       API key (HeyGen > Settings > API)
    HEYGEN_AVATAR_ID     your digital twin's look id (see --setup)
    HEYGEN_VOICE_ID      your cloned voice (optional: defaults to the avatar's own voice)
    HEYGEN_VOICE_ENGINE  optional, default heygen_voice
Standard library only.
"""
import argparse, hashlib, json, os, re, ssl, sys, tempfile, time, urllib.error, urllib.parse, urllib.request

import prep_clip as prep   # same folder

HERE = os.path.dirname(os.path.abspath(__file__))
RECORDING = os.path.join(HERE, "RECORDING.md")
ENV_FILE = os.path.join(HERE, ".env")
API = os.environ.get("HEYGEN_API_BASE", "https://api.heygen.com")
POLL = float(os.environ.get("HEYGEN_POLL_SECONDS", "15"))
TIMEOUT = 60 * 60                 # give up on a render after an hour
WPS = 2.5                         # speaking rate used for estimates (150 words a minute)
RATE = (4.0, 5.0)                 # reported Avatar IV API price range, $ per minute
CTX = (ssl.create_default_context(cafile="/etc/ssl/cert.pem") if os.path.exists("/etc/ssl/cert.pem")
       else ssl.create_default_context())   # python.org builds on macOS ship without a CA bundle


def die(msg):
    sys.exit(f"gen_clip: {msg}")


# ── settings and scripts ─────────────────────────────────────────────────────
def settings():
    cfg = {}
    if os.path.exists(ENV_FILE):
        for line in open(ENV_FILE):
            k, sep, v = line.strip().partition("=")
            if sep and not k.startswith("#"):
                cfg[k.strip()] = v.strip().strip("'\"")
    cfg.update({k: v for k, v in os.environ.items() if k.startswith("HEYGEN_")})
    return cfg


def load_scripts(path):
    """{view: script text} in file order; a heading with no blockquote maps to ''."""
    head = re.compile(r"^###\s.*?`(overview|(?:role|skill|metric|concept):[a-z0-9_]+)`")
    out, view = {}, None
    for line in open(path):
        m = head.match(line)
        if m:
            view = m.group(1)
            out[view] = []
        elif line.startswith("#"):
            view = None
        elif view and line.startswith(">"):
            out[view].append(line[1:].strip())
    return {v: re.sub(r"\s+", " ", re.sub(r"\*\*|`", "", " ".join(ls))).strip() for v, ls in out.items()}


def state(view, text):
    """What --all would do with this script, and why."""
    base = os.path.join(prep.MEDIA, prep.slug(view))
    has_mp4, ai = os.path.exists(base + ".mp4"), base + ".ai.txt"
    if not text:
        return "skip", "no script (a demo to record yourself)"
    blanks = re.findall(r"\[[^\]]*\]", text)
    if blanks:
        return "skip", f"fill in {len(blanks)} bracket{'s' * (len(blanks) > 1)}: {blanks[0]}"
    if len(text) > 5000:
        return "skip", "script is over HeyGen's 5,000-character limit"
    if has_mp4 and not os.path.exists(ai):
        return "own", "has your own recording (--force replaces it)"
    if has_mp4 and open(ai).read().strip() == text:
        return "done", "rendered, script unchanged"
    return "render", "script changed since the last render" if has_mp4 else "ready to render"


# ── HeyGen API ───────────────────────────────────────────────────────────────
def api(method, path, key, body=None, idem=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method, headers={
        "x-api-key": key, "Accept": "application/json", "User-Agent": "resume-clip-generator/1.0"})
    if data:
        req.add_header("Content-Type", "application/json")
    if idem:
        req.add_header("Idempotency-Key", idem)
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=60, context=CTX) as r:
                return json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            raw = e.read().decode(errors="replace")
            if (e.code == 429 or e.code >= 500) and attempt < 5:
                time.sleep(float(e.headers.get("Retry-After") or 5 * (attempt + 1)))
                continue
            try:
                err = json.loads(raw).get("error") or {}
                msg = f"{err.get('code', '')}: {err.get('message', '')}".strip(": ")
            except ValueError:
                msg = raw[:300]
            hint = "  (check HEYGEN_API_KEY)" if e.code == 401 else ""
            raise RuntimeError(f"HeyGen {method} {path.split('?')[0]} -> {e.code} {msg}{hint}") from None
        except urllib.error.URLError as e:
            if attempt < 5:
                time.sleep(5 * (attempt + 1))
                continue
            raise RuntimeError(f"cannot reach HeyGen: {e.reason}") from None


def paged(path, key, params):
    items, token = [], None
    while True:
        q = dict(params, **({"token": token} if token else {}))
        page = api("GET", f"{path}?{urllib.parse.urlencode(q)}", key)
        items += page.get("data") or []
        token = page.get("next_token")
        if not (page.get("has_more") and token):
            return items


def download(url, dst):
    """Presigned file URLs get no API key."""
    req = urllib.request.Request(url, headers={"User-Agent": "resume-clip-generator/1.0"})
    with urllib.request.urlopen(req, timeout=300, context=CTX) as r, open(dst, "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)


# ── captions when HeyGen sends none: time the known script across the clip ───
def script_vtt(text, duration, dst):
    words, chunks, cur = text.split(), [], []
    for w in words:
        if cur and len(" ".join(cur + [w])) > 84:
            chunks.append(" ".join(cur))
            cur = []
        cur.append(w)
        if w[-1] in ".?!:" and len(" ".join(cur)) > 30:
            chunks.append(" ".join(cur))
            cur = []
    if cur:
        chunks.append(" ".join(cur))
    weight = [len(c) + (12 if c[-1] in ".?!:," else 0) for c in chunks]
    t, span, total = 0.2, max(1.0, duration - 0.4), sum(weight)
    stamp = lambda s: f"{int(s // 3600):02}:{int(s % 3600 // 60):02}:{s % 60:06.3f}"
    with open(dst, "w") as f:
        f.write("WEBVTT\n\n")
        for c, w in zip(chunks, weight):
            d = span * w / total
            f.write(f"{stamp(t)} --> {stamp(t + d)}\n{c}\n\n")
            t += d


# ── commands ─────────────────────────────────────────────────────────────────
def setup(key):
    looks = paged("/v3/avatars/looks", key, {"ownership": "private", "limit": 50})
    voices = paged("/v3/models/audio/voices", key, {"type": "private", "limit": 100})
    print("Your avatars (use a completed digital_twin):" if looks else
          "No avatars of your own yet. In HeyGen: Avatars > Create > Digital twin, upload ~2 min of\n"
          "footage plus the consent clip, wait for it to finish, then run --setup again.")
    for a in looks:
        print(f"  {a.get('id')}  {a.get('avatar_type', ''):<13} {a.get('status', ''):<16} {a.get('name', '')}"
              f"  default voice {a.get('default_voice_id') or '-'}")
    print("Your voices:" if voices else "No cloned voices yet: the avatar's default voice is used.")
    for v in voices:
        print(f"  {v.get('voice_id')}  {v.get('mode', ''):<12} {v.get('status', ''):<8} {v.get('name', '')}")
    twin = next((a for a in looks if a.get("avatar_type") == "digital_twin" and a.get("status") in (None, "completed")), None)
    voice = next((v for v in voices if v.get("status") == "ACTIVE"), None)
    if twin:
        print(f"\nPut these in {os.path.relpath(ENV_FILE)}:\n  HEYGEN_AVATAR_ID={twin['id']}")
        if voice:
            print(f"  HEYGEN_VOICE_ID={voice['voice_id']}")


def list_scripts(scripts):
    for view, text in scripts.items():
        what, why = state(view, text)
        secs = len(text.split()) / WPS
        print(f"  {'●' if what == 'render' else '○'} {view:<26} {f'~{secs:.0f}s' if text else '':>5}  {why}")


def render(views, scripts, cfg, force, yes, prompt):
    key, avatar = cfg.get("HEYGEN_API_KEY"), cfg.get("HEYGEN_AVATAR_ID")
    if not (key and avatar):
        die(f"set HEYGEN_API_KEY and HEYGEN_AVATAR_ID in {os.path.relpath(ENV_FILE)} (run --setup to find the id)")
    jobs = []
    for view in views:
        if view not in scripts:
            die(f"no '### … `{view}`' script in {os.path.relpath(RECORDING)}")
        what, why = state(view, scripts[view])
        if what == "render" or (force and what in ("done", "own")):
            jobs.append(view)
        else:
            print(f"  skip {view}: {why}")
    if not jobs:
        return print("nothing to render")

    secs = sum(len(scripts[v].split()) / WPS for v in jobs)
    print(f"\nAbout to render {len(jobs)} clip(s), about {secs / 60:.1f} min of video "
          f"(roughly ${secs / 60 * RATE[0]:.2f}–{secs / 60 * RATE[1]:.2f} at reported Avatar IV rates; "
          f"check your HeyGen plan):")
    for v in jobs:
        print(f"  {v:<26} ~{len(scripts[v].split()) / WPS:.0f}s")
    if not yes:
        if not sys.stdin.isatty():
            die("not a terminal: pass --yes to confirm")
        if input("Render? [y/N] ").strip().lower() not in ("y", "yes"):
            return print("cancelled")

    pending = {}
    for v in jobs:
        body = {"type": "avatar", "avatar_id": avatar, "script": scripts[v], "title": f"resume · {v}",
                "aspect_ratio": "16:9", "resolution": "720p", "caption": {"file_format": "srt"},
                "voice_settings": {"engine_settings": {"engine_type": cfg.get("HEYGEN_VOICE_ENGINE", "heygen_voice")}}}
        if cfg.get("HEYGEN_VOICE_ID"):
            body["voice_id"] = cfg["HEYGEN_VOICE_ID"]
        # the same script, avatar and voice within 24h replays HeyGen's first answer instead of paying again
        seed = json.dumps(body, sort_keys=True) + (str(time.time()) if force else "")   # --force asks for a fresh take
        idem = "resume-" + hashlib.sha256(seed.encode()).hexdigest()[:40]
        try:
            vid = api("POST", "/v3/videos", key, body, idem)["data"]["video_id"]
        except RuntimeError as e:
            print(f"  ✗ {v}: {e}")
            continue
        pending[vid] = v
        print(f"  submitted {v} ({vid})")

    t0, seen, made = time.time(), {}, 0
    while pending and time.time() - t0 < TIMEOUT:
        time.sleep(POLL)
        for vid, v in list(pending.items()):
            try:
                d = api("GET", f"/v3/videos/{vid}", key)["data"]
            except RuntimeError as e:
                print(f"  … {v}: {e} (will retry)")
                continue
            st = d.get("status")
            if st != seen.get(vid):
                seen[vid] = st
                print(f"  {v}: {st} ({time.time() - t0:.0f}s)")
            if st == "failed":
                print(f"  ✗ {v}: {d.get('failure_code')}: {d.get('failure_message')}")
                del pending[vid]
            elif st == "completed":
                del pending[vid]
                with tempfile.TemporaryDirectory() as tmp:
                    raw, cap = os.path.join(tmp, "heygen.mp4"), None
                    download(d["video_url"], raw)
                    if d.get("subtitle_url"):
                        cap = os.path.join(tmp, "heygen.srt")
                        download(d["subtitle_url"], cap)
                    else:
                        cap = os.path.join(tmp, "script.vtt")
                        script_vtt(scripts[v], prep.probe(raw)["duration"], cap)
                    prep.prepare(raw, v, captions=cap, ai_script=scripts[v], prompt=prompt)
                made += 1
    for vid, v in pending.items():
        print(f"  ✗ {v}: still not finished after {TIMEOUT // 60} min. It is still in your HeyGen library ({vid}).")
    if made:
        prep.rebuild(None)
        print("preview: from the repo root run  python3 -m http.server 8765\n"
              f"         then open http://localhost:8765/resume/#{jobs[0]}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("views", nargs="*", help="view ids to render, e.g. role:bloomberg")
    ap.add_argument("--all", action="store_true", help="render every script that is ready")
    ap.add_argument("--list", action="store_true", help="show every script and what would happen to it")
    ap.add_argument("--setup", action="store_true", help="list your HeyGen avatars and voices")
    ap.add_argument("--force", action="store_true", help="re-render unchanged scripts, or replace your own recording")
    ap.add_argument("--yes", action="store_true", help="skip the cost confirmation")
    ap.add_argument("--scripts", default=RECORDING, help="markdown file holding the scripts (default RECORDING.md)")
    a = ap.parse_args()
    sys.stdout.reconfigure(line_buffering=True)
    cfg = settings()
    scripts = load_scripts(a.scripts)

    try:
        if a.setup:
            if not cfg.get("HEYGEN_API_KEY"):
                die(f"set HEYGEN_API_KEY in {os.path.relpath(ENV_FILE)} first")
            return setup(cfg["HEYGEN_API_KEY"])
        if a.list or not (a.views or a.all):
            return list_scripts(scripts)
        prep.check_ffmpeg()
        views, prompt = prep.resume_index()
        for v in a.views:
            prep.check_view(v, views)
        targets = [v for v in scripts if state(v, scripts[v])[0] == "render"] if a.all else a.views
        render(targets, scripts, cfg, a.force, a.yes, prompt)
    except RuntimeError as e:
        die(str(e))
    except prep.subprocess.CalledProcessError as e:
        die(f"command failed ({e.returncode}): {' '.join(map(str, e.cmd[:3]))} ...")


if __name__ == "__main__":
    main()
