import assert from 'node:assert/strict';
import test from 'node:test';
import { filterRows, summarize, toCsv, type BenchmarkRow } from '../src/lib/benchmarkStats.ts';
import type { Metrics, Preset } from '../src/solver/protocol.ts';

const board = { rows: 6, cols: 6, vehicles: [] };
const easy: Preset = { id: 'beginner-01', name: 'Easy', difficulty: 'Beginner', optimalMoves: 3, board };
const hard: Preset = { id: 'expert-01', name: 'Hard', difficulty: 'Expert', optimalMoves: 20, board };

function metrics(solutionMoves: number | null, expanded: number, status: Metrics['status'] = 'solved'): Metrics {
  return { status, solutionMoves, expanded, discovered: expanded * 2, peakFrontier: expanded, runtimeMs: expanded / 10 };
}

const rows: BenchmarkRow[] = [
  { preset: easy, algorithm: 'wastar', metrics: metrics(3, 10) },
  { preset: hard, algorithm: 'wastar', metrics: metrics(24, 30) },
  { preset: hard, algorithm: 'greedy', metrics: metrics(null, 50, 'limited') },
];

test('summary reports success, optimality and spread', () => {
  const summary = summarize(filterRows(rows, 'wastar', 'All'))!;
  assert.equal(summary.runs, 2);
  assert.equal(summary.solved, 2);
  assert.equal(summary.optimal, 1);
  assert.equal(summary.meanExtraMoves, 2);
  assert.equal(summary.maxExtraMoves, 4);
  assert.deepEqual(summary.expanded, { mean: 20, min: 10, max: 30 });
  assert.equal(summary.runtimeMs.total, 4);
});

test('unsolved runs count against success but not solution quality', () => {
  const summary = summarize(filterRows(rows, 'greedy', 'Expert'))!;
  assert.equal(summary.solved, 0);
  assert.equal(summary.optimal, 0);
  assert.equal(summary.meanExtraMoves, 0);
  assert.equal(summarize(filterRows(rows, 'greedy', 'Beginner')), null);
});

test('CSV has one row per run with blank fields where they do not apply', () => {
  const lines = toCsv(rows, 'blockers', 2).trim().split('\n');
  assert.equal(lines.length, 4);
  assert.match(lines[0], /^puzzle,difficulty,algorithm/);
  assert.equal(lines[2], 'expert-01,Expert,wastar,blockers,2,solved,20,24,4,30,60,30,3.000');
  assert.equal(lines[3], 'expert-01,Expert,greedy,blockers,,limited,20,,,50,100,50,5.000');
});
