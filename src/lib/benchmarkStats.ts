// Summary statistics for the in-app benchmark (pure functions, unit-tested in tests/benchmarkStats.test.ts).
import type { Algorithm, Difficulty, Metrics, MetricsSet, Preset } from '../solver/protocol';

export const TIERS: readonly Difficulty[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export type BenchmarkRow = { preset: Preset; algorithm: Algorithm; metrics: Metrics };

export type Summary = {
  runs: number;
  solved: number;
  /** Runs whose solution has exactly the known optimal number of moves. */
  optimal: number;
  meanExtraMoves: number;
  maxExtraMoves: number;
  expanded: { mean: number; min: number; max: number };
  meanPeakFrontier: number;
  runtimeMs: { mean: number; total: number };
};

export function toRows(preset: Preset, metrics: MetricsSet): BenchmarkRow[] {
  return (Object.keys(metrics) as Algorithm[]).map((algorithm) => ({ preset, algorithm, metrics: metrics[algorithm] }));
}

function mean(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

export function summarize(rows: BenchmarkRow[]): Summary | null {
  if (!rows.length) return null;
  const solved = rows.filter(({ metrics }) => metrics.status === 'solved' && metrics.solutionMoves !== null);
  const extra = solved.map(({ metrics, preset }) => metrics.solutionMoves! - preset.optimalMoves);
  const expanded = rows.map(({ metrics }) => metrics.expanded);
  const runtime = rows.map(({ metrics }) => metrics.runtimeMs);
  return {
    runs: rows.length,
    solved: solved.length,
    optimal: extra.filter((value) => value === 0).length,
    meanExtraMoves: mean(extra),
    maxExtraMoves: extra.length ? Math.max(...extra) : 0,
    expanded: { mean: mean(expanded), min: Math.min(...expanded), max: Math.max(...expanded) },
    meanPeakFrontier: mean(rows.map(({ metrics }) => metrics.peakFrontier)),
    runtimeMs: { mean: mean(runtime), total: runtime.reduce((sum, value) => sum + value, 0) },
  };
}

export function filterRows(rows: BenchmarkRow[], algorithm: Algorithm, tier: Difficulty | 'All') {
  return rows.filter((row) => row.algorithm === algorithm && (tier === 'All' || row.preset.difficulty === tier));
}

const CSV_FIELDS = ['puzzle', 'difficulty', 'algorithm', 'heuristic', 'weight', 'status', 'optimal_moves',
  'solution_moves', 'extra_moves', 'expanded', 'discovered', 'peak_frontier', 'runtime_ms'] as const;

export function toCsv(rows: BenchmarkRow[], heuristic: string, weight: number) {
  const lines = rows.map(({ preset, algorithm, metrics }) => {
    const moves = metrics.solutionMoves;
    return [preset.id, preset.difficulty, algorithm, algorithm === 'bfs' ? '' : heuristic,
      algorithm === 'wastar' ? weight : '', metrics.status, preset.optimalMoves, moves ?? '',
      moves === null ? '' : moves - preset.optimalMoves, metrics.expanded, metrics.discovered,
      metrics.peakFrontier, metrics.runtimeMs.toFixed(3)].join(',');
  });
  return [CSV_FIELDS.join(','), ...lines].join('\n') + '\n';
}
