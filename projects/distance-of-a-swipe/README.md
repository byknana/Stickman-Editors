# THE DISTANCE OF A SWIPE

A cinematic stickman short built from the supplied script and video direction (`source/script_and_direction.md`), using the reusable engine in `../../engine` and the production skill in `.claude/skills/cinematic-stickman-animation`.

## Decisions agreed with the user
- **Spoken words: the script wins.** Every script line is spoken exactly once, in order, and `engine/audio/cues.py` checks this word for word (696 words). Each direction beat is used as the visual plan for the nearest matching script line. Direction lines that don't appear in the script were not added: "Jonah lived on the fourth floor" (that cutaway was dropped), "He'd think about that later", "a kind of help", "scrolling through Jonah", and the shorter bus-stop exchange. Their visual cues land on the script's own lines instead (for example, the music cuts on "The feed decided." and the noise wall drops on "So he'd kept scrolling.").
- **Ending: both merged.** The kitchen lines are spoken, with the thought-bubble murmur under the narration. In the morning the phone buzzes and dims while nobody moves; Jonah wakes, washes both mugs, then cut to black with **6:04 AM** and no sound. The kitchen clock reads 6:04 when he wakes.
- **Voices:** Qwen Audio 3.0 TTS Flash (Alibaba Cloud), generated through Higgsfield. Narrator: Alistair. Jonah: Callum. Mum: Nora. Roundabout woman: Quinn. Van driver: Gideon. None are reused from earlier projects.

## Runtime
The direction's beat timings add up to 5:00. The script alone is about 4:33 of speech at a natural pace (after trimming dead air inside lines), and the direction asks for several silent holds on top of that: the walk, the freeze-frame, the 1:12 silence, the photographs and the closing black. The cut runs **6:30**. All beats keep their order and relative weight. Shot times are in `build/shot_list.md`.

## Small visual additions (support the script only)
- A hedge on the walk, which is where the twig and leaves in his hair come from ("The hedge," he says later).
- Mum's phone at 1:12 shows his graduation photo, setting up the reveal that her prints are photographs of him.
- An empty kitchen chair with a blanket over Jonah, and the 6:04 kitchen clock in the morning.

## Build
```bash
python3 -I ../../engine/audio/cues.py cues.txt source/spoken_script.txt build/cues.json        # script check + TTS takes
python3 -I ../../engine/audio/voice_prep.py build/cues.json audio/voice_raw voice_post.json audio/voice build/voice_index.json
node render.js plan            # timeline + shot list (all 93 cues placed)
node render.js stills all 3    # QC frames
node render.js video 4         # 1920x1080, 24 fps
python3 -I audio/mix.py        # score, SFX, ambience, mix, master (-16 LUFS / -1.5 dBTP), mux, SRT, shot list
```

## Delivered (build/)
- `THE_DISTANCE_OF_A_SWIPE.mp4`: 6:30, 1920×1080, 16:9, 24 fps, H.264 video with AAC audio at 192 kbps. Mastered to −16.0 LUFS integrated, true peak −1.8 dBTP.
- `the_distance_of_a_swipe.srt`: subtitles, one entry per spoken line (93).
- `shot_list.md`: timed list of the 67 shots, with transitions and descriptions.
- `qc/contact_final_*.jpg`: one frame every 5 s from the final file.
- Unintended black frames: none (black appears only on the opening horn and the closing 6:04 AM card).

## Layout
- `cues.txt`: every spoken line, with its beat and speaker.
- `voices.json`, `voice_post.json`: casting, delivery notes, tempo and pause settings.
- `scenes/`: `characters.js` (the character bible as code), `art.js` (prints, clips, phone screens), `sets.js`, and `act1.js`–`act3.js` (67 shots).
- `audio/`: raw and processed voice takes, `score.py` (the original score), `mix.py`.
- `build/`: generated output, including the final MP4, the SRT, the shot list, the timeline and QC stills.
