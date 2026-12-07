import type { Board } from './model';

// Same value as model.ts TARGET_ID; imported as a type only so Node can run the tests without a bundler.
const TARGET_ID = 'X';

/**
 * Position figures for the play view: the solver's two heuristics and the exact
 * distance to the goal. This mirrors `python/rushhour/board.py` and
 * `heuristics.py`; `tests/analysis.test.ts` checks it against values the
 * Python solver produced (`tests/fixtures/analysis.json`).
 */

/** Positions the exact-distance search may visit before it gives up. */
export const DISTANCE_LIMIT = 20_000;

type Lane = { id: string; axis: 'H' | 'V'; length: number; lane: number };
type Model = { rows: number; cols: number; lanes: Lane[]; order: number[]; target: number };

function modelOf(board: Board): { model: Model; state: number[] } | null {
  const target = board.vehicles.findIndex(({ id }) => id === TARGET_ID);
  if (target < 0 || board.vehicles[target].axis !== 'H') return null;
  const lanes = board.vehicles.map(({ id, axis, length, row, col }) => ({ id, axis, length, lane: axis === 'H' ? row : col }));
  const order = lanes.map((_, index) => index).sort((a, b) => (lanes[a].id < lanes[b].id ? -1 : lanes[a].id > lanes[b].id ? 1 : 0));
  const state = board.vehicles.map(({ axis, row, col }) => (axis === 'H' ? col : row));
  return { model: { rows: board.rows, cols: board.cols, lanes, order, target }, state };
}

function cells(model: Model, index: number, anchor: number): number[] {
  const { axis, length, lane } = model.lanes[index];
  return Array.from({ length }, (_, offset) => (axis === 'H' ? lane * model.cols + anchor + offset : (anchor + offset) * model.cols + lane));
}

function atGoal(model: Model, state: number[]) {
  return state[model.target] + model.lanes[model.target].length === model.cols;
}

function successors(model: Model, state: number[]): number[][] {
  const grid = new Int16Array(model.rows * model.cols).fill(-1);
  state.forEach((anchor, index) => cells(model, index, anchor).forEach((cell) => { grid[cell] = index; }));
  const result: number[][] = [];
  for (const index of model.order) {
    const { axis, length } = model.lanes[index];
    const last = (axis === 'H' ? model.cols : model.rows) - length;
    for (const direction of [-1, 1]) {
      for (let anchor = state[index] + direction; anchor >= 0 && anchor <= last; anchor += direction) {
        if (!cells(model, index, anchor).every((cell) => grid[cell] === -1 || grid[cell] === index)) break;
        const next = state.slice();
        next[index] = anchor;
        result.push(next);
      }
    }
  }
  return result;
}

function blockerIndices(model: Model, state: number[]): number[] {
  const target = model.lanes[model.target];
  const corridor = new Set<number>();
  for (let col = state[model.target] + target.length; col < model.cols; col++) corridor.add(target.lane * model.cols + col);
  return model.order.filter((index) => cells(model, index, state[index]).some((cell) => corridor.has(cell)));
}

/** For a vertical blocker, the vehicles in the way of each escape from X's row (heuristics._escape_obstacles). */
function escapeObstacles(model: Model, state: number[], index: number): Set<number>[] {
  const { axis, length, lane } = model.lanes[index];
  if (axis !== 'V') return [];
  const row = model.lanes[model.target].lane;
  const top = state[index];
  const spans: Set<number>[] = [];
  const span = (first: number, last: number) => {
    const set = new Set<number>();
    for (let r = first; r <= last; r++) set.add(r * model.cols + lane);
    return set;
  };
  if (row - length >= 0 && top > row - length) spans.push(span(row - length, top - 1));
  if (row + length < model.rows) spans.push(span(top + length, row + length));
  return spans.map((cellsInWay) => new Set(model.lanes.map((_, other) => other)
    .filter((other) => other !== index && cells(model, other, state[other]).some((cell) => cellsInWay.has(cell)))));
}

function blockingChain(model: Model, state: number[], blocking: number[]): number {
  const counted = new Set([...blocking, model.target]);
  const choices = blocking
    .map((index) => escapeObstacles(model, state, index).map((set) => [...set].filter((other) => !counted.has(other))))
    .filter((options) => options.length > 0);
  let fewest = Infinity;
  const visit = (depth: number, union: Set<number>) => {
    if (union.size >= fewest) return;
    if (depth === choices.length) { fewest = union.size; return; }
    for (const option of choices[depth]) visit(depth + 1, new Set([...union, ...option]));
  };
  visit(0, new Set());
  return 1 + blocking.length + (Number.isFinite(fewest) ? fewest : 0);
}

/** Fewest moves to the goal: a number, Infinity when no goal is reachable, or null past DISTANCE_LIMIT positions. */
function exactDistance(model: Model, start: number[], limit: number): number | null {
  if (atGoal(model, start)) return 0;
  const seen = new Set([start.join(',')]);
  let frontier = [start];
  for (let depth = 1; frontier.length; depth++) {
    const next: number[][] = [];
    for (const state of frontier) {
      for (const successor of successors(model, state)) {
        const key = successor.join(',');
        if (seen.has(key)) continue;
        if (atGoal(model, successor)) return depth;
        seen.add(key);
        if (seen.size > limit) return null;
        next.push(successor);
      }
    }
    frontier = next;
  }
  return Infinity;
}

export type PositionAnalysis = {
  legalMoves: number;
  blockingCars: number;
  blockingChain: number;
  trueDistance: number | null;
  atGoal: boolean;
};

export function analysePosition(board: Board, limit = DISTANCE_LIMIT): PositionAnalysis | null {
  const built = modelOf(board);
  if (!built) return null;
  const { model, state } = built;
  const goal = atGoal(model, state);
  const blocking = goal ? [] : blockerIndices(model, state);
  return {
    legalMoves: successors(model, state).length,
    blockingCars: goal ? 0 : 1 + blocking.length,
    blockingChain: goal ? 0 : blockingChain(model, state, blocking),
    trueDistance: exactDistance(model, state, limit),
    atGoal: goal,
  };
}
