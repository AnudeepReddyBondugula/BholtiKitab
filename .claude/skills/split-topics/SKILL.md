---
name: split-topics
description: Splits a document (PDF book chapter, research paper or long text) into video-sized topics. Proposes a numbered topic list with page ranges and a page coverage check, waits for approval, then writes one source.md per topic under playground/. Use whenever the user uploads or points to a document and asks to split it, break it into topics, list its topics, plan videos from it, or start processing it, even if they do not say "split".
---

# Split a document into topics

Turn one document into topics, each enough for one 5 to 10 minute explainer video.
Later steps read only the topic files, never the original document. Anything left
out here is lost from the notes and videos, so coverage matters more than speed.

The work has two parts with an approval stop between them. If the user has not named
a document, ask which one.

## 1. Read the document

Pick a short folder name for the document, such as `aci-ch03-fabric-init`. Put all
working files in `playground/<document>/_work/`.

Extract the text page by page, as UTF-8 so that bullets, quotes and symbols survive.
Use `pdftotext -enc UTF-8 -layout file.pdf text.txt` if it is
installed (pages are separated by form feeds), otherwise the `pypdfium2` Python
library. If the pages have no text, the PDF is scanned: tell the user and stop.

Read all of the text before proposing anything. A list built from the contents page
or headings alone misses material and misjudges how long each part is.

Watch for these, especially in printouts of web pages:

- Headers, footers and watermarks are not content. Leave them out. If you trim them by
  cutting the page margins (`-margint`, `-marginb`), compare the result with the
  untrimmed text. A margin that is too wide also cuts real lines at the top or bottom.
- A line cut off at the bottom of a page may repeat in full on the next. Keep one copy.
- A sentence or heading half hidden at a page break may be missing or scrambled on both
  pages. Check the page images and restore it by hand.
- Use the PDF page number (1 = first page of the file). Printed page numbers in the
  book may differ.
- Commands, code and tables can come out scrambled. Check them against the page image.

## 2. Find the real structure

Work out the headings and their levels from the text. Topics should follow the
author's ideas, not equal page counts.

- A 5 to 10 minute video usually covers about 1,500 to 3,000 words of source. Dense
  material (many steps, settings or commands) needs fewer words per video.
- Split a long section at its subheadings. Merge short sections that belong together.
- Keep a procedure, code example or table in one topic with the text that explains it.
- Keep the document's order, because later ideas often depend on earlier ones.
- Topics may start or end in the middle of a page. Name the starting and ending
  headings so the boundary is clear.

Skip pages that teach nothing new: index, references, contents, self-test quizzes,
exam checklists. A quiz or glossary is not a topic. If a skipped part shares a page
with real content, skip only that part.

## 3. Show the list and stop

Show the topic list in this form:

| # | Topic | Pages | Starts at → ends before | About (words) | Summary (one line) |
|---|-------|-------|-------------------------|---------------|--------------------|

Then the coverage check:

| Pages | Where they go |
|-------|---------------|
| 1-4   | Skipped: opening quiz |
| 5-11  | Topic 1 |

Check with a short script that every page from 1 to the last appears at least once.
Say the result, for example "58 of 58 pages accounted for". A page shared by two
topics appears in both.

Mention anything you were unsure about, such as a topic that may be too long.

**Stop here and wait for approval.** Do not write any topic files. The user may
merge, rename, reorder or drop topics. After changes, show the new list and coverage
check, and ask again. A dropped topic's pages are listed as skipped with the reason
"dropped by you".

## 4. Write the topic files

Only after clear approval, write one file per topic:
`playground/<document>/<NN-topic-name>/source.md`, where `NN` is the approved order
(`01`, `02`) and the name is lowercase with hyphens.

```markdown
# <Topic name>

- Document: <file name>
- PDF pages: <range>
- Summary: <one line>

## Content

[p. 5]
<the source text for this topic, under its original headings>

## Figures and tables

- Figure 3-1 (p. 5): <what it shows and why it matters>
```

- This file is the source that the notes are checked against. Keep the author's
  wording and all the detail; do not summarize or simplify. It stays in
  `playground/`, so it is never committed.
- Mark each page with `[p. N]` so claims can be traced back.
- Put code, commands and command output in code blocks, copied exactly.
- Rebuild tables as Markdown tables.
- Describe important figures from the page image, not from the caption. Render the
  pages that have figures, then look at them:

```bash
python -c "
import sys, pypdfium2 as pdf
d = pdf.PdfDocument(sys.argv[1])
for n in map(int, sys.argv[3:]):
    d[n-1].render(scale=1.5).to_pil().save(f'{sys.argv[2]}/page-{n:03}.png')
" file.pdf playground/<document>/_work 5 6 12
```

If `pypdfium2` is missing, install it with `pip install --user pypdfium2 pillow`.
If a figure cannot be viewed, say so in the file instead of guessing.

Finish by listing the files written and anything that could not be read cleanly.
