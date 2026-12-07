import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { analysePosition } from '../src/lib/analysis.ts';
import type { Board } from '../src/lib/model.ts';

// Produced by the Python solver: python -B tools/generate_analysis_fixture.py
const { cases } = JSON.parse(readFileSync(new URL('./fixtures/analysis.json', import.meta.url), 'utf8')) as {
  cases: { preset: string; board: Board; legalMoves: number; blockingCars: number; blockingChain: number;
    trueDistance: number | null; atGoal: boolean }[];
};

test('position analysis matches the Python solver', () => {
  assert.ok(cases.length > 100);
  for (const { preset, board, trueDistance, ...expected } of cases) {
    const actual = analysePosition(board);
    assert.ok(actual, preset);
    assert.deepEqual(actual, { ...expected, trueDistance: trueDistance ?? Infinity }, preset);
  }
});

test('the exact distance gives up past its limit instead of guessing', () => {
  const board = cases.find(({ trueDistance }) => (trueDistance ?? 0) > 10)!.board;
  assert.equal(analysePosition(board, 5)?.trueDistance, null);
});

test('a board without a target car has no analysis', () => {
  assert.equal(analysePosition({ rows: 6, cols: 6, vehicles: [] }), null);
});
