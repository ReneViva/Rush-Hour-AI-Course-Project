import { useState } from 'react';
import type { Move } from '../../lib/model';
import { ALGORITHMS, algorithmInfo, heuristicInfo } from '../../solver/algorithms';
import type { Algorithm } from '../../solver/protocol';
import type { Solver } from '../../hooks/useSolverWorker';
import { Icon } from '../Icons';
import { Lane, type ComparisonView } from './Lane';
import { Scoreboard } from './Scoreboard';
import { SearchOptions } from './SearchOptions';
import '../../styles/search.css';

type SearchProps = {
  solver: Solver;
  onBack(): void;
  onReplay(moves: Move[], algorithm: Algorithm, weight: number | null): void;
};

/** The comparison screen: all four searches step through the same board in lockstep. */
export function Search({ solver, onBack, onReplay }: SearchProps) {
  const [visibleOnPhone, setVisibleOnPhone] = useState<Algorithm>('bfs');
  const [expandedLane, setExpandedLane] = useState<Algorithm | null>(null);
  const [view, setView] = useState<ComparisonView>('boards');
  const { searchState, frames, status, options } = solver;
  const paused = searchState === 'paused';
  const playing = searchState === 'playing';
  const finishing = searchState === 'finishing';
  const active = paused || playing || finishing || searchState === 'starting';
  const replayEnabled = status === 'ready' && (paused || searchState === 'complete');
  const visibleLane = expandedLane ?? visibleOnPhone;
  const summary = searchState === 'complete' ? 'Comparison complete'
    : finishing ? 'Finishing every search…'
      : playing ? 'Playing search steps'
        : paused ? 'Search paused'
          : searchState === 'starting' ? 'Preparing search…' : 'Search canceled';

  return (
    <section className="search-screen" aria-labelledby="search-title">
      <button className="button button--quiet search-back" type="button" onClick={onBack}>
        <Icon name="back" size={17} /> Back to puzzle
      </button>
      <header className="search-heading">
        <h1 id="search-title">Compare the searches</h1>
        <p>Four algorithms start from the same board. Each step expands one position in every search that is still running.</p>
      </header>
      <div className="search-control-bar">
        <div className="search-action-group" aria-label="Search playback controls">
          <button className="button button--primary" type="button" disabled={!paused && !playing}
            onClick={playing ? solver.pause : solver.play}>
            <Icon name={playing ? 'pause' : 'play'} size={17} /> {playing ? 'Pause' : 'Play'}
          </button>
          <button className="button button--secondary" type="button" disabled={!paused || solver.busy} onClick={solver.next}>
            <Icon name="next" size={17} /> Next step
          </button>
          <button className="button button--secondary" type="button" disabled={!paused && !playing} onClick={solver.finish}>
            <Icon name="finish" size={17} /> Finish search
          </button>
          {active && <button className="button button--quiet" type="button" onClick={solver.cancel}>
            <Icon name="stop" size={16} /> Cancel
          </button>}
          {!active && status === 'ready' && solver.canRestart && <button className="button button--quiet" type="button" onClick={solver.restart}>
            <Icon name="reset" size={17} /> Restart search
          </button>}
        </div>
        <label className="search-speed">Step speed
          <select value={solver.speed} onChange={(event) => solver.setSpeed(Number(event.target.value))}>
            <option value={950}>Slow</option><option value={550}>Normal</option><option value={200}>Fast</option>
          </select>
        </label>
      </div>
      <div className="search-settings-bar">
        <SearchOptions options={options} onChange={solver.setOptions} disabled={status !== 'ready'} />
        <p className="help-note">{heuristicInfo[options.heuristic].description} Changing a setting restarts the comparison.</p>
      </div>
      {status === 'error' ? (
        <div className="search-notice search-notice--error" role="alert">
          <p><strong>The solver could not run.</strong> {solver.error}</p>
          <button type="button" className="button button--secondary" onClick={solver.retry}>Retry solver</button>
        </div>
      ) : <div className="search-view-bar">
        <p className="search-summary" role="status">{status === 'loading' ? 'Loading the Python solver…' : summary}</p>
        {frames && <div className="search-view-picker" role="group" aria-label="Comparison view">
          <button className="button button--quiet" type="button" aria-pressed={view === 'boards'} onClick={() => setView('boards')}>Boards</button>
          <button className="button button--quiet" type="button" aria-pressed={view === 'trees'} onClick={() => setView('trees')}>Search trees</button>
        </div>}
      </div>}
      {frames && <>
        {searchState === 'complete' && <Scoreboard frames={frames} />}
        <div className="search-lane-picker" role="group" aria-label="Visible search">
          {ALGORITHMS.map((algorithm) => <button className="button button--secondary" key={algorithm}
            type="button" aria-pressed={visibleLane === algorithm} aria-controls={`search-lane-${algorithm}`}
            onClick={() => {
              setVisibleOnPhone(algorithm);
              if (expandedLane) setExpandedLane(algorithm);
            }}>{algorithmInfo[algorithm].short}</button>)}
        </div>
        <div className={`search-lanes${expandedLane ? ' search-lanes--expanded' : ''}`}>
          {ALGORITHMS.map((algorithm, index) => (
            <Lane key={algorithm} algorithm={algorithm} figure={`2${'abcd'[index]}`} frame={frames[algorithm]} onReplay={onReplay}
              replayEnabled={replayEnabled} visibleOnPhone={visibleLane === algorithm} view={view}
              expanded={expandedLane === algorithm} hidden={expandedLane !== null && expandedLane !== algorithm}
              onToggle={() => {
                setVisibleOnPhone(algorithm);
                setExpandedLane((previous) => previous === algorithm ? null : algorithm);
              }} />
          ))}
        </div>
        <details className="search-guide">
          <summary>How to read the comparison</summary>
          <p><strong>Expanded</strong> counts positions whose legal moves were generated: the main measure of search effort. The <strong>frontier</strong> holds discovered positions still waiting to be explored; its <strong>peak</strong> measures memory. <strong>Search time</strong> counts solver work only and varies by device.</p>
          <p><strong>g</strong> is the number of moves from the start and <strong>h</strong> estimates the moves left. BFS ignores h. A* ranks positions by g + h, Weighted A* by g + w·h, and Greedy by h alone. A larger w trusts the estimate more: the search usually expands fewer positions, but its solution can be longer.</p>
          <p>BFS finds a shortest solution because every move costs 1; A* does too because h never overestimates. Weighted A* is guaranteed to stay within w times the shortest; Greedy has no guarantee. These guarantees hold when a search finishes within its limits (8 seconds of solver time or 100,000 discovered positions). Every slide counts as one move, whatever its distance.</p>
        </details>
      </>}
    </section>
  );
}
