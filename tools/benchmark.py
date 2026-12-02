"""Benchmark every search configuration on the 32 presets and write report-ready results.

Outputs (in --out, default docs/results/):
  benchmark.csv        one row per puzzle and configuration
  summary.md           per-tier tables with mean/min/max and success rates
  expanded_by_tier.svg chart of mean expanded positions per tier (log scale)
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
HEURISTIC_NAMES = {"blockers": "blocking cars", "blocking_chain": "blocking chain"}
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
    name = f"Weighted A* (w = {weight:g})" if algorithm == "wastar" else \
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
    lines = ["| Configuration | Solved | Shortest found | Extra moves (mean / max) | Expanded (mean / min / max)"
             " | Peak frontier (mean) | Search time ms (mean / max) |",
             "|---|---|---|---|---|---|---|"]
    for config in configurations():
        group = groups[config]
        solved = [row for row in group if row["status"] == "solved"]
        optimal = sum(row["extra_moves"] == 0 for row in solved)
        extra = [row["extra_moves"] for row in solved]
        expanded = stats([row["expanded"] for row in group])
        runtime = stats([row["median_runtime_ms"] for row in group])
        lines.append(
            f"| {label(*config)} | {len(solved)}/{len(group)} | {100 * optimal / len(group):.0f}% "
            f"| {f'{statistics.fmean(extra):.2f} / {max(extra)}' if extra else '—'} "
            f"| {expanded[0]:,.0f} / {expanded[1]:,} / {expanded[2]:,} "
            f"| {statistics.fmean(row['peak_frontier'] for row in group):,.0f} "
            f"| {runtime[0]:.1f} / {runtime[2]:.1f} |")
    return "\n".join(lines)


def write_summary(rows, path, repeats):
    parts = ["# Benchmark summary", "",
             f"32 BFS-certified 6×6 presets (8 per tier). Runtime is the median of {repeats} runs after a "
             "warm-up, solver work only. Same boards, move model and limits for every configuration. "
             "\"Shortest found\" is the share of puzzles solved in the fewest possible moves.", "",
             "## All puzzles", "", summary_table(rows, TIERS)]
    for tier in TIERS:
        parts += ["", f"## {tier}", "", summary_table(rows, (tier,))]
    path.write_text("\n".join(parts) + "\n", encoding="utf-8")


PALETTE = {"BFS": "#5b6b7a", "A*": "#244c39", "Weighted A*": "#a86f12", "Greedy": "#7d4f9e"}
SVG_HEAD = ('<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
            'font-family="Manrope, Arial, sans-serif" font-size="12">\n<rect width="{w}" height="{h}" fill="#faf8f0"/>')


def nice_ceiling(value):
    """Round up to 1, 2, 4 or 8 x 10^n so quarter ticks are round numbers."""
    power = 10 ** math.floor(math.log10(value)) if value > 0 else 1
    return next(f * power for f in (1, 2, 4, 8, 10) if value <= f * power)


def color(name):
    for prefix in sorted(PALETTE, key=len, reverse=True):
        if name.startswith(prefix):
            return PALETTE[prefix]
    return "#20352c"


def svg_bar_chart(path, title, groups, series, value, unit):
    """Grouped bars on a log scale: ``groups`` on the x axis, one bar per entry in ``series``."""
    width, height, left, bottom, top = 760, 380, 70, 80, 46
    plot_w, plot_h = width - left - 20, height - top - bottom
    peak = 10 ** math.ceil(math.log10(max(max(value(g, n) for g in groups for n in series), 10)))

    def scale(v):
        return plot_h * math.log10(max(v, 1)) / math.log10(peak)

    out = [SVG_HEAD.format(w=width, h=height),
           f'<text x="{left}" y="26" font-size="15" font-weight="700" fill="#20352c">{title}</text>']
    for power in range(int(math.log10(peak)) + 1):
        y = top + plot_h - scale(10 ** power)
        out.append(f'<line x1="{left}" y1="{y:.1f}" x2="{left + plot_w}" y2="{y:.1f}" stroke="#d7d5c7"/>')
        out.append(f'<text x="{left - 6}" y="{y + 4:.1f}" text-anchor="end" fill="#586459">{10 ** power:,}</text>')
    slot = plot_w / len(groups)
    bar = slot * 0.8 / len(series)
    for gi, group in enumerate(groups):
        x0 = left + gi * slot + slot * 0.1
        for si, name in enumerate(series):
            v = value(group, name)
            h = scale(v)
            opacity = 0.6 if "chain" in name else 1
            out.append(f'<rect x="{x0 + si * bar:.1f}" y="{top + plot_h - h:.1f}" width="{bar - 2:.1f}" '
                       f'height="{h:.1f}" fill="{color(name)}" opacity="{opacity}"><title>{group}, {name}: '
                       f'{v:,.0f} {unit}</title></rect>')
        out.append(f'<text x="{left + gi * slot + slot / 2:.1f}" y="{top + plot_h + 18}" text-anchor="middle" '
                   f'font-weight="700" fill="#20352c">{group}</text>')
    out.append(f'<line x1="{left}" y1="{top + plot_h}" x2="{left + plot_w}" y2="{top + plot_h}" stroke="#586459"/>')
    lx, ly = left, height - 34
    for name in series:
        needed = 24 + 6.6 * len(name)
        if lx + needed > width - 20:
            lx, ly = left, ly + 18
        opacity = 0.6 if "chain" in name else 1
        out.append(f'<rect x="{lx}" y="{ly - 9}" width="10" height="10" fill="{color(name)}" opacity="{opacity}"/>')
        out.append(f'<text x="{lx + 14}" y="{ly}" fill="#20352c">{name}</text>')
        lx += needed
    out.append("</svg>")
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


def svg_tradeoff(path, title, curves):
    """Speed vs quality: x = total extra moves over optimal, y = total expanded positions; one line per heuristic."""
    width, height, left, bottom, top, right = 760, 420, 80, 60, 46, 30
    plot_w, plot_h = width - left - right, height - top - bottom
    points = [point for _, curve in curves for point in curve]
    x_max = nice_ceiling(max(x for _, x, _ in points) or 1)
    y_max = nice_ceiling(max(y for _, _, y in points))

    def sx(x):
        return left + plot_w * x / x_max

    def sy(y):
        return top + plot_h - plot_h * y / y_max

    out = [SVG_HEAD.format(w=width, h=height),
           f'<text x="{left}" y="26" font-size="15" font-weight="700" fill="#20352c">{title}</text>']
    for f in (0, .25, .5, .75, 1):
        out.append(f'<line x1="{left}" y1="{sy(y_max * f):.1f}" x2="{left + plot_w}" y2="{sy(y_max * f):.1f}" '
                   f'stroke="#d7d5c7"/>')
        out.append(f'<text x="{left - 6}" y="{sy(y_max * f) + 4:.1f}" text-anchor="end" fill="#586459">'
                   f'{y_max * f:,.0f}</text>')
        out.append(f'<text x="{sx(x_max * f):.1f}" y="{top + plot_h + 18}" text-anchor="middle" fill="#586459">'
                   f'{x_max * f:g}</text>')
    out.append(f'<text x="{left + plot_w / 2}" y="{height - 14}" text-anchor="middle" fill="#20352c">'
               f'Extra moves over the shortest solutions (total, 32 puzzles): lower is better</text>')
    out.append(f'<text transform="translate(18 {top + plot_h / 2}) rotate(-90)" text-anchor="middle" '
               f'fill="#20352c">Expanded positions (total): lower is faster</text>')
    styles = {"blockers": ("#244c39", ""), "blocking_chain": ("#a86f12", "6 4")}
    for name, curve in curves:
        stroke, dash = styles[name]
        d = " ".join(f"{'M' if i == 0 else 'L'} {sx(x):.1f} {sy(y):.1f}" for i, (_, x, y) in enumerate(curve))
        out.append(f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="2" stroke-dasharray="{dash}"/>')
        for text, x, y in curve:
            out.append(f'<circle cx="{sx(x):.1f}" cy="{sy(y):.1f}" r="4.5" fill="{stroke}"><title>{text}, '
                       f'{HEURISTIC_NAMES[name]}: {y:,} expanded positions, {x} extra moves</title></circle>')
            out.append(f'<text x="{sx(x) + 7:.1f}" y="{sy(y) - 7:.1f}" fill="{stroke}" font-size="11" '
                       f'font-weight="700">{text}</text>')
    lx = left + plot_w - 230
    for i, (name, _) in enumerate(curves):
        stroke, dash = styles[name]
        y = top + 8 + 18 * i
        out.append(f'<line x1="{lx}" y1="{y}" x2="{lx + 26}" y2="{y}" stroke="{stroke}" stroke-width="2" '
                   f'stroke-dasharray="{dash}"/>')
        out.append(f'<text x="{lx + 32}" y="{y + 4}" fill="#20352c">Heuristic: {HEURISTIC_NAMES[name]}</text>')
    out.append("</svg>")
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


def write_charts(rows, out):
    by = defaultdict(list)
    for row in rows:
        by[(row["difficulty"], label(*key(row)))].append(row)
    configs = (("bfs", None, None), ("astar", "blockers", None), ("astar", "blocking_chain", None),
               ("wastar", "blockers", 2.0), ("greedy", "blockers", None))
    series = [label(*config) for config in configs]
    svg_bar_chart(out / "expanded_by_tier.svg", "Mean expanded positions per puzzle, by difficulty (log scale)",
                  TIERS, series, lambda group, name: statistics.fmean(r["expanded"] for r in by[(group, name)]),
                  "positions")
    totals = defaultdict(lambda: [0, 0])
    for row in rows:
        totals[key(row)][0] += row["expanded"]
        if row["status"] != "solved":
            raise SystemExit(f"{label(*key(row))} did not solve {row['puzzle']}; the trade-off chart needs every run solved.")
        totals[key(row)][1] += row["extra_moves"]
    curves = []
    for heuristic in HEURISTIC_NAMES:
        steps = [("A*", ("astar", heuristic, None))]
        steps += [(f"w={w:g}", ("wastar", heuristic, w)) for w in WEIGHTS]
        steps += [("Greedy", ("greedy", heuristic, None))]
        curves.append((heuristic, [(text, totals[config][1], totals[config][0]) for text, config in steps]))
    svg_tradeoff(out / "weight_tradeoff.svg", "Speed vs solution quality as the weight grows (32 puzzles)", curves)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--repeats", type=int, default=3, help="timed runs per puzzle and configuration")
    parser.add_argument("--out", type=Path, default=ROOT / "docs" / "results", help="output directory")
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
