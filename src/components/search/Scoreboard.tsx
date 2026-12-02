import { ALGORITHMS, algorithmLabel, formatNumber } from '../../solver/algorithms';
import type { Algorithm, Frame, FrameSet } from '../../solver/protocol';
import { Icon } from '../Icons';
import { statusLabels } from './Lane';

/** The shortest solution length, known once BFS or A* (both optimal) has solved the board. */
export function shortestMoves(frames: FrameSet) {
  for (const algorithm of ['bfs', 'astar'] as const) {
    const { status, solutionMoves } = frames[algorithm];
    if (status === 'solved' && solutionMoves !== null) return solutionMoves;
  }
  return null;
}

/** Compare effort with a reference search; null when the reference did not finish, since its count is not comparable. */
function effortPhrase(frame: Frame, reference: Frame, referenceName: string) {
  if (reference.status !== 'solved' || reference.expanded === 0) return null;
  if (frame.expanded === reference.expanded) return `expanded as many positions as ${referenceName}`;
  const change = 100 * (reference.expanded - frame.expanded) / reference.expanded;
  const size = Math.abs(change) < 1 ? 'less than 1%' : `${Math.round(Math.abs(change))}%`;
  return `expanded ${size} ${change > 0 ? 'fewer' : 'more'} positions than ${referenceName}`;
}

/** Plain-language reading of the comparison, built from the measured numbers. */
export function interpret(frames: FrameSet): string[] {
  const shortest = shortestMoves(frames);
  const { bfs, astar, wastar, greedy } = frames;
  if (shortest === null) return ['Neither BFS nor A* finished, so the shortest solution length is unknown.'];
  const lines: string[] = [];
  if (bfs.status === 'solved' && astar.status === 'solved') {
    lines.push(`BFS and A* both found the shortest solution: ${shortest} ${shortest === 1 ? 'move' : 'moves'}. `
      + `A* ${effortPhrase(astar, bfs, 'BFS')}, because h points it toward the exit.`);
  } else {
    const finished = bfs.status === 'solved' ? 'BFS' : 'A*';
    lines.push(`${finished} found the shortest solution: ${shortest} ${shortest === 1 ? 'move' : 'moves'}. `
      + `The other optimal search stopped at a limit.`);
  }
  for (const frame of [wastar, greedy]) {
    if (frame.status !== 'solved' || frame.solutionMoves === null) continue;
    const name = algorithmLabel(frame.algorithm, frame.weight);
    const extra = frame.solutionMoves - shortest;
    const quality = extra === 0 ? 'still found a shortest solution'
      : `found a solution ${extra} ${extra === 1 ? 'move' : 'moves'} longer than the shortest`;
    const bound = frame.algorithm === 'wastar' && frame.weight !== null
      ? ` (its guarantee allows up to ${Number((frame.weight * shortest).toFixed(1))})` : '';
    const effort = effortPhrase(frame, astar, 'A*');
    lines.push(`${name} ${effort ? `${effort} and ` : ''}${quality}${bound}.`);
  }
  return lines;
}

/** A count with a bar whose length is the count on one linear scale shared by the table. */
export function EffortCell({ value, max, algorithm, digits = 0 }: { value: number; max: number; algorithm: Algorithm; digits?: number }) {
  return (
    <span className="effort-cell">
      <span className="effort-bar" aria-hidden="true">
        <span className={`algorithm-key--${algorithm}`} style={{ inlineSize: `${(100 * value) / max}%` }} />
      </span>
      {formatNumber(value, digits)}
    </span>
  );
}

/** Set every number in a sentence in the data face, so each claim shows the figure behind it. */
function Cited({ text }: { text: string }) {
  return <>{text.split(/(\d[\d,.]*%?)/).map((part, index) => index % 2 ? <b key={index}>{part}</b> : part)}</>;
}

/** Final comparison: one row per algorithm with effort, memory, time and solution quality. */
export function Scoreboard({ frames }: { frames: FrameSet }) {
  const shortest = shortestMoves(frames);
  const bfsExpanded = frames.bfs.status === 'solved' ? frames.bfs.expanded : 0;
  const maxExpanded = Math.max(1, ...ALGORITHMS.map((algorithm) => frames[algorithm].expanded));
  return (
    <section className="scoreboard panel" aria-labelledby="scoreboard-title">
      <h2 id="scoreboard-title" className="panel-title">Comparison results</h2>
      <div className="table-scroll" role="region" aria-label="Results table" tabIndex={0}>
        <table className="data-table">
          <caption className="visually-hidden">Results for each search on this board</caption>
          <thead>
            <tr>
              <th scope="col">Algorithm</th>
              <th scope="col">Solution</th>
              <th scope="col">Compared with shortest</th>
              <th scope="col">Expanded</th>
              <th scope="col">Effort vs BFS</th>
              <th scope="col">Peak frontier</th>
              <th scope="col">Time</th>
            </tr>
          </thead>
          <tbody>
            {ALGORITHMS.map((algorithm: Algorithm) => {
              const frame = frames[algorithm];
              const moves = frame.solutionMoves;
              const extra = moves !== null && shortest !== null ? moves - shortest : null;
              return (
                <tr key={algorithm} data-testid={`score-${algorithm}`}>
                  <th scope="row"><span className={`algorithm-key algorithm-key--${algorithm}`} aria-hidden="true" />
                    {algorithmLabel(algorithm, frame.weight)}</th>
                  <td>{moves !== null ? `${moves} ${moves === 1 ? 'move' : 'moves'}` : statusLabels[frame.status]}</td>
                  <td>{extra === null ? '—' : extra === 0
                    ? <span className="quality quality--best"><Icon name="check" size={13} /> Shortest</span>
                    : <span className="quality quality--worse">+{extra} {extra === 1 ? 'move' : 'moves'}</span>}</td>
                  <td className="numeric"><EffortCell value={frame.expanded} max={maxExpanded} algorithm={algorithm} /></td>
                  <td className="numeric">{bfsExpanded > 0 ? `${formatNumber(100 * frame.expanded / bfsExpanded)}%` : '—'}</td>
                  <td className="numeric">{formatNumber(frame.peakFrontier)}</td>
                  <td className="numeric">{formatNumber(frame.runtimeMs, 1)} ms</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="scoreboard-reading">
        {interpret(frames).map((line) => <p key={line}><Cited text={line} /></p>)}
        <p className="help-note">Weighted A* is guaranteed to stay within w times the shortest solution; Greedy has no such guarantee. Times vary by device; expanded positions do not.</p>
      </div>
    </section>
  );
}
