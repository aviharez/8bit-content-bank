# Working in the 8-bit content bank

This repo makes original music-led audiovisual entertainment in 3D pixel art, entirely in code, for the channel **Square Wave Lab** (handle `@squarewavelab`; put it as the small watermark near the bottom of every video). Tiny worlds act like playable instruments. It also keeps the channel's original science explainers, which stay buildable under the legacy rules below. Read README.md first; before any new entertainment episode, read START-HERE.md and the docs it links (creative direction, content pillars, production workflow, quality gates, idea bank, pilot briefs).

**Which rules apply.** Entertainment episodes follow the audience contract and quality gates in `docs/creative-direction.md` and `docs/quality-gates.md`, plus every rule in this file not marked *legacy science*. When editing or producing a science explainer, the legacy science rules apply in full. Where the pivot docs and this file disagree, this file's audio, sync, rendering, mastering and shipping rules win; the pivot docs win on scope (entertainment, not education). Work on `main` (owner's standing preference) rather than the feature branch the migration guide suggests.

## First rule for entertainment: the audience contract

Within two seconds a stranger scrolling with the sound on must understand what is happening and have a reason to stay: at least one legible musical action in the opening frames, visible stakes (a meter filling, a race lead, targets left), and a payoff that changes the world, not just more shake or particles. Keep: the first-two-second hook, recognisable objects, at most two simple HUD readouts in plain words, action on the beat, 3D scenes that fill the frame, and the musical climax landing on the visual payoff. No narration, lesson recap or code card by default. Before shipping, answer the reviewer questions of `docs/quality-gates.md` in `post.md` (what is happening after 3 s, why stay, what happens at the payoff, which machine is the kick/bass/melody/percussion, would you replay it), and record each gate as PASS / FAIL / NOT VERIFIED.

## First rule (legacy science): a stranger must get it

The channel owner's standard, above every other rule here. A viewer who knows no physics, scrolling with the sound on, must:
1. **Know what the video is about within 2 seconds.** The hook is a question people already wonder about, in everyday words ("Why do jets go BOOM?", not "What does Mach 1 sound like?"). It must make them curious enough to stay.
2. **Follow every step.** One idea per caption, in plain words, each held at least 2 bars. No jargon, symbols or raw factors (x128, Q, asin) before the code card at the end. Build the explanation in order: what we are looking at, the rule, what changes, the payoff.
3. **See who or what it happens to.** Abstract pictures (rings, curves) are anchored to something familiar: a listener standing there, a glass on a table, a heart. Use an everyday comparison where one exists (an ambulance siren for Doppler).
4. **Read the HUD at a glance.** At most two live readouts, in plain units, each labelled in plain words.
5. **The picture moves on the beat.** Pick topics whose physics is a series of events you can see happen: hits, swings, clacks, beats, bounces, pulses, collisions, breaks. Each event lands on the grid and is a sound, so the viewer sees every kick, note or riff happen on screen. A topic whose physics is a slow, continuous change (a colour shifting, a quantity drifting) has nothing to put on the beat; drop it, however good the question is (that is why "Why is the sky blue?" was dropped).
6. **See the content in the picture and hear it in the music.** 3D scenes that fill the frame (a place, light, a moving camera), like videos 1 and 2; flat 2D on an empty background reads as dull. Every effect shows the physics; nothing is decoration (no shake on every kick). The music is techno, drum and bass or EDM, always with the kick, synced to the picture, dense from the first frame (no empty intro), with a hook melody, and its build-up and drop land on the physics climax.

Before shipping, watch the render as that stranger and write two sentences in `post.md`: what the video is about after 3 seconds, and what you learned by the end. If either is hard to write, fix the video, not the sentence.

## Tools to use

- **Remotion**: follow the Remotion skills in `.agents/skills/` (start at `remotion-best-practices`). Register each video as its own `<Composition>` inside a series `<Folder>` in `src/Root.tsx`. Audio goes through `<Audio>` from `@remotion/media`; fonts through `@remotion/fonts`.
- **Music**: compose with Audio as Code (`audio-as-code==0.5.0`, run with `uv run --locked`). Keep the Python composer as the source of truth, use only the library's own synthesised instruments, keep seeds and track names stable, and write the WAV to `public/<slug>/track.wav`. Shared mastering lives in `music/_shared/mastering.py` (`finish_loop` for the loop fold and the master: it sets the loudness a phone speaker plays, -15.5 LUFS measured above 200 Hz, with a soft clip and limiter, which lands around -10 LUFS like the rest of the Reels/TikTok feed; -14 LUFS sounded quiet next to other videos; `to_scientific_pitch` when a video's frequencies are powers of two, so every C is exactly 2^n Hz). Measurements in the render report are not a judgement of musical quality; say whether the audio was actually listened to.
- **Audio as Code skill**: load the `audio-as-code` skill (`.agents/skills/audio-as-code/SKILL.md`, the upstream 0.5.0 skill, kept verbatim) before any music work, and follow it for instruments (`aac instruments`), the score schema (`aac schema`), seeds, validation and honest reporting. Its relative doc links point into the 0.5.0 source, kept outside the repo at `../audio-as-code-0.5.0-src/audio-as-code/` (`docs/`, `examples/`); read docs there, and never run its examples from inside that folder. Where the skill and this file differ, this file wins:
  - **Rendering and mix**: we render each clipped instrument as its own Song (`target_sound.render_buses`) and set levels after rendering, not with track gains (the skill's way), because track gain sits before the distortion.
  - **Mastering and loop**: `finish_loop` (fold, soft clip, limiter, -15.5 LUFS above 200 Hz) replaces the library's `Mastering`, `--target-lufs` and `render_periodic_loop`.
  - **Deliverables**: the composer, `public/<slug>/track.wav` and `music/<slug>/output/report.json` are what ships. A single score JSON, MIDI file or `aac render` report does not describe the final track (the buses, faders, master and scientific-pitch resample all happen after the library), so they are optional extras, not required.
  - **Planning**: the skill says infer a first version without a plan; here the plan (last 3 videos' sound, 16-bar event list, section plan) comes first.

## Music direction

**Hard techno, a different one every video.** The owner's sample sets the genre: hard techno, dark, dense and level from the first frame (a 67 s track; the WAV and its transcription are the owner's, kept locally in the git-ignored `audio-analytic-AI/`, measured in `docs/music-reference.md` "Target sound v3"; `music/_demo/sample-replica/compose.py` re-plays it with our instruments and the owner approved it). But when every video used the same tempo, key and patches, the owner heard them all as one track (Nov 2026). So every video stays hard techno and changes its flavour. In the plan, list the last 3 videos' sound (tempo, key, kick, lead, groove), and make the new one differ from each of them on at least three of these:
- **Tempo.** Whole frames per beat at 30 fps (BPM = 1800 / n): 138.46, 150 or 163.64 BPM, or 128.57 for a slower, heavier groove.
- **Key and mode.** Roots other than E. Phrygian (the half step above the root), Aeolian, Phrygian dominant (a raised 3rd, an Eastern colour), or Locrian for the tensest topics.
- **Kick.** The swoop (`music/_shared/swoop.py`) is one kick among several. Others are `kick_909` driven hard, a rumble kick (the kick plus a low, filtered, off-beat tail on the bass), and a short punchy kick with a separate sub. The pattern changes by section: four on the floor, 3+3+2, syncopated 8th runs, near-empty bars in a break.
- **Bass.** A rolling 16th line with chromatic pickups, an off-beat rumble, an acid line (`acid_bass`, the filter opening with the physics), or an `fm_bass` stab.
- **Lead and hook.** The clipped-sine lead and stab in `music/_shared/target_sound.py`, or `acid_bass` as a lead, `sync_lead`, `hoover` or `supersaw` stabs, or a `trance_pluck` arp.
- **Drums and texture.** Hats (`metal_hat`, `open_hat`), `clap`, `electronic_snare` rolls in the build, industrial noise hits. Each one is tied to something visible.
- **Groove.** Driving straight 16ths, a bouncy off-beat groove, an industrial/schranz feel with loops of metal, or an acid feel.

Every one of these is one of the library's own synthesised instruments, picked for what it shows on screen. The owner rejected reverb or width washes and brightness layers added to make a track bigger. To make a track thicker, add parts: a harmony under the lead, chord stabs, a pulse, counter-lines.
- **Gain staging.** The library's distortion sits after the track gain, so turning a clipped instrument down with its gain un-clips it into a clean sine. Render each clipped instrument as its own bus with `target_sound.render_buses` (one Song per bus) and set its level after rendering; give each voice of a chord its own bus so the clipping does not intermodulate.

What every track shares besides the instruments:
- **Each thing on screen is an instrument.** Every visible element gets its own part, so the viewer can point at what they hear and the music and the content are the same thing (see "Sync, picture and arrangement").
- **Everything is selaras (in agreement).** One key, one chord progression that the bass, mids, leads and physics notes all follow; physics notes are tones of the current chord. One grid: every layer, physics included, lands on the same 8th/16th grid, and there is never a second, competing pattern. Choose the simulation's time scale so its events fall on the grid.
- **There is always a melody you can hum.** A hook on the lead from the first bar to the last, built from the chord tones, with the call-and-answer and variation rules below; the physics changes its notes, register or loudness, never deletes it.
- **Mix for a phone at low volume.** Most people hear these on a phone speaker. Aim for the sample's main-section balance, about 3 / 29 / 48 / 21 % of the energy in 20-60 / 60-150 / 150 Hz-1 kHz / 1-5 kHz, with the hook always audible over the mids. Measure per layer with `uv run --locked python scripts/analyze_stems.py <slug> <bar> <bar> ...`.
- **Kick and bass sit forward.** The owner likes them a little louder than a flat fit: on the replica they asked for +3 dB on both over the fitted levels (`BOOST_DB` in `music/_demo/sample-replica/compose.py`). Set every new track's kick and bass about that much above where the band balance alone would put them, and keep the hook audible over them. If the 60-150 Hz share runs well over the target because of it (eight-bits: 46-48 %), report it, so the owner can judge by ear rather than having it silently pulled back.
- Check every new track: `uv run --locked python scripts/analyze_audio.py public/<slug>/track.wav` (all bands report the same tempo), `python3 scripts/analyze_swoop.py public/<slug>/track.wav <bpm> <offset_s> '[kick steps]'` (only when the swoop kick is used: it swoops onto the root and holds), and `python3 scripts/analyze_bass.py` (bass notes on the chord roots where the chords change).

## Sync, picture and arrangement (always, no exceptions)

The channel owner's rules: the music is ALWAYS in sync with the video, the picture is ALWAYS something that can be synced, and the music is never one phrase on repeat.

**1. The music is always in sync with the picture.**
- The timeline is the score. `sims/<slug>.ts` writes every event into `timeline.json`; `music/<slug>/compose.py` builds its notes from those events and the scene draws them from the same file. Never type a note time by hand that a sim event could give, and never draw a hit that has no event.
- Every sound has a picture and every visible event has a sound, on the same frame (±1 frame). Kick, bass, hook notes, stabs and every added part are each tied to something you can point at on screen. Held sounds (a held stab or whine, a held bass note) follow a visible state (a glow, a level, a colour) and change when it changes.
- When the sim changes, re-run the sim, the composer and the render together; a track left over from an older timeline is out of sync by definition.
- Check before shipping: step through the render frame by frame over 4 bars of every section with the sound on. A sound with no visible cause, or a visible hit with no sound, gets fixed (given a cause, a sound, or cut), never left in.

Incidental motion (a camera drift, a part settling) need not have its own sound; every salient rhythmic action does. For new episodes, write events in the common shape of `docs/production-workflow.md` (beat as the time authority, frame derived) where practical; legacy timelines are not migrated. Matching the BPM is never proof of sync.

**2. The picture must be playable.** Before any code, write the topic's visible events for 16 bars on the 16th grid: what happens on every beat (the kick), what happens on the hook's rhythm (8ths/16ths), and what changes between sections (so the music has something to follow when it changes). Each event is a distinct thing you can see: a hit, a swing, a clack, a pulse, a flash, a collision. If the list cannot be written, or it repeats one event for the whole video, drop the topic, however good the question is (see First rule, point 5).

**3. The music is a song, not a loop of one phrase.**
- Sections follow the story: the question (intro), the rule (build), the payoff (drop, on the physics climax), and a turn that leads back into the first bar for the loop. Each section changes at least one of: the chord progression, the bass line, the hook.
- The hook has at least two phrases, a call and an answer (A and B), and varies every 4 bars at most (e.g. A A' B A''): new notes, a new rhythm or a new register, driven by the physics where possible (the event changes, so the melody changes). The same 1-2 bar phrase never runs for the whole video.
- Something enters, leaves or changes at least every 8 bars, and at least three parts are audible at once in the main sections (the owner hears two parts as thin).
- Check: no two neighbouring 4-bar blocks of the hook and bass have identical notes unless the repeat is on purpose, and the composer prints its section plan (bars, chords, which hook phrase) so it can be read against the picture's event list.

The whole song loops (see Loops); one bar or one phrase looping is not a loop, it is a repeat.

## Loops

Every video must loop cleanly, picture and sound:
- Picture: the last frame continues into the first (same camera, same state; use a rotating frame or period-aligned time scale so the simulation itself repeats).
- Music: arrange the last bars to lead into the first (end on the texture the intro starts with), fold the tail onto the start (`finish_loop`).
- Run `uv run --locked python scripts/check_loop.py <slug>` after the build; it must print PASS.

## Rules every video follows

1. **One clock.** Choose BPM and fps first so frames per beat is a whole number (120 BPM at 30 fps = 15). Everything reads `public/<slug>/timeline.json`.
2. **Real physics (legacy science).** Simulations compute the real equations. Prefer a uniform time scale chosen so events land on the beat grid. Time may be warped to land events on the beat, but positions stay exact, and the video says so on screen and in the caption.
3. **Frame-pure rendering.** Everything drawn is a pure function of `useCurrentFrame()`. No clocks, no randomness, no state carried between frames.
4. **3D exception, on purpose.** Remotion's 3D rule is `<ThreeCanvas>` + React Three Fiber. We render three.js imperatively to an offscreen 360×640 canvas instead, because every frame must be palette-quantised and dithered after the 3D render. The rule's intent still holds: the scene is set from the frame number only, and there is no `useFrame`.
5. **Pixel pipeline.** 3D layer: `quantize(img, 34, false)` (Endesga 32 + Bayer dither). UI layer: `quantize(img, 0, true)` (crisp, alpha-thresholded). Integer scale only (3×).
6. **Type sizes at 360 px base (×3 on output).** Headline 32 px Press Start 2P, supporting text 16 px, labels 16 px Silkscreen. Silkscreen is caps-only, so use Press Start 2P for anything case-sensitive (code, units like m/M).
7. **Safe area.** Keep text 28 px from the sides; captions above y = 500 (Reels/TikTok UI covers the bottom).
8. **House style.** Thin-bordered panels, one big number, a two-line caption box, a seamless loop (last frame returns to the first shot; the music tail is folded back onto the start). The code card at the end and science captions are legacy science only.
9. **Mechanics (entertainment).** Authored trajectories, seeded game rules and quantised contacts replace real physics: every contact comes from the scheduler, each machine has a wind-up, an exact contact frame and a release. Never present a staged mechanic as a real-world result.

## Adding a video

1. Entertainment: pick an idea from `docs/entertainment-ideas.md` (or a pilot brief), write the brief, the full bar-by-bar event sheet, the arrangement and the last-3-tracks contrast in `docs/plans/<slug>.md`, and pass `docs/quality-gates.md`. Legacy science: pick an idea from `docs/ideas.md`; note its sound mapping, and write its 16-bar visible event list and section plan (see "Sync, picture and arrangement"). No event list, no video.
2. `sims/<slug>.ts` writes `public/<slug>/timeline.json` (per-frame state + audio events in seconds).
3. `music/<slug>/compose.py` reads the events and writes `public/<slug>/track.wav`.
4. `src/videos/<slug>/` holds the scene and the composition; register it in `src/Root.tsx`.
5. `scripts/build.sh <slug> <CompositionId>`, then add a row to the README table.

## Captions

Lint every caption with the Instagram skills from `Jakeschincariol/instagram-agent-skill` (`ig-caption/caption.py` and `ig-human/detect.py`) before it ships. House rules: the reel carries the hook, so line 1 is the one ask plus the topic in searchable words; 300-500 characters; at most 3 hashtags at the bottom; English. Science videos: the ask is a guess, sources in one line, never the answer in the caption. Entertainment: ask for a prediction only when the video resolves it, never spoil the result, no invented scientific sources, and say on the post when a mechanic is staged.

## Shipping

Each finished video gets `prod-ready/<slug>/`: the MP4, `cover-9x16.png` (the composition's `<Still>`, key text inside the centre 3:4 crop, y 80-560 at base size), `cover-grid-3x4.png` (that crop), and `post.md` with the Instagram caption, TikTok caption, YouTube Shorts title (under 40 characters) and description, sound name, and a pre-post checklist.

## Posting (Buffer)

During the entertainment pilots, rendering a pilot or agreeing to the pivot is not posting authorisation: each pilot needs the owner's review and an explicit go-ahead to publish. Entertainment Shorts use YouTube `categoryId` "24" (Entertainment) if the integration accepts it (confirm it and the made-for-kids setting before posting); legacy science videos keep "28" and their existing settings.

The owner produces videos daily. When the owner approves a finished video, post it to Buffer straight away; the approval is the go-ahead, so do not ask again.
1. Commit and push `prod-ready/<slug>/` to `main` first. Buffer fetches the video from `https://raw.githubusercontent.com/aviharez/8bit-content-bank/main/prod-ready/<slug>/<slug>.mp4`, so the file must be on GitHub before the post is created.
2. Check which Buffer account the MCP is connected to (`get_account`, then `list_channels`). The owner is on free plans, so the channels are split across two accounts: one holds Instagram, TikTok and the Facebook Page, and the other holds YouTube. Post only to the channels the connected account has.
   - **Instagram / TikTok / Facebook**: one post per channel. Use that platform's caption from `post.md`; Facebook uses the Instagram caption.
   - **YouTube**: a Short with the `post.md` title (under 40 characters) and description, `categoryId` "28" (Science & Technology), `madeForKids: false`.
3. Add each post to the channel's queue, but never for a slot earlier than tomorrow. If the next queue slot is today, set `customScheduled` on the same slot time tomorrow or later. Keep one video per day per channel, in the order the videos were approved, and the same day on every platform where possible. If a channel's 10 scheduled posts (the free plan's limit is per channel, not total) are full, save the post as a draft and say so.
4. Report the scheduled times. Then ask the owner to switch accounts with `/mcp` so the other platforms get posted too. When they say they switched, post to those channels the same way.
5. Free Buffer has no first comment. Remind the owner to post and pin the answer comment from `post.md` after each video goes live.
