---
name: proofread
description: Proofread user-facing text before it ships - interface copy, error messages, README and docs, course reports and slides. Use when asked to proofread, check wording, review copy or docs, or before submitting or presenting work.
---

# Proofread

Proofreading means reading every word a user, grader or reader will see, and checking it against what the work actually does.

## Scope

Collect the text first, then read it in full:

- Interface: visible JSX text, button and link labels, headings, `aria-label` and `title` values, status, empty and error messages, tooltips and chart labels.
- Code messages a user can see, such as validation errors raised in Python or TypeScript.
- Docs: README, product and design docs, generated summaries (check the strings in the generator, not only its output), and report or slide drafts.

## Checklist, in priority order

1. **Truth.** Does each statement match the current behavior? Look for stale text left over from an earlier version, such as two algorithms when there are now four, an old button name, or a removed feature. Check guarantees and numbers against the code or measured results. Never let copy overstate a result.
2. **Spelling and typos**, including doubled words and wrong homophones (its/it's, than/then).
3. **Grammar**: agreement, articles, tense, dangling modifiers, sentence fragments that read as broken.
4. **Terminology**: one name per concept everywhere. For this project:
   - "position" for a search node
   - "A\*", "Weighted A\*", "Greedy best-first" (short form "Greedy")
   - "BFS" after the first use of "breadth-first search"
   - "blocking cars" and "blocking chain" for the heuristics
   - "w" for the weight, "shortest" for optimal solutions in interface text
5. **Notation and punctuation**:
   - the same symbols throughout (× for multiplication in prose, g + h, g + w·h)
   - en dash for ranges (1–4)
   - curly apostrophes in interface text
   - consistent serial commas
6. **Capitalization**: buttons and headings in sentence case, unless the project uses a different convention consistently.
7. **Clarity and tone**: plain words, short sentences, and labels that say what happens. Remove filler and hedging that adds nothing.

## Report

List findings grouped by file, most important first. For each one give the file and line, the current text (short), the problem, and a suggested replacement. Say when an area had no issues. Do not rewrite text that is already correct to suit personal style.
