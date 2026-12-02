import type { Move } from '../../lib/model';
import { laneCaption } from '../../lib/captions';
import { algorithmInfo, algorithmLabel, formatNumber } from '../../solver/algorithms';
import type { Algorithm, Frame } from '../../solver/protocol';
import { Board } from '../Board';
import { Icon } from '../Icons';
import { SearchTree } from '../searchTree/SearchTree';

export type ComparisonView = 'boards' | 'trees';

export const statusLabels: Record<Frame['status'], string> = {
  ready: 'Ready', running: 'In progress', solved: 'Solved', unsolvable: 'No solution', limited: 'Search limit reached',
};

/** One algorithm's column in the comparison: its current position or tree, metrics and solution. */
export function Lane({ algorithm, figure, frame, onReplay, replayEnabled, visibleOnPhone, view, expanded, hidden, onToggle }: {
  algorithm: Algorithm;
  /** Figure number shown in the caption, e.g. "2a". */
  figure: string;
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
          <Board board={frame.board} label={`${short} current position`} mode="read" blockers={frame.blockers} animate={false} />
        </div>
      ) : <SearchTree algorithm={algorithm} weight={frame.weight} board={frame.board} trace={frame.tree} />}
      <dl className="search-metrics">
        {metrics.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd data-testid={label === 'Expanded' ? `${algorithm}-expanded` : undefined}>{value}</dd></div>
        ))}
      </dl>
      <p className="figure-caption search-lane-caption" aria-live="off">
        <span className="figure-number">Fig. {figure}</span>{laneCaption(frame)}
        {informed && frame.blockers.length > 0 && frame.status !== 'solved'
          && <> Dashed outlines mark the exit blockers: <b>{frame.blockers.join(', ')}</b>.</>}
      </p>
      {moves && <div className="search-lane-foot">
        <button className="button button--secondary" type="button" disabled={!replayEnabled}
          onClick={() => onReplay(moves, algorithm, frame.weight)}>
          <Icon name="play" size={16} /> Replay {short} solution
        </button>
      </div>}
    </article>
  );
}
