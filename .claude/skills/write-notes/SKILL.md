---
name: write-notes
description: Turns one topic's source.md into detailed study notes in simple English, saved as notes.md in the same folder. Use whenever the user asks to write, rewrite or improve notes for a topic, explain a topic in writing, or start on a topic after the topic list is approved, even if they do not say "notes".
---

# Write notes for one topic

Turn `playground/<document>/<topic>/source.md` into `notes.md` in the same folder.
The reader has not seen the book. The notes are their only text, and later steps
(script, mind map, flashcards, quiz) are built from them.

Work on one topic at a time. If the user has not named a topic, ask which one. If
there is no `source.md`, say so and suggest the `split-topics` skill.

## Before writing

Read all of `source.md`, including "Figures and tables" and "Checks for the notes".
Then decide:

- What is the one main idea, and what must the reader understand first?
- Which facts, limits, steps and warnings must not be lost? Make a short list, and
  use it for the check at the end.
- Where would a beginner ask "but why?"

The source order is usually good, but use a different order if it explains better.

## Writing

Follow the writing style in CLAUDE.md: short sentences, common words, every technical
term explained the first time it appears. Spell out each abbreviation the first time.

**Explain why, not only what.** A bare fact is hard to remember and impossible to
apply to a new case. After each rule or step, say what goes wrong without it or what
problem it solves.

- Weak: "Set the timeout to 30 seconds."
- Better: "Set the timeout to 30 seconds. A shorter one gives up while the server is
  still starting, so you see an error even though nothing is broken."

**Use your own words.** Understand a paragraph, look away from it, then explain it.
Changing a few words in the author's sentence is still copying. Product names, menu
names, settings and technical terms stay exact.

**Keep code and commands exact.** Copy them character by character into a code block.
Below the block, explain each important line: what it does and why it is there. For
command output, explain what to look for. Never tidy, shorten or fix them.

**Show the source page.** End each main section with the pages it came from, like
`[p. 5]` or `[p. 5-6]`. Use the `[p. N]` marks in `source.md`.

**Mark what you added.** The user must be able to tell the book's claims from yours.
Anything that is not in the source gets a mark: an example, a comparison, a reason
you worked out, or the meaning of an abbreviation.

- A block: `> **Added:** Think of a coffee shop...`
- A short piece inside a sentence: `(Added: short for Domain Name System)`

Add only facts you are sure of. If the source gives no reason and you are not sure of
one, write that the source does not say why.

**Report mistakes in the source.** If `source.md` lists a mismatch, or you find one,
tell the reader what the source says and what looks right. Do not hide it.

## Layout of notes.md

```markdown
# <Topic name>

- Source: <document folder>, PDF pages <range>
- "Added" marks anything that is not in the source.

## In short
<3 to 5 sentences: the main idea and why it matters>

## <Main section>
<explanation, with lists, tables or small text diagrams where they help>

[p. N]

## Key terms
| Term | Meaning |
|---|---|

## Common mistakes
- **<Mistake>:** <what happens, and what to do instead>
```

"Key terms" and "Common mistakes" always come last, in that order. Take mistakes from
the source's warnings first. Mark any others as Added.

## Check before finishing

1. Every item on your list of facts, limits, steps and warnings is in the notes.
2. Numbers, names, commands and code match `source.md`.
3. Every main section ends with its pages, and all added material is marked.
4. No sentence follows the author's wording closely.
5. Someone who never sees the book could explain the topic after reading this.

Show the user the notes and say what you added or were unsure about. `notes.md` stays
in `playground/` and is never committed.
