import type { Board, Move } from '../lib/model';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
export type Preset = { id: string; name: string; difficulty: Difficulty; optimalMoves: number; board: Board; seed?: number };
export type Algorithm = 'bfs' | 'astar';
export type FrameStatus = 'ready' | 'running' | 'solved' | 'unsolvable' | 'limited';

export type TreeNode = {
  id: number;
  parentId: number | null;
  move: Move | null;
  depth: number;
  h: number | null;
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

export type Frame = {
  status: FrameStatus;
  board: Board;
  frontier: number;
  expanded: number;
  peakFrontier: number;
  runtimeMs: number;
  g: number | null;
  h: number | null;
  f: number | null;
  blockers: string[];
  moves: Move[] | null;
  tree: SearchTrace;
};

export type FramePair = { bfs: Frame; astar: Frame };

export type WorkerRequest =
  | { type: 'init'; baseUrl: string }
  | { type: 'start'; id: number; board: Board }
  | { type: 'advance'; id: number; rounds: number }
  | { type: 'reset' }
  | { type: 'random'; id: number; seed: number };

export type WorkerReply =
  | { type: 'ready' }
  | { type: 'frames'; id: number; frames: FramePair }
  | { type: 'preset'; id: number; preset: Preset | null }
  | { type: 'error'; id?: number; message: string };
