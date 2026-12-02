# Working preferences

Ported from the team's Codex setup (`AGENTS.md`). Skills live in `.claude/skills/`, subagents in `.claude/agents/`.

## Clarify missing direction

For a new task or design with missing intent, constraints or direction that would materially change the result, use the `clarify-brief` skill. Read the conversation and project context first, then ask the smallest useful set of specific, relevant questions. Wait for the answers before making the choices that depend on them, use the answers in the work, and continue without another approval round. Carry earlier answers forward. Do not delay clear fixes, simple edits or adequately specified tasks. Follow an explicit request to use your judgment.

## Interface design and implementation

Use `impeccable` as the primary design skill for interface work. The brief, references, existing brand (see `DESIGN.md` and `PRODUCT.md`) and chosen framework take priority over generic aesthetic defaults. Choose effects per surface:

- Task interfaces such as this one: prioritize completing the task. Prefer normal scrolling and useful interaction feedback.
- Portfolios, brand sites and campaigns: expressive typography, deliberate transitions, scroll storytelling or 3D when the brief supports it.

Use the `motion` skill for Motion and CSS animation guidance and the installed `threejs-*` skills for 3D work. Add runtime libraries only when useful and compatible with the stack. Default to free tools and appropriately licensed assets.

For substantial new interfaces, consider the `design_director` subagent before implementation, `motion_engineer` when motion or 3D is justified, and `visual_reviewer` once a render exists. Avoid specialist overhead for trivial changes.

Inspect the rendered result in the browser (the built-in browser or the playwright MCP) at desktop and phone sizes. Review the primary flows, keyboard use, reduced motion, overflow and console errors. Use `web-design-guidelines` for UX and accessibility review and `vercel-react-best-practices` for React performance. Report only checks actually performed.

## Technical review, testing and debugging

Use the relevant skills:

- `find-bugs` and `code-review` for reviewing changes
- `systematic-debugging` for investigating failures
- `verification-before-completion` for evidence that a fix works
- `test-driven-development` when building features or fixes
- `property-based-testing` for useful state or calculation invariants
- `security-best-practices` for supported stacks, and `security-threat-model` when trust boundaries and abuse cases need analysis
- `api-design-principles` for API contracts and `supabase-postgres-best-practices` for PostgreSQL

Test effort should match the change. Testing guidance never authorizes discarding existing or unrelated work.

Subagents in `.claude/agents/`:

- `bug_reviewer`, `backend_reviewer`, `security_reviewer` and `qa_verifier` can independently investigate substantial work
- `search_algorithm_reviewer` checks the search claims in this project
- `proofreader` checks user-facing text

Do not invoke every specialist for every small edit. Review requests produce findings first; apply fixes when the user has requested or authorized them. A finding identifies severity, a verified file and line, triggering conditions, impact, evidence and a concrete correction. Distinguish reproduced failures, code-supported findings and unverified hypotheses, and state material coverage gaps without inventing bugs.

Personal scanner launchers are in `%USERPROFILE%\.local\bin`: `semgrep.cmd`, `osv-scanner.cmd`, `gitleaks.cmd` and `zap.cmd`. Give Semgrep an explicit local rule file or community ruleset rather than `auto`. Choose scanners to fit the scope. A clean scanner report does not establish correct logic. Use ZAP only against scoped local targets, and never start active attacks as a side effect of a review.

Use the `react-admin` and `supabase` skills only for projects that actually use them.

## Proofreading

The instructor asked the team to always proofread. Before finishing any change to user-facing text (interface copy, error messages, README, docs, report or slides), run the `proofread` skill or the `proofreader` subagent, and fix what it finds.

# Rush Hour Lab

A course project for CS246/346 Artificial Intelligence (American University of Armenia). It is a Rush Hour puzzle game and search visualizer that compares BFS, A\*, Weighted A\* and Greedy best-first search. The final presentation is by December 7 and the report is due December 8 (requirements: at least 30 instances, at least three metrics, tables, graphs and summary statistics, and a fair comparison).

## Commands (PowerShell on Windows)

```powershell
npm.cmd ci                      # install
npm.cmd run dev                 # dev server (copies Pyodide and the solver into public/ first)
npm.cmd test                    # Node unit tests + Python unit tests
npm.cmd run build               # type check + production build into dist/
npm.cmd run test:browser        # Playwright tests against the built site (needs a build first)
npm.cmd run benchmark           # writes docs/results/: CSV, summary.md, charts
python -B tools/generate_presets.py --check   # presets still reproduce from the fixed seed
```

## Architecture

- `python/rushhour/` is the solver package. It runs natively for tests and benchmarks and in the browser through Pyodide. Modules: `board` (rules, legal moves), `heuristics`, `search` (one engine with BFS, A\*, Weighted A\* and Greedy strategies), `trace` (search-tree sample), `generator` (presets and random puzzles), `bridge` (JSON API for the worker).
- `tools/prepare-assets.mjs` copies the package into `public/python/rushhour/` with a `manifest.json`. `src/solver/solver.worker.ts` writes those files into Pyodide's file system and imports `rushhour.bridge`. Restart `npm run dev` after editing Python.
- `src/hooks/useSolverWorker.ts` owns the worker and the comparison playback state machine; replies to superseded requests are dropped by ID.
- `src/solver/algorithms.ts` is the single source for algorithm names, rules and guarantees shown in the interface.
- `src/lib/model.ts` duplicates the move rules in TypeScript for hand play. `tests/fixtures/boards.json` keeps the Python and TypeScript rules in sync.

## Invariants (keep the tests proving them)

- One slide of any distance is one move, with cost 1.
- Both heuristics are admissible and consistent. Verify any new heuristic against exact distances from a reverse BFS before claiming it.
- BFS (goal test at generation) and A\* (goal test at selection, with reopening) return a shortest solution.
- Weighted A\* (no reopening) returns at most w times the shortest. Greedy has no length guarantee.
- Searches are deterministic: ties go to the smaller h, then discovery order.
- The preset library must keep reproducing exactly from its seed.
