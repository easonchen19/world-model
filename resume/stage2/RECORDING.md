# Stage 2: the video clips

Each clip belongs to one panel view (`overview`, `role:bloomberg`, `metric:staleness` …).
When a clip exists, hovering that highlight plays it in the panel: muted, with captions, until
the visitor clicks once for sound. A view without a clip looks exactly as it does today, so make
clips in any order and ship whatever is ready.

There are two ways to make a clip, and they mix freely. Film the intro yourself, for example, and
render the deep dives with your AI twin. The scripts at the bottom of this file feed both.

**One-time fix on this Mac:** your ffmpeg is installed but fails to start because a library is
missing. Both routes need it. Repair it with `brew upgrade ffmpeg`.

## Route A: record it yourself

1. Record a take (camera setup below). Keep raw files in `resume/stage2/raw/`, which git ignores, or anywhere outside the repo.
2. Prepare it. From the repo root:
   ```
   python3 resume/stage2/prep_clip.py resume/stage2/raw/bloomberg.mov role:bloomberg --from 0:02 --to 0:44
   ```
   This writes `resume/media/role-bloomberg.mp4`, `.jpg` and `.vtt`, and updates `media/clips.js`.
   A re-take with the same view id replaces the old clip, including an AI one.
3. Captions matter, because hover playback is muted. Either export an `.srt` from your recorder
   (Descript, CapCut, Riverside and Loom all can) and pass `--captions take.srt`, or install a
   transcriber once with `pip install openai-whisper`. The script then captions every clip
   automatically, primed with your company and tool names. Read the `.vtt` afterwards: proper nouns
   like SDBG, MBUS and GUTS are where transcription slips.

## Route B: render it with your AI twin (HeyGen)

**Once:**
1. In HeyGen, create a digital twin: Avatars › Create › Digital twin. Upload about two minutes of
   you talking to camera (the camera setup below applies), plus the consent clip HeyGen asks for.
   Cloning your voice is optional, because the twin's own voice works too.
2. Create an API key in HeyGen › Settings › API, and add API credit. API usage is pay as you go,
   separate from app plans.
3. Create `resume/stage2/.env` (git ignores it, so the key never reaches the public repo):
   ```
   HEYGEN_API_KEY=your-key
   ```
4. Run `python3 resume/stage2/gen_clip.py --setup`. It lists your avatars and voices and prints the
   `HEYGEN_AVATAR_ID` (and `HEYGEN_VOICE_ID`) lines to add to `.env`.

**Each time:**
- Fill in the [brackets] in a script below. Scripts that still have one are skipped.
- `python3 resume/stage2/gen_clip.py --list` shows every script and what would happen to it.
- `python3 resume/stage2/gen_clip.py role:bloomberg` renders one clip. It shows the estimated cost
  and asks before spending anything. Render one, watch it, then run `--all` for the rest.
- Rendering takes HeyGen several minutes per clip, and the clips render in parallel. Captions come
  back with the video.
- Editing a script and running again re-renders only what changed. A view that has your own
  recording is never replaced unless you pass `--force`.
- The player labels these clips "AI-generated", with your name and "AI twin" under the video.

**Writing for an AI voice:** write numbers the way you'd say them, and listen to how the first
render says acronyms such as SDBG and MBUS. If one comes out wrong, spell it out in the script.

## Either way

- Preview: `python3 -m http.server 8765` from the repo root, then open http://localhost:8765/resume/#role:bloomberg
- Publish: commit `resume/media/` and push. The site updates on deploy.
- Remove a clip: delete its files in `resume/media/` (`.mp4`, `.jpg`, `.vtt`, `.ai.txt`) and run `prep_clip.py --rebuild`.

## Camera setup (10 minutes, once)

- **Framing.** Landscape 16:9, 1080p, 30 fps. An iPhone on a stand is plenty. Frame chest-up,
  eyes about a third of the way down the frame.
- **Sound beats picture.** Use a lav mic or AirPods rather than a laptop mic, in a small soft room with no echo.
- **Light.** Face a window or a lamp, not a backlight.
- **Delivery.** Look at the lens. Speak from the bullet points, not the full text, since reading shows.
- **Takes.** Leave a second of silence before and after each take (trim it with `--from`/`--to`).
  Record everything in one sitting so light, sound and shirt match across clips.
- **Length.** 30–45 s per clip (about 100 words), and 60 s for the intro. Shorter gets watched.

## Shot list, in priority order

The first six cover every hover target that matters most. The rest are bonuses.
Every number below matches the resume. Lines in [brackets] are yours to fill in or cut.
The generator reads each heading's view id (in backticks) and the `>` lines under it, so keep that shape.

### 1 · `overview` (60 s): the intro, played from the landing panel
> Hi, I'm Eason. I build data and AI systems, and lately, companies.
> Right now I'm the founder of Jaguar AI, an AI CTO for non-technical founders: it tells you what
> to build, when, and at what scale. Before that I co-founded LLG AI, an agentic AI platform that
> monitors M&A events for investors, and grew it past 500 daily active users.
> Before founding, I spent two years at Bloomberg as a senior engineer and infra lead, where I cut
> cache data staleness by 86.77% and shipped a feature in SDBG that more than a thousand engineers use.
> Before that: data infrastructure at Human API, and data pipelines at CentralSquare.
> Hover anything highlighted on this page and I'll tell you the story behind it.
> [One line on what you're looking for now: the role, the investors, the problem.]

### 2 · `role:jaguar` (40 s)
> Jaguar AI is an AI CTO for non-technical founders. It answers the questions a technical
> co-founder would: what to build, when to build it, and at what scale.
> I did the market and technical research myself and built it end to end: React and Node on the
> front, Supabase for data, and Gemini, Claude and OpenAI models behind it.
> It has attracted more than 100 users so far.
> [One moment where a founder changed a decision because of it.]

### 3 · `role:llg` (40 s)
> At LLG AI I was co-founder and CTO. We built an agentic AI platform for investors: agents watch
> M&A events as they happen, retrieve context from a vector store, analyze it, and brief investors.
> I owned the entire development, frontend, backend, models and database, on PyTorch, LangChain,
> FastAPI, React and Streamlit on AWS. It grew to more than 500 daily active users.
> [What you learned about making agents reliable enough for investors to trust.]

### 4 · `role:bloomberg` (45 s)
> At Bloomberg I was a senior engineer and infra lead. Three things I'm proud of.
> First, I led a redesign of our cache system, overhauling the schema design and the messaging
> strategy, and cut the cache data staleness ratio by 86.77%.
> Second, I built cache invalidation and printing into SDBG [what SDBG is, in one phrase], using
> MBUS queues, BAS clients and C++ services. More than a thousand internal engineers use it.
> Third, I set up the monitoring pipeline for our services and libraries, terabytes of GUTS
> metrics and logs in Grafana, to improve performance and catch problems before they happen.

### 5 · `role:humanapi` (35 s)
> At Human API [the company in one phrase] I was a data engineer. I designed distributed data
> infrastructure and pipelines on Databricks and AWS, streaming and batch, and owned data quality
> across the company. I deployed more than ten data parsers to production and added five-plus API
> endpoints on MongoDB and SQL Server. Making that pipeline more efficient saved over $250,000 in a
> single quarter and brought in additional revenue.

### 6 · `role:centralsquare` (30 s)
> At CentralSquare Technologies [the company in one phrase] I ran three data pipelines from SQL
> Server and S3 and migrated more than 250,000 records into the CrimeView database. I designed the
> schema, over fifteen tables, and modeled the data in Sisense across five-plus sources for analytics
> and machine learning. I also built three quality-monitoring dashboards with alerts that
> pinpointed more than 35 issues, and provided the fixes.

### 7 · `metric:staleness` (30 s)
> 86.77%. That's how much we cut cache data staleness at Bloomberg.
> [What stale data cost the people relying on it.]
> It wasn't one tweak. I led a redesign of the schema and of how changes are messaged out to
> clients. [The key insight, in one sentence.] Indexed to 100 before, staleness ended near 13.

### 8 · `concept:sdbg` (35 s)
> SDBG is [one phrase for outsiders]. I added cache invalidation and printing to it: C++ services
> publish over MBUS queues, JavaScript BAS clients pick them up, and engineers can
> [what they can now do that they couldn't before]. More than a thousand internal engineers use it.

### 9 · `metric:savings` (30 s)
> Over $250,000 saved in one quarter, plus new revenue, at Human API.
> [The problem: what was slow or expensive.] I [what you changed: the parsers, the Spark jobs,
> the endpoints], and the streaming and batch pipelines got faster and cheaper.
> [Where the savings came from, and where the new revenue came from.]

### 10 · `metric:llg_dau` (30 s)
> More than 500 people used LLG AI every day. [Who they were.] [What brought them back daily.]
> I built the whole product, and [the one change that moved the number most].

### 11 · `concept:jaguar_product` (45–60 s): a demo, not a talking head
Screen-record one real flow with your voice over it, or with your face in a corner:
a founder asks [a real question], and Jaguar AI answers with what to build, when, and at what scale.

### 12 · `concept:fanout` (30 s, optional)
> At Bloomberg I also redesigned how the system distributes messages: high fan-out, reliable
> delivery, and clients that can join and leave at any time. [Before → after, in one line.]

## Stage 3

The same digital twin can later hold live conversations on this page. HeyGen's real-time product
(LiveAvatar) would reuse it, or Tavus or Anam would need a twin of their own. We decide when Stage 3 starts.
