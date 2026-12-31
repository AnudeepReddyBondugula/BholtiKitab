# BholtiKitab

BholtiKitab turns an uploaded document into one explainer video per topic, plus
detailed notes, a mind map, flashcards and a quiz. Version 1 is for personal use
and takes documents only, mostly programming books and research papers.

The project is built in ten chapters. PLAN.md has the full plan. Read the relevant
chapter before starting work on it, and build only the chapter I ask for.

I am learning Claude's features through this project. When you add or use one,
explain simply what it does and why it fits.

## Order of steps

This is the finished workflow. Many steps are not built yet.

1. I upload a document in the chat.
2. Split it into topics.
3. **I approve the topic list.**
4. Write the notes, script and scene list for each topic.
5. Review them against the source.
6. **I approve the notes and script.**
7. Make the video: create the voice audio, fill the Remotion templates, render the MP4.
8. Make the study material from the approved notes: mind map, flashcards and quiz.

Steps 7 and 8 both start from step 6 and do not depend on each other.

## Approval points

Stop and wait for my clear approval at both points:

1. **Topic list:** before writing any topic files. I may merge, rename or drop topics.
2. **Notes and script:** before making audio, video or study material.

Approval for one topic does not cover other topics. If something changes after I
approve it, ask again.

## Writing style

Use simple English in notes, scripts, study material and replies to me:

- Use short sentences and common words.
- Explain a technical term the first time it appears.
- Give a small example when an idea is hard to picture.
- Explain ideas in your own words. Do not copy the source's wording.

## Where files go

- Put every temporary or generated file in `playground/<document>/<topic>/`.
  Create the folders when you need them.
- Build new Remotion templates in `playground/` first. Move one to `templates/`
  and commit it only after I approve it.
- Skills, subagents, hooks and settings go in `.claude/`.

## Public repo rules

Anyone can read this repo and its full history. Never commit:

- Source documents, such as book PDFs
- Text made from them: topic files, notes, scripts, flashcards and quizzes
- API keys or other secrets

Do not use `git add -f` to get around `.gitignore`. Before each commit, check the
staged files against this list. Progress files may hold only topic names and status.
