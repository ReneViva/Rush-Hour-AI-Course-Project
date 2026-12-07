import { useMemo, type FormEvent } from 'react';
import { Board as PuzzleBoard } from '../components/Board';
import { Icon } from '../components/Icons';
import { analysePosition, DISTANCE_LIMIT } from '../lib/analysis';
import { boardCaption } from '../lib/captions';
import { blockersOf, legalMoves, type Board, type Move } from '../lib/model';
import { ALGORITHMS, algorithmInfo } from '../solver/algorithms';
import type { Difficulty, Preset } from '../solver/protocol';

const levels: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

function pluralMoves(count: number) {
  return `${count} ${count === 1 ? 'move' : 'moves'}`;
}

export type RandomForm = {
  seed: string;
  pending: boolean;
  error: string | null;
  onSeedChange(seed: string): void;
  onSubmit(event: FormEvent<HTMLFormElement>): void;
};

type PlayViewProps = {
  board: Board;
  preset: Preset | null;
  presets: Preset[];
  moveCount: number;
  lastMove: string;
  solved: boolean;
  selected: string | null;
  solverStatus: 'loading' | 'ready' | 'error';
  random: RandomForm;
  onSelect(id: string): void;
  onMove(move: Move): void;
  onUndo(): void;
  onReset(): void;
  onCompare(): void;
  onBenchmark(): void;
  onEdit(): void;
  onSelectPreset(id: string): void;
  onRetrySolver(): void;
};

/** The puzzle workbench: play the board, pick or generate puzzles, and launch the comparisons. */
export function PlayView(props: PlayViewProps) {
  const { board, preset, presets, moveCount, lastMove, solved, selected, solverStatus, random } = props;
  const piece = board.vehicles.find(({ id }) => id === selected);
  const moves = selected && !solved ? legalMoves(board, selected) : [];
  const boardName = preset?.name ?? 'Custom board';
  const movesText = pluralMoves(moveCount);
  const analysis = useMemo(() => analysePosition(board), [board]);
  const trueDistance = analysis?.trueDistance;

  return (
    <>
      <div className="intro-row">
        <div className="intro-copy">
          <h1>Rush Hour</h1>
          <p>Slide the red car to the exit.</p>
        </div>
        <div className="intro-note">Play the puzzle. See how four search algorithms solve it.</div>
      </div>

      <div className="workbench">
        <section className="board-column" aria-label="Play the puzzle">
          <div className="board-meta">
            <span>{boardName}</span>
            <span className="chip">{board.rows} × {board.cols}</span>
          </div>
          <figure className="figure-plate">
            <PuzzleBoard board={board} label="Playable puzzle board" mode="play" selected={selected} onSelect={props.onSelect}
              onMove={solved ? undefined : props.onMove} blockers={blockersOf(board)} animate showSlides />
            <figcaption className="figure-caption"><span className="figure-number">Fig. 1</span>{boardCaption(board)}</figcaption>
          </figure>
          <div className="board-footer">
            <div className="control-row">
              <span className="move-counter"><strong>{moveCount}</strong> {moveCount === 1 ? 'move' : 'moves'}</span>
              <button type="button" className="button button--quiet" onClick={props.onUndo} disabled={moveCount === 0}>
                <Icon name="undo" size={16} /> Undo
              </button>
              <button type="button" className="button button--quiet" onClick={props.onReset} disabled={moveCount === 0}>
                <Icon name="reset" size={16} /> Reset
              </button>
            </div>
            <p className={solved ? 'status status--success' : 'help-note'} role="status">
              {solved ? `You made it out in ${movesText}.` : (lastMove || 'Drag a car along its lane, or select it and use the arrow keys.')}
            </p>
          </div>
        </section>

        <aside className="side-column panel" aria-label="Puzzle controls">
          <div className="panel-header">
            <h2 className="panel-title">Your puzzle</h2>
            <p className="panel-copy">Pick a board or build one of your own.</p>
          </div>
          <div className="stack">
            <div className="action-stack">
              <button type="button" className="button button--primary" onClick={props.onCompare}>
                <Icon name="compare" size={19} /> Compare search algorithms
              </button>
              <button type="button" className="button button--secondary" onClick={props.onBenchmark}>
                <Icon name="clock" size={18} /> Benchmark all puzzles
              </button>
              <button type="button" className="button button--secondary" onClick={props.onEdit}>
                <Icon name="edit" size={18} /> Edit board
              </button>
            </div>
            <p className="legend-keys" aria-label="Algorithms compared">
              {ALGORITHMS.map((id) => <span key={id}><span className={`algorithm-key algorithm-key--${id}`} aria-hidden="true" />{algorithmInfo[id].short}</span>)}
            </p>
            <div className="preset-picker">
              <label htmlFor="preset">Puzzle library</label>
              <select id="preset" value={preset && presets.some(({ id }) => id === preset.id) ? preset.id : ''}
                onChange={(event) => props.onSelectPreset(event.target.value)}>
                <option value="" disabled>{boardName}</option>
                {levels.map((level) => <optgroup label={level} key={level}>
                  {presets.filter(({ difficulty }) => difficulty === level).map((entry) =>
                    <option value={entry.id} key={entry.id}>{entry.name} · {pluralMoves(entry.optimalMoves)}</option>)}
                </optgroup>)}
              </select>
            </div>
            {preset && <div className="preset-caption">
              <span className="chip">{preset.difficulty}</span>
              <span>{pluralMoves(preset.optimalMoves)} minimum{preset.seed !== undefined ? ` · Seed ${preset.seed}` : ''}</span>
            </div>}
            <form className="random-form" onSubmit={random.onSubmit}>
              <button type="submit" className="button button--quiet" disabled={random.pending || solverStatus !== 'ready'}>
                <Icon name="shuffle" size={16} /> {random.pending ? 'Finding a puzzle…' : 'Random 6×6'}
              </button>
              <label className="seed-field">
                <span>Seed <span>(optional)</span></span>
                <input type="number" inputMode="numeric" min="0" max="4294967295" step="1" placeholder="Any" value={random.seed}
                  onChange={(event) => random.onSeedChange(event.target.value)} />
              </label>
            </form>
            {random.error && <p className="status status--error" role="status">{random.error}</p>}
            {solverStatus === 'error' && <button type="button" className="button button--quiet" onClick={props.onRetrySolver}>Retry solver</button>}
            {analysis && (
              <section className="position-stats" aria-label="This position">
                <h3>This position</h3>
                <dl>
                  <div><dt>Moves made</dt><dd>{moveCount}</dd></div>
                  <div><dt>Legal moves</dt><dd>{analysis.legalMoves}</dd></div>
                  <div className="position-stats--estimate"><dt>h, blocking cars</dt><dd>{analysis.blockingCars}</dd></div>
                  <div className="position-stats--estimate"><dt>h, blocking chain</dt><dd>{analysis.blockingChain}</dd></div>
                  <div><dt>True distance h*</dt>
                    <dd title={trueDistance === null ? `Not computed: more than ${DISTANCE_LIMIT.toLocaleString('en-US')} positions` : undefined}>
                      {trueDistance === null ? '—' : trueDistance === Infinity ? 'None' : trueDistance}</dd></div>
                  <div><dt>Goal reached</dt><dd>{analysis.atGoal ? 'Yes' : 'No'}</dd></div>
                </dl>
              </section>
            )}
            {piece && !solved && (
              <div className="selection-tools">
                <h3>{piece.id === 'X' ? 'Target car X selected' : `Vehicle ${piece.id} selected`}</h3>
                {moves.length === 0 ? <p className="help-note">This vehicle has no free cells in its lane.</p> : (
                  <div className="control-row">
                    {moves.map(({ delta }) => {
                      const direction = piece.axis === 'V' ? (delta < 0 ? 'Up' : 'Down') : (delta < 0 ? 'Left' : 'Right');
                      return <button type="button" className="button button--quiet" key={delta}
                        onClick={() => props.onMove({ id: piece.id, delta })}>{direction} {Math.abs(delta)}</button>;
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
