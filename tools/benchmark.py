"""Benchmark every search configuration on the 32 presets and write report-ready results.

Outputs (in --out, default reports/):
  benchmark.csv        one row per puzzle and configuration
  summary.md           per-tier tables with mean/min/max and success rates
  expanded_by_tier.svg chart of mean expanded states per tier (log scale)
  weight_tradeoff.svg  chart of Weighted A* speed vs solution quality

Fairness: every configuration solves the same boards with the same move model,
the same state and time limits, and the same Python interpreter. Runtime counts
solver work only and is the median of --repeats runs after one warm-up run.
"""

import argparse
import csv
import json
import math
import statistics
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python"))
from rushhour import Board, SearchEngine  # noqa: E402

TIERS = ("Beginner", "Intermediate", "Advanced", "Expert")
WEIGHTS = (1.5, 2.0, 3.0, 5.0)
HEURISTIC_NAMES = {"blockers": "blockers", "blocking_chain": "blocking chain"}
FIELDS = ("puzzle", "difficulty", "algorithm", "heuristic", "weight", "status", "optimal_moves",
          "solution_moves", "extra_moves", "expanded", "discovered", "peak_frontier", "median_runtime_ms")


def configurations():
    yield "bfs", None, None
    for heuristic in HEURISTIC_NAMES:
        yield "astar", heuristic, None
        for weight in WEIGHTS:
            yield "wastar", heuristic, weight
        yield "greedy", heuristic, None


def label(algorithm, heuristic, weight):
    name = f"Weighted A* (w={weight:g})" if algorithm == "wastar" else \
        {"bfs": "BFS", "astar": "A*", "greedy": "Greedy"}[algorithm]
    return name if heuristic is None else f"{name}, {HEURISTIC_NAMES[heuristic]}"


def run(board, algorithm, heuristic, weight, repeats):
    def once():
        return SearchEngine(board, algorithm, heuristic or "blockers", weight or 2.0).run().summary()
    once()  # Warm-up on the same board before collecting times.
    runs = [once() for _ in range(repeats)]
    deterministic = {(r["status"], r["solutionMoves"], r["expanded"], r["peakFrontier"]) for r in runs}
    if len(deterministic) != 1:
        raise SystemExit(f"Inconsistent results for {label(algorithm, heuristic, weight)}.")
    result = dict(runs[0])
    result["runtimeMs"] = statistics.median(r["runtimeMs"] for r in runs)
    return result


def collect(presets, repeats):
    rows = []
    for preset in presets:
        board = Board.from_wire(preset["board"])
        optimal = preset["optimalMoves"]
        for algorithm, heuristic, weight in configurations():
            result = run(board, algorithm, heuristic, weight, repeats)
            moves = result["solutionMoves"]
            if algorithm in ("bfs", "astar") and moves != optimal:
                raise SystemExit(f"{label(algorithm, heuristic, weight)} was not optimal on {preset['id']}.")
            if algorithm == "wastar" and moves is not None and moves > weight * optimal:
                raise SystemExit(f"{label(algorithm, heuristic, weight)} broke its bound on {preset['id']}.")
            rows.append({
                "puzzle": preset["id"], "difficulty": preset["difficulty"], "algorithm": algorithm,
                "heuristic": heuristic or "", "weight": weight or "", "status": result["status"],
                "optimal_moves": optimal, "solution_moves": moves,
                "extra_moves": moves - optimal if moves is not None else "",
                "expanded": result["expanded"], "discovered": result["discovered"],
                "peak_frontier": result["peakFrontier"],
                "median_runtime_ms": round(result["runtimeMs"], 3),
            })
    return rows


def key(row):
    return row["algorithm"], row["heuristic"] or None, row["weight"] or None


def stats(values):
    return statistics.fmean(values), min(values), max(values)


def summary_table(rows, tiers):
    groups = defaultdict(list)
    for row in rows:
        if row["difficulty"] in tiers:
            groups[key(row)].append(row)
    lines = ["| Configuration | Solved | Optimal | Extra moves (mean / max) | Expanded (mean / min / max)"
             " | Peak frontier (mean) | Runtime ms (mean / max) |",
             "|---|---|---|---|---|---|---|"]
    for config in configurations():
        group = groups[config]
        solved = [row for row in group if row["status"] == "solved"]
        optimal = sum(row["extra_moves"] == 0 for row in solved)
        extra = [row["extra_moves"] for row in solved] or [0]
        expanded = stats([row["expanded"] for row in group])
        runtime = stats([row["median_runtime_ms"] for row in group])
        lines.append(
            f"| {label(*config)} | {len(solved)}/{len(group)} | {100 * optimal / len(group):.0f}% "
            f"| {statistics.fmean(extra):.2f} / {max(extra)} "
            f"| {expanded[0]:,.0f} / {expanded[1]:,} / {expanded[2]:,} "
            f"| {statistics.fmean(row['peak_frontier'] for row in group):,.0f} "
            f"| {runtime[0]:.1f} / {runtime[2]:.1f} |")
    return "\n".join(lines)


def write_summary(rows, path, repeats):
    parts = ["# Benchmark summary", "",
             f"32 BFS-certified 6x6 presets (8 per tier). Runtime is the median of {repeats} runs after a "
             "warm-up, solver work only. Same boards, move model and limits for every configuration. "
             "\"Optimal\" is the share of puzzles solved in the fewest possible moves.", "",
             "## All puzzles", "", summary_table(rows, TIERS)]
    for tier in TIERS:
        parts += ["", f"## {tier}", "", summary_table(rows, (tier,))]
    path.write_text("\n".join(parts) + "\n", encoding="utf-8")


def svg_bar_chart(path, title, groups, series, value, log_scale, unit):
    """Grouped bars: ``groups`` on the x axis, one bar per entry in ``series``."""
    width, height, left, bottom, top = 760, 360, 70, 60, 46
    plot_w, plot_h = width - left - 20, height - top - bottom
    values = [value(group, name) for group in groups for name, _ in series]
    peak = max(values) or 1
    def scale(v):
        if log_scale:
            return plot_h * math.log10(max(v, 1)) / math.log10(max(peak, 10))
        return plot_h * v / peak
    palette = ["#244c39", "#b8312a", "#c58b2b", "#4a6fa5", "#7d5ba6", "#6b8f71"]
    slot = plot_w / len(groups)
    bar = slot * 0.8 / len(series)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
           f'viewBox="0 0 {width} {height}" font-family="Manrope, Arial, sans-serif" font-size="12">',
           f'<rect width="{width}" height="{height}" fill="#faf8f0"/>',
           f'<text x="{left}" y="24" font-size="15" font-weight="700" fill="#20352c">{title}</text>',
           f'<line x1="{left}" y1="{top + plot_h}" x2="{left + plot_w}" y2="{top + plot_h}" stroke="#586459"/>']
    ticks = [10 ** p for p in range(0, int(math.log10(max(peak, 10))) + 1)] if log_scale else \
        [peak * f for f in (0, 0.25, 0.5, 0.75, 1)]
    for tick in ticks:
        y = top + plot_h - scale(tick)
        out.append(f'<line x1="{left}" y1="{y:.1f}" x2="{left + plot_w}" y2="{y:.1f}" stroke="#d7d5c7"/>')
        out.append(f'<text x="{left - 6}" y="{y + 4:.1f}" text-anchor="end" fill="#586459">{tick:,.0f}</text>')
    for gi, group in enumerate(groups):
        x0 = left + gi * slot + slot * 0.1
        for si, (name, _) in enumerate(series):
            v = value(group, name)
            h = scale(v)
            out.append(f'<rect x="{x0 + si * bar:.1f}" y="{top + plot_h - h:.1f}" width="{bar - 2:.1f}" '
                       f'height="{h:.1f}" fill="{palette[si % len(palette)]}"><title>{name}: {v:,.1f} {unit}'
                       f'</title></rect>')
        out.append(f'<text x="{left + gi * slot + slot / 2:.1f}" y="{top + plot_h + 18}" text-anchor="middle" '
                   f'fill="#20352c">{group}</text>')
    lx = left
    for si, (_, text) in enumerate(series):
        out.append(f'<rect x="{lx}" y="{height - 22}" width="10" height="10" fill="{palette[si % len(palette)]}"/>')
        out.append(f'<text x="{lx + 14}" y="{height - 13}" fill="#20352c">{text}</text>')
        lx += 14 + 7 * len(text) + 16
    out.append("</svg>")
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


def write_charts(rows, out):
    by = defaultdict(list)
    for row in rows:
        by[(row["difficulty"], label(*key(row)))].append(row)
    mean = lambda field: lambda group, name: statistics.fmean(r[field] for r in by[(group, name)])
    series = [(label(*c), label(*c)) for c in (("bfs", None, None), ("astar", "blockers", None),
                                                ("astar", "blocking_chain", None), ("wastar", "blockers", 2.0),
                                                ("greedy", "blockers", None))]
    svg_bar_chart(out / "expanded_by_tier.svg", "Mean expanded states per tier (log scale)",
                  TIERS, series, mean("expanded"), True, "states")
    weights = [label("wastar", "blockers", w) for w in WEIGHTS]
    groups = ["A*"] + [f"w={w:g}" for w in WEIGHTS] + ["Greedy"]
    names = [label("astar", "blockers", None)] + weights + [label("greedy", "blockers", None)]
    totals = defaultdict(lambda: [0, 0])
    for row in rows:
        totals[label(*key(row))][0] += row["expanded"]
        totals[label(*key(row))][1] += row["extra_moves"] or 0
    svg_bar_chart(out / "weight_tradeoff.svg",
                  "Weighted A* (blockers): total expanded states vs extra moves over optimal, 32 puzzles",
                  groups, [("expanded", "Expanded states / 100"), ("extra", "Extra moves")],
                  lambda group, name: totals[names[groups.index(group)]][0] / 100 if name == "expanded"
                  else totals[names[groups.index(group)]][1], False, "")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--repeats", type=int, default=3, help="timed runs per puzzle and configuration")
    parser.add_argument("--out", type=Path, default=ROOT / "reports", help="output directory")
    args = parser.parse_args()
    if args.repeats < 1:
        parser.error("--repeats must be positive")
    presets = json.loads((ROOT / "src" / "data" / "presets.json").read_text(encoding="utf-8"))
    rows = collect(presets, args.repeats)
    args.out.mkdir(parents=True, exist_ok=True)
    with (args.out / "benchmark.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    write_summary(rows, args.out / "summary.md", args.repeats)
    write_charts(rows, args.out)
    print(f"Wrote {len(rows)} rows, summary.md and two charts to {args.out}.")


if __name__ == "__main__":
    main()
