# BholtiKitab project plan

31 Dec 2026 · @Anudeep Reddy Bondugula

## Goal

BholtiKitab turns an uploaded document into one explainer video per topic, plus detailed notes, a mind map, flashcards and a quiz. It is built in ten chapters, and each chapter ends with something that works.

By the end of the project, I will have:

- **Explored the main Claude features** by using each one for a real job: CLAUDE.md, skills, MCPs, subagents, hooks and plugins.
- **Learned agentic workflow** by building one: splitting work between agents, passing files between them, adding approval points and checking output.
- **A tool I can use** to learn any topic from books, papers or documents.

Version 1 is for personal use. It takes documents only, mostly programming books and research papers.

## How the finished workflow runs

I work only in the Claude Code chat: upload a document, approve the topic list, then approve the script for each topic.

![Diagram: I approve twice, and agents do the rest (one run of the workflow · 3 steps for me, the rest automatic)](images/chart-96cd26defb671c40.png)

+ Highlighted boxes are my steps
+ Upload a document · in the Claude Code chat (highlighted)
+ Splitter agent · one file per topic
+ Approve the topic list · merge, rename or drop topics (highlighted)
+ Writer agent · notes, script and scene list
+ Reviewer agent · checks against the source
+ Approve the notes and script · fix words before making video (highlighted)
+ Voice service · one audio file per scene
+ Video builder agent · fills Remotion templates
+ Render script · makes the MP4, no agent needed
+ Study agent · works from approved notes
+ Topic folder · video, notes, mind map, flashcards and quiz
+ Upload a document → Splitter agent
+ Splitter agent → Approve the topic list
+ Approve the topic list → Writer agent
+ Writer agent → Reviewer agent
+ Reviewer agent → Approve the notes and script
+ Voice service → Video builder agent
+ Video builder agent → Render script
+ Render script → Topic folder
+ Study agent → Topic folder
+ Approve the notes and script → Voice service, Study agent

Each agent starts without seeing the chat, so agents pass work through files: one reads its input file, does one job and writes its output file. This keeps each agent’s context small, and a single topic can be redone without repeating the rest.

## Chapter map

Chapters 1 to 5 get one topic from PDF to narrated video. Chapters 6 to 10 turn that into an agentic workflow.

| Chapter | Claude feature | Agentic idea learned | Status |
| --- | --- | --- | --- |
| 1. Set up the project | CLAUDE.md | Standing instructions | Done |
| 2. Split a document | Skills | Breaking work into small tasks | Done |
| 3. Write notes and script | Skills | Structured output the next step can read | Done |
| 4. Make the first video | Skills with scripts | When to use code instead of an agent | Done |
| 5. Add the voice | MCPs | Giving an agent outside tools | Done |
| 6. One agent per task | Subagents | Small context, handoffs, a reviewer | Not started |
| 7. Add automatic checks | Hooks | Guardrails and human approval | Not started |
| 8. Add study material | Skills and subagents | Independent branches from one source | Not started |
| 9. Run a full document | Everything together | Orchestration and recovery | Not started |
| 10. Package it | Plugins | Reuse | Not started |

## Chapter 1: Set up the project

Create the GitHub repo that holds everything, and a CLAUDE.md that Claude Code reads in every session.

- **Build:** a public repo connected to Claude Code on the web, the folder structure, and a short CLAUDE.md with the goal, writing style, file rules and order of steps.
- **Learn:** what belongs in CLAUDE.md (rules that always apply) and what belongs in a skill (how to do one job).
- **Done when:** a new session can explain the project and its rules without being told.
- **Starter prompt:** the full prompt is at the end of this chapter.

Start sessions directly in Claude Code with only this repo selected. Cloud threads inside a Claude Project [don’t load the repo’s hooks or MCP servers](https://code.claude.com/docs/en/cloud-environments), which chapters 5 and 7 need.

### Playground folder

Agents do all their working in `playground/`, which is never committed. The repo keeps only the reusable parts of the project.

| Folder | What goes in it | Committed to Git |
| --- | --- | --- |
| `playground/` | Topic files, notes, scripts, audio, test renders, finished videos, draft templates | No |
| `templates/` | Approved Remotion scene templates | Yes, after I approve |
| `.claude/` | Skills, subagents, hooks and settings | Yes |
| Repo root | CLAUDE.md, README, `.mcp.json`, PLAN.md, render script, Remotion setup, progress file (topic names and status only) | Yes |

Two things enforce this:

- **CLAUDE.md tells the agents:** “Create every temporary and generated file inside `playground/<document>/<topic>/`. Build new templates there first. Move one to `templates/` and commit it only after I approve it.”
- **`.gitignore` lists `playground/`**, so a normal commit skips it even if an agent forgets the rule.

The cloud machine can be reclaimed after a session sits idle, and [files that exist only there are lost](https://code.claude.com/docs/en/claude-code-on-the-web). Download finished videos, notes and approved scripts before leaving a session. To resume on a new machine, upload the source document and scripts again.

### Public repo rules

Anyone can read this repo and its history, so three things are never committed:

- Source documents, such as book PDFs
- Text made from them: topic files, notes, scripts, flashcards and quizzes
- API keys, which go in the cloud environment’s network secrets

### Chapter 1 prompt

```text
The attached file is my project plan. Save it as PLAN.md in the repo root and read it fully.

We are doing Chapter 1 only. Create:
1. The folder structure from the plan. Git doesn't track empty folders, so add a
   .gitkeep to templates/. Agents create playground/ when they need it.
2. A .gitignore that excludes playground/, node_modules/, .env files, PDFs, audio and video files.
3. A CLAUDE.md under 100 lines with:
   - the project goal and the order of steps
   - the simple-English writing style
   - the two approval points: topic list, then notes and script
   - the playground rule: every temporary or generated file goes in
     playground/<document>/<topic>/. New templates start there and move to templates/
     only after I approve them.
   - the public repo rule: never commit source documents, text made from them, or API keys.
4. A short README.md that says what the project does and that it is in progress.

Explain each choice simply, because I am learning Claude's features.
Don't build any skills, agents, hooks or pipeline steps yet.
Show me the files before you commit. After I approve, commit and push.
```

## Chapter 2: Split a document

Write the first skill: it reads a PDF and saves one file per topic.

- **Build:** a `split-topics` skill that proposes a topic list, waits for approval, then writes the topic files with their source page numbers.
- **Learn:** how a skill is written, and how its description decides when Claude uses it.
- **Done when:** one O’Reilly chapter becomes a topic list I agree with, and no section is missing.
- **Starter prompt:** “Create a split-topics skill. Show me the topic list and wait for my approval before writing files. Test it on the attached chapter.”

## Chapter 3: Write notes and script

Turn one topic file into detailed notes in simple English, plus a video script.

- **Build:** a `write-notes` skill, and a `write-script` skill that outputs a scene list. Each scene has a type, on-screen text and narration.
- **Learn:** how a fixed output format lets the next step run without guessing.
- **Done when:** I understand the topic from the notes alone, and the script explains it without copying the book’s wording.
- **Starter prompt:** “Create the write-notes and write-script skills. The script must be a JSON scene list that uses only our approved scene types. Test on topic 1.”

## Chapter 4: Make the first video

Build a small library of Remotion scene templates and render one silent video.

- **Build:** five templates (title, key points, code walkthrough, diagram, recap), a `build-video` skill that fills them from the scene list, and a plain script that renders the MP4.
- **Learn:** agents handle judgement, while fixed steps such as rendering belong in a script.
- **Done when:** topic 1 renders to an MP4 that I can download and watch.
- **Starter prompt:** “Create the five Remotion scene templates and a build-video skill. Reuse a template whenever one fits. Draft any new template in playground/ and ask me before moving it to templates/ and committing it.”

Templates save time on writing and fixing video code. They don’t shorten the render itself, so start at 1080p and 30 fps.

Two things to test early: rendering inside the cloud session, and getting the MP4 out of it. Remotion downloads its own browser from [remotion.media](https://www.remotion.dev/docs/miscellaneous/chrome-headless-shell), so either allow that domain in the environment’s network settings or use the [Chrome already installed](https://code.claude.com/docs/en/cloud-environments) there.

## Chapter 5: Add the voice

Connect a text-to-speech service through an MCP server, so Claude can create the narration itself.

- **Build:** the MCP connection in the repo, one audio file per scene, and scene lengths that follow the audio.
- **Learn:** what MCP is, and how an agent uses a tool outside Claude.
- **Done when:** the topic 1 video has clear narration that stays in sync with the screen.
- **Starter prompt:** “Compare three text-to-speech options that fit my monthly budget. After I choose, connect it as an MCP server and add narration to the topic 1 video.”

Store the service’s API key as a [network secret](https://code.claude.com/docs/en/cloud-environments) in the cloud environment. Never put it in the chat or the repo.

## Chapter 6: One agent per task

Move each step into its own subagent with only the context it needs.

- **Build:** four subagents (splitter, writer, reviewer, video builder), each with its own instructions, input file and output file.
- **Learn:** context isolation, handoffs through files, and using a second agent to check the first.
- **Done when:** one request takes topic 2 from topic file to video, and the reviewer catches a mistake I planted on purpose.
- **Starter prompt:** “Turn our steps into subagents. Each one uses the existing skill for its job, reads one input file and writes one output file. The reviewer compares the script with the source.”

A subagent [starts with a fresh context](https://code.claude.com/docs/en/sub-agents) and doesn’t see the chat. Its usage counts toward the same plan limits, so run one or two at a time on Pro.

## Chapter 7: Add automatic checks

Use hooks for rules that must hold every time, even if Claude forgets them.

- **Build:** a hook that blocks rendering until the script is approved, and a hook that checks the scene list is valid before a video is built.
- **Learn:** the difference between asking Claude to follow a rule and enforcing it.
- **Done when:** asking for a render of an unapproved script is refused with a clear reason.
- **Starter prompt:** “Add a PreToolUse hook that blocks the render command unless the topic is marked approved. Then try to break the rule and show me the result.”

## Chapter 8: Add study material

Create a mind map, flashcards and a quiz from the approved notes.

- **Build:** one skill for each output and a study subagent that runs them.
- **Learn:** how separate branches can work from the same approved source.
- **Done when:** every quiz answer can be found in the notes, and the mind map covers all the main ideas.
- **Starter prompt:** “Create skills for a mind map, flashcards and a 10-question quiz with explanations. Use only the approved notes as the source.”

## Chapter 9: Run a full document

Process one complete document from upload to playlist, then fix whatever breaks.

- **Build:** a single command that runs the whole workflow, a progress file that records each topic’s status, and an ordered output folder that works as the playlist.
- **Learn:** orchestration: tracking progress, retrying a failed step and resuming after a usage limit or a closed session.
- **Done when:** a document with at least five topics finishes, and an interrupted run continues from where it stopped.
- **Starter prompt:** “Create a process-document skill that runs every step in order, saves progress after each one and resumes from the progress file. Stop at both approval points.”

## Chapter 10: Package it

Bundle the skills, subagents, hooks and MCP setup into one plugin.

- **Build:** a BholtiKitab plugin and a README that explains how to install and use it.
- **Learn:** how a [plugin](https://code.claude.com/docs/en/plugins) packages a working setup so another project can reuse it.
- **Done when:** the plugin works in a new, empty repo.
- **Starter prompt:** “Package our skills, agents, hooks and MCP config as a plugin. Test it in a clean repo and list anything that still depends on the old one.”

## Decisions still open

- [x] Confirm the first five scene types: title, key points, code walkthrough, diagram, recap (before chapter 4)
- [x] Choose the first test chapter from the O’Reilly book (before chapter 2)
- [x] Choose the voice service and the narration language or accent (chapter 5): Kokoro, a free open model, with the American English voice `af_heart`
- [x] Decide where finished videos are stored, since large files don’t belong in the GitHub repo (chapter 4): download each video to my computer

* [ ] Choose where to keep downloaded notes and approved scripts, since the public repo can’t hold them (before chapter 9)

## Later ideas

- Videos as input, which needs a transcription step
- A simple web page to upload documents and watch the playlist
