import type { Move } from '../../lib/model';
import { algorithmInfo, algorithmLabel, formatNumber, scoreFormula } from '../../solver/algorithms';
import type { Algorithm, Frame } from '../../solver/protocol';
import { Board } from '../Board';
import { Icon } from '../Icons';
import { SearchTree } from '../searchTree/SearchTree';

export type ComparisonView = 'boards' | 'trees';

export const statusLabels: Record<Frame['status'], string> = {
  ready: 'Ready', running: 'In progress', solved: 'Solved', unsolvable: 'No solution', limited: 'Search limit reached',
};

/** One algorithm's column in the comparison: its current position or tree, metrics and solution. */
export function Lane({ algorithm, frame, onReplay, replayEnabled, visibleOnPhone, view, expanded, hidden, onToggle }: {
  algorithm: Algorithm;
  frame: Frame;
  onReplay(moves: Move[], algorithm: Algorithm, weight: number | null): void;
  replayEnabled: boolean;
  visibleOnPhone: boolean;
  view: ComparisonView;
  expanded: boolean;
  hidden: boolean;
  onToggle(): void;
}) {
  const { name, rule } = algorithmInfo[algorithm];
  const short = algorithmLabel(algorithm, frame.weight);
  const title = algorithm === 'wastar' && frame.weight !== null ? `${name} (w = ${frame.weight})` : name;
  const informed = algorithm !== 'bfs';
  const { moves } = frame;
  const metrics = [
    ['Expanded', formatNumber(frame.expanded)],
    ['Frontier', formatNumber(frame.frontier)],
    ['Peak frontier', formatNumber(frame.peakFrontier)],
    ['Search time', `${formatNumber(frame.runtimeMs, 1)} ms`],
  ];

  return (
    <article className={`panel search-lane search-lane--${algorithm}${visibleOnPhone ? ' search-lane--mobile-active' : ''}${expanded ? ' search-lane--expanded' : ''}`}
      id={`search-lane-${algorithm}`} aria-label={title} hidden={hidden}>
      <div className="search-lane-head">
        <div>
          <h2 className="panel-title">
            <button type="button" className="search-lane-title" onClick={onToggle}
              aria-expanded={expanded} aria-controls={`search-lane-${algorithm}`}>
              <span className="search-lane-key" aria-hidden="true" />
              {title}
              <span className="search-lane-action">
                <Icon name={expanded ? 'collapse' : 'expand'} size={14} />
                {expanded ? 'Show all algorithms' : 'Expand'}
              </span>
            </button>
          </h2>
          <p className="panel-copy">{rule}</p>
        </div>
        <span className={`search-lane-state search-lane-state--${frame.status}`} data-testid={`${algorithm}-status`}>{statusLabels[frame.status]}</span>
      </div>
      {view === 'boards' ? (
        <div className="search-board-wrap">
          <Board board={frame.board} label={`${short} current search state`} mode="read" blockers={frame.blockers} animate={false} />
        </div>
      ) : <SearchTree algorithm={algorithm} weight={frame.weight} board={frame.board} trace={frame.tree} />}
      <dl className="search-metrics">
        {metrics.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd data-testid={label === 'Expanded' ? `${algorithm}-expanded` : undefined}>{value}</dd></div>
        ))}
      </dl>
      <div className="search-costs" aria-label={`${short} current state costs`}>
        <span><b>g</b> {frame.g ?? '—'} <span>moves so far</span></span>
        {informed && <>
          <span><b>h</b> {frame.h ?? '—'} <span>estimated moves left</span></span>
          <span><b>{algorithm === 'greedy' ? 'priority' : 'f'}</b> {frame.f ?? '—'}{' '}
            <span>= {scoreFormula(algorithm, frame.weight)}</span></span>
        </>}
      </div>
      {informed && <p className="search-blockers">{frame.blockers.length > 0
        ? <>Exit blockers: <strong>{frame.blockers.join(', ')}</strong></>
        : 'No exit blockers'}</p>}
      <div className="search-lane-foot">
        {moves ? <>
          <p><strong>{moves.length}</strong> {moves.length === 1 ? 'move' : 'moves'} to the exit</p>
          <button className="button button--secondary" type="button" disabled={!replayEnabled}
            onClick={() => onReplay(moves, algorithm, frame.weight)}>
            <Icon name="play" size={16} /> Replay {short} solution
          </button>
        </> : <p>{frame.status === 'unsolvable' ? 'All reachable positions were checked.' : frame.status === 'limited'
          ? 'The search stopped before checking every reachable position.' : view === 'trees'
            ? 'Each branch shows the move from its parent position.' : 'The board shows the position being expanded.'}</p>}
      </div>
    </article>
  );
}
