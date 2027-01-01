---
name: build-video
description: Builds the narrated MP4 video for one topic from its approved script.json, using the voice tool and the Remotion scene templates. Renders still images first, waits for the user's approval, then runs the render script. Use whenever the user asks to make, render, build or preview a video for a topic, wants to add, change or fix its narration or a pronunciation, wants to see how scenes will look, or wants to change how a video or scene template looks.
---

# Build the video for one topic

Turn `playground/<document>/<topic>/script.json` into `video.mp4` in the same folder.
`render.mjs` does the fixed work. Your part is judgement: look at the pictures, find
problems, and talk to the user.

If the user has not named a topic, ask which one. If there is no `script.json`, say so
and suggest the `write-script` skill.

## 1. Check that you may start

- The user must have approved this topic's notes and script. If you cannot tell, ask.
  Approval for one topic does not cover another, and a script that changed after its
  approval needs a new one.
- If `node_modules/` is missing, run `npm ci` in the repo root.

## 2. Render the stills

```bash
node render.mjs playground/<document>/<topic> --stills
```

This runs the script checker, then draws the end of every scene into `stills/`. It
stops if text overlaps or runs off the screen.

If it stops, tell the user what is wrong in plain words. A script problem is fixed in
`script.json`, and the user approves that change. Never change the schema or the
checker to get past an error.

## 3. Look at every still yourself

The script finds overlaps, but it cannot judge. Open each picture and check:

- Can you read all the text on a phone? Very small text usually means too many boxes,
  rows or labels, or long lines of code. Suggest a simpler scene.
- Does the diagram show what the narration says? Follow the lines.
- Do the narration's hints match the picture, such as "on the left" or "middle row"?

Fix problems before you show anything.

## 4. Show the stills and stop

Send the stills to the user and say what you changed or were unsure about. **Then stop
and wait for clear approval.** A render takes minutes, and a picture shows the same
mistake in seconds. If anything on screen changes later, show new stills and ask again.

## 5. Make the narration

After approval, call the `narrate_topic` tool of the `voice` MCP server with the topic
folder. It speaks each scene of `script.json` with a free voice model on this machine and
writes `audio/`. It needs a few minutes for a whole topic. The first use on a new machine
also downloads the model, about 350 MB.

If the tool is not there, the `voice` server is not running. It starts with the session
from `.mcp.json`, and the user must allow it once. Say so, and do not make audio another
way without asking.

Look through the narration for words the voice may read wrongly: abbreviations, product
names, symbols. Hear a doubtful one with `preview_voice`, and add a spelling that sounds
right to `voice/pronunciations.json`, such as `"DNS": "D-N-S"`. Then call `narrate_topic`
again. Only scenes with changed words are made again. You cannot hear the audio, so send
the user the doubtful scenes and ask how they sound.

## 6. Render the video

`render.mjs` uses the audio when it is there. Each scene lasts as long as its audio, and
points and lines appear when their words are spoken. It stops if the script changed after
the audio was made. Without audio it makes a silent preview.

Time one scene and tell the user the estimate:

```bash
node render.mjs playground/<document>/<topic> --time
```

Then start the full render **in the background**, because it takes longer than a normal
command may run. Do not start other heavy work until it ends.

```bash
node render.mjs playground/<document>/<topic>
```

When it says `DONE`, check that the length matches the estimate and look at a few frames
from the middle of scenes. Check that it has a sound track. Then send `video.mp4` to the
user and remind them to download it, because this machine is temporary. Videos, stills and
audio stay in `playground/` and are never committed.

If it says `STOPPED`, report the message. Do not call the video finished.

## Templates

There is one template for each scene type in `templates/scenes/`. Reuse them. Most
wishes about looks are one change in `templates/theme.ts`, which holds all colours,
fonts, sizes and spacing. `templates/timing.ts` decides how long a scene lasts and when
each item appears, and `templates/cues.ts` finds when an item is spoken.

**Ask the user before adding a new template or changing how an existing one looks.** A
new scene type also needs a change to the script schema and the checker, so explain that
first. Build it in `playground/`, show stills, and move it to `templates/` only after
approval. Test it at the schema's limits, not only with easy content. Use invented
content in templates and examples, because this repo is public.
