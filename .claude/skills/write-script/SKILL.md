---
name: write-script
description: Turns one topic's notes.md and source.md into a video script saved as script.json, a checked list of scenes with narration and on-screen content. Use whenever the user asks for a video script, a scene list, narration or a storyboard for a topic, or wants to change scenes in an existing script.json.
---

# Write a video script for one topic

Read `notes.md` and `source.md` in `playground/<document>/<topic>/`, then write
`script.json` in the same folder. A later step fills video templates straight from
this file without asking questions, so the format must be exact.

If `notes.md` is missing, say so and suggest the `write-notes` skill. Use the notes to
decide what to teach. Use the source to check every fact.

## Plan the lesson first

The video teaches one idea. It does not read the notes aloud: the viewer already has
the notes for the full detail. Choose what a person must understand, and leave the
rest out.

1. Write the main idea in one sentence.
2. Open with a problem or question that makes the idea worth knowing.
3. Build it up one step per scene. Each scene should answer a question that the scene
   before it raised.
4. Include the mistake people are most likely to make.
5. End with a recap that the viewer could repeat to a friend.

Aim for 8 to 14 scenes and 700 to 1,400 spoken words, which is about 5 to 10 minutes.

## Choose a type for each scene

Only these five types exist, because each needs a video template.

| Type | Use it for |
|---|---|
| `title` | The first scene, and only that one |
| `key-points` | A few separate facts, rules or steps |
| `diagram` | How parts connect, or how something moves between them |
| `code-walkthrough` | Real commands, code or output from the source |
| `recap` | The last scene, and only that one |

Prefer a diagram when the idea is about connections or order. Avoid more than two
`key-points` scenes in a row, because a video of lists is dull. Skip
`code-walkthrough` when the source has no code. Do not invent some to use the type.

If a scene does not fit any type, tell the user instead of bending the format.

## Write the narration

- Write for the ear. Read each sentence in your head. If you would run out of breath,
  split it.
- Talk to one person: "you", and "let's" now and then.
- Say the full name the first time an abbreviation is used, such as "Domain Name
  System, or DNS". After that, use the short form.
- Write symbols and hard-to-read names as words: "ten or twenty-five gigabit", not
  "10/25G". Skip long model numbers unless the viewer needs them.
- No Markdown, page marks, or phrases like "as shown in Figure 2".
- Follow the CLAUDE.md writing style, and never copy the source's sentences.
- Guide the eye: say what to look at when a diagram or highlighted line matters.

Keep on-screen text short. The viewer cannot read one thing and hear another, so the
screen shows a few words and the narration carries the detail.

## Fields

`script.schema.json` in this skill's folder is the exact format. `example.json` is an
invented script that shows all five types. Read both before writing.

Every scene has `id` (`s01`, `s02`...), `type`, `narration`, `sourcePages`, `added`
and `screen`.

- `sourcePages`: the PDF pages the scene is based on, from the `[p. N]` marks.
- `added`: one short line for each fact, example or comparison that is not in the
  source. Use `[]` if there is none. This lets the user review your additions quickly.
- `screen`: the content for that type.

| Type | `screen` fields | Limits |
|---|---|---|
| `title` | `heading`, `subheading` (optional) | 8 and 12 words |
| `key-points` | `heading`, `points` | 2 to 5 points of 10 words |
| `code-walkthrough` | `heading`, `language`, `code`, `highlights` | 15 lines, 1 to 5 highlights |
| `diagram` | `heading`, `boxes`, `arrows` | 2 to 10 boxes, 4 words a label |
| `recap` | `heading`, `points` | 2 to 5 points of 10 words |

- **Diagram:** each box has `id`, `label` and `row`. Row 1 is the top. Boxes in the
  same row go left to right in the order listed. Each arrow has `from`, `to`, `style`
  and an optional `label`. Use style `arrow` for a direction and `line` for a plain
  link. If the source's picture has too many boxes, draw a smaller one that makes the
  same point, and list that in `added`.
- **Code:** copy it exactly, or take a block of whole lines from it. Each highlight has
  `lines` (line numbers counted from 1) and a short `note`. Explain the highlights in
  the narration in the same order.

## Check, then stop

Run the checker from the repo root:

```bash
python3 .claude/skills/write-script/check_script.py playground/<document>/<topic>/script.json
```

Fix every error and run it again until it passes. Never change the schema or the
checker to make a script pass. The checker sees only the format, so also check:

1. Every fact matches `source.md`, and every diagram link is right.
2. Everything not in the source is listed in `added`.
3. The narration makes sense to someone who only listens.

Show the user the script in a readable form, with the word count and the `added`
items. **Then stop.** Notes and script need the user's approval before any audio,
video or study material is made. If the script changes after approval, ask again.
