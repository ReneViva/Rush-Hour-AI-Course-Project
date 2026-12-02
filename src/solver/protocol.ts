// Types shared by the interface, the worker and the Python bridge (python/rushhour/bridge.py).
import type { Board, Move } from '../lib/model';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
export type Preset = { id: string; name: string; difficulty: Difficulty; optimalMoves: number; board: Board; seed?: number };
export type Algorithm = 'bfs' | 'astar' | 'wastar' | 'greedy';
export type Heuristic = 'blockers' | 'blocking_chain';
export type FrameStatus = 'ready' | 'running' | 'solved' | 'unsolvable' | 'limited';

/** Settings shared by every informed search in one comparison. */
export type SearchOptions = { heuristic: Heuristic; weight: number };

export type TreeNode = {
  id: number;
  parentId: number | null;
  move: Move | null;
  depth: number;
  h: number | null;
  /** The value the frontier is ordered by: g + h, g + w·h, or h for Greedy; null for BFS. */
  f: number | null;
  status: 'frontier' | 'expanded' | 'active' | 'goal';
  anchors: number[];
};

export type SearchTrace = {
  nodes: TreeNode[];
  activeId: number;
  activePath: TreeNode[];
  omittedAncestors: number;
  discovered: number;
};

/** Metrics for one finished or running search. */
export type Metrics = {
  status: FrameStatus;
  solutionMoves: number | null;
  expanded: number;
  discovered: number;
  peakFrontier: number;
  runtimeMs: number;
};

export type Frame = Metrics & {
  algorithm: Algorithm;
  heuristic: Heuristic | null;
  weight: number | null;
  board: Board;
  frontier: number;
  g: number | null;
  h: number | null;
  f: number | null;
  blockers: string[];
  moves: Move[] | null;
  tree: SearchTrace;
};

export type FrameSet = Record<Algorithm, Frame>;
export type MetricsSet = Record<Algorithm, Metrics>;

export type WorkerRequest =
  | { type: 'init'; baseUrl: string }
  | { type: 'start'; id: number; board: Board; options: SearchOptions }
  | { type: 'advance'; id: number; rounds: number }
  | { type: 'reset' }
  | { type: 'random'; id: number; seed: number }
  | { type: 'solve'; id: number; board: Board; options: SearchOptions };

export type WorkerReply =
  | { type: 'ready' }
  | { type: 'frames'; id: number; frames: FrameSet }
  | { type: 'preset'; id: number; preset: Preset | null }
  | { type: 'metrics'; id: number; metrics: MetricsSet }
  | { type: 'error'; id?: number; message: string };
