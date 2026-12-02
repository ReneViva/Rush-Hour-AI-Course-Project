// One place for algorithm and heuristic names, rules and guarantees shown in the interface.
import type { Algorithm, Heuristic, SearchOptions } from './protocol';

export const ALGORITHMS: readonly Algorithm[] = ['bfs', 'astar', 'wastar', 'greedy'];
export const WEIGHTS: readonly number[] = [1.5, 2, 3, 5];
export const DEFAULT_OPTIONS: SearchOptions = { heuristic: 'blockers', weight: 2 };

type AlgorithmInfo = {
  name: string;
  short: string;
  /** How the next position is chosen. */
  rule: string;
  /** What the solution is guaranteed to be. */
  guarantee: string;
};

export const algorithmInfo: Record<Algorithm, AlgorithmInfo> = {
  bfs: {
    name: 'Breadth-first search', short: 'BFS',
    rule: 'Explores positions in order of moves from the start.',
    guarantee: 'Always finds a shortest solution.',
  },
  astar: {
    name: 'A* search', short: 'A*',
    rule: 'Picks the lowest f = g + h: moves so far plus estimated moves left.',
    guarantee: 'Finds a shortest solution, because h never overestimates.',
  },
  wastar: {
    name: 'Weighted A* search', short: 'Weighted A*',
    rule: 'Picks the lowest f = g + w·h, trusting the estimate w times more.',
    guarantee: 'Finds a solution at most w times the shortest.',
  },
  greedy: {
    name: 'Greedy best-first search', short: 'Greedy',
    rule: 'Picks the lowest h, ignoring the moves already made.',
    guarantee: 'Finds a solution, with no limit on its length.',
  },
};

export const heuristicInfo: Record<Heuristic, { name: string; description: string }> = {
  blockers: {
    name: 'Blocking cars',
    description: 'h = 1 for the red car’s final slide, plus 1 for each vehicle between it and the exit.',
  },
  blocking_chain: {
    name: 'Blocking chain',
    description: 'Blocking cars, plus the fewest other vehicles that must move so every blocker can get out of the red car’s way.',
  },
};

export function weightLabel(weight: number) {
  return `w = ${weight}`;
}

/** Short algorithm label that includes the weight for Weighted A*. */
export function algorithmLabel(algorithm: Algorithm, weight: number | null) {
  const { short } = algorithmInfo[algorithm];
  return algorithm === 'wastar' && weight !== null ? `${short} (${weightLabel(weight)})` : short;
}

/** Formula behind the frontier order, written with the current numbers when they are given. */
export function scoreFormula(algorithm: Algorithm, weight: number | null, g?: number, h?: number | null) {
  const known = g !== undefined && h !== undefined && h !== null;
  switch (algorithm) {
    case 'astar': return known ? `${g} + ${h}` : 'g + h';
    case 'wastar': return known ? `${g} + ${weight} × ${h}` : `g + ${weight ?? 'w'} × h`;
    case 'greedy': return known ? `${h}` : 'h';
    default: return known ? `${g}` : 'g';
  }
}

export function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
}
