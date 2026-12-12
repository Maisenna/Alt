---
description: Reverse engineer a feature, site or app with REA and plan our own version
argument-hint: [app/site and feature]
---

<!-- Prompt from Copybook: «REA: take apart another app's feature», https://copybook.page/t/reverse-engineer-a-feature-with-rea -->

Target: $ARGUMENTS

I want to use REA to figure out how a feature in some software works.
1. First ask me which app and which feature I want to study, then have me say whether it's my own, open source, or software whose terms allow reverse engineering. If I can't say, don't start.
2. Work out what kind of program it is first. If you need Hopper, Ghidra or IDA, tell me which one is missing and where to get it. Don't install it yourself.
3. Back every finding with evidence: which file, which function or address. Keep what you saw separate from what you're guessing. At the end, explain it all in words a 10-year-old could follow.
4. Once it's clear, tell me the minimum pieces I'd need to write to build something similar in my own project, without copying its code. Show me the plan first, and only start writing after I agree.
