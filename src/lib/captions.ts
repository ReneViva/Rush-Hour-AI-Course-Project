// Live figure captions: each sentence is built from the current numbers, so the
// caption always describes what the figure shows right now.
import { algorithmLabel, formatNumber } from '../solver/algorithms';
import type { Frame } from '../solver/protocol';
import { blockersOf, isSolved, type Board } from './model';

function plural(count: number, one: string, many = `${one}s`) {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

function list(ids: string[]) {
  if (ids.length <= 1) return ids.join('');
  return `${ids.slice(0, -1).join(', ')} and ${ids.at(-1)}`;
}

/** Caption for the playable board: what blocks the red car and what A*'s blocking-cars estimate is. */
export function boardCaption(board: Board): string {
  if (isSolved(board)) return 'The red car X has reached the exit.';
  const blockers = blockersOf(board);
  if (blockers.length === 0) {
    return 'Nothing stands between X and the exit, so one slide finishes the puzzle. A* calls this estimate h = 1.';
  }
  const noun = blockers.length === 1 ? 'Car' : 'Cars';
  const verb = blockers.length === 1 ? 'stands' : 'stand';
  return `${noun} ${list(blockers)} ${verb} between X and the exit, so at least ${blockers.length + 1} slides remain: `
    + `one for each blocker and one for X. A* calls this estimate h = ${blockers.length + 1}.`;
}

/** Caption for one search lane, from its current frame. */
export function laneCaption(frame: Frame): string {
  const name = algorithmLabel(frame.algorithm, frame.weight);
  const expanded = plural(frame.expanded, 'position');
  switch (frame.status) {
    case 'solved':
      return frame.solutionMoves === 0
        ? `${name} started at the goal; there was nothing to search.`
        : `${name} found a ${plural(frame.solutionMoves ?? 0, 'move')} solution after expanding ${expanded}.`;
    case 'unsolvable':
      return `${name} checked every reachable position (${expanded}) and found no way out.`;
    case 'limited':
      return `${name} stopped at its limit after expanding ${expanded}, before deciding whether a solution exists.`;
    case 'ready':
      return `${name} starts with one position on its frontier: the board as you left it.`;
    default: {
      const depth = plural(frame.g ?? 0, 'move');
      const waiting = `${plural(frame.frontier, 'position')} ${frame.frontier === 1 ? 'waits' : 'wait'} on the frontier`;
      if (frame.algorithm === 'bfs') return `${name} is expanding a position ${depth} from the start; ${waiting}.`;
      if (frame.algorithm === 'greedy') return `${name} chose the position with the lowest estimate, h = ${frame.h}; ${waiting}.`;
      const formula = frame.algorithm === 'wastar' ? `g + ${frame.weight} × h = ${frame.g} + ${frame.weight} × ${frame.h}` : `g + h = ${frame.g} + ${frame.h}`;
      return `${name} chose the position with the lowest f = ${formula} = ${frame.f}; ${waiting}.`;
    }
  }
}
