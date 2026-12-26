---
title: How the fit score works
date: 2026-12-01
author: The Sumud team
category: Inside Sumud
cover: score
points: Your documents are split into small pieces and searched by meaning | At most eight pieces are used for a score | A skill counts only if it is written in your documents | Better documents give you a better score, not better wording
excerpt: What happens between pasting a job post and seeing a number. Retrieval, a fixed rubric, and one strict rule about which skills count.
---

When you paste a job post into Sumud, you get a number between 0 and 100, a list of matches, a list of gaps and a short explanation. Here is what happens in between, step by step.

## Step 1: Your documents become searchable pieces

When you upload a document, Sumud reads its text and splits it into pieces of about 500 characters. Neighbouring pieces overlap by 50 characters, so a sentence that falls on a boundary is never cut in half and lost.

Each piece is turned into an *embedding*: a list of numbers that captures its meaning. Pieces about similar things end up close together, even when they use different words. Sumud uses Google's Gemini Embedding 2 model for this.

If you add the same file twice, Sumud recognises it and tells you. Your pieces belong to your account, and a search only ever looks through your own.

## Step 2: The job post looks for its matches

The job post is turned into an embedding the same way. Sumud then searches your pieces for the ones closest in meaning, up to eight of them.

Close is not always close enough. Any piece whose distance from the job post is above a fixed threshold is dropped, so an unrelated paragraph from an old certificate does not sneak into the analysis just because it was the eighth-best match.

## Step 3: A fixed rubric, not a mood

The relevant pieces of your profile, your saved preferences and the job post go to the language model together with a scoring rubric:

| Score | Meaning |
|---|---|
| 90–100 | Meets all requirements, no significant gaps |
| 70–89 | Meets most requirements, one or two minor gaps |
| 50–69 | Meets core requirements, notable gaps exist |
| Below 50 | Significant misalignment |

The model is asked to analyse the match in detail *first*, and only then assign a score based on that analysis. Writing the reasoning before the number makes the number more consistent.

## The rule that keeps it honest

There is one instruction we care about most: **a skill only counts as a match if it is explicitly in your documents.** Related or adjacent skills are not assumed.

If a job asks for Kubernetes and your documents mention Docker, that is a gap, not a match. This makes some scores lower than you might hope. It also means a high score actually means something, and the gaps list tells you exactly what to address in your letter or interview.

## What you get back

Every score comes with:

- **Fit category**, a short label for the overall match
- **Matching points**, the requirements your documents clearly cover
- **Gaps**, the requirements they do not
- **Soft skills** that stand out for this role
- **Reasoning**, a short explanation tying it together

The same results feed straight into the cover letter, so the letter leans on your real strengths and does not overclaim.

## How to get better scores

Not by gaming the rubric, but by giving Sumud the full picture. If you have done something that is not in your documents, Sumud cannot know about it. Upload the project write-up, the old letter that describes that migration you led, the certificate you forgot was relevant. The more of your story Sumud can see, the more accurately it can judge each job.
