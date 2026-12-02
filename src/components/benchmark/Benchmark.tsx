import { useEffect, useMemo, useRef, useState } from 'react';
import type { Solver } from '../../hooks/useSolverWorker';
import { filterRows, summarize, TIERS, toCsv, toRows, type BenchmarkRow } from '../../lib/benchmarkStats';
import { ALGORITHMS, algorithmLabel, formatNumber, heuristicInfo } from '../../solver/algorithms';
import type { Algorithm, Difficulty, Preset, SearchOptions as Options } from '../../solver/protocol';
import { Icon } from '../Icons';
import { SearchOptions } from '../search/SearchOptions';
import { EffortCell } from '../search/Scoreboard';
import { BarChart } from './BarChart';
import '../../styles/search.css';
import '../../styles/benchmark.css';

type RunState = { phase: 'idle' | 'running' | 'done' | 'canceled' | 'error'; done: number; error?: string };
type TierFilter = Difficulty | 'All';

/** Runs every algorithm on every preset with the same settings and summarizes the results. */
export function Benchmark({ solver, presets, onBack }: { solver: Solver; presets: Preset[]; onBack(): void }) {
  const [options, setOptions] = useState<Options>(solver.options);
  const [rows, setRows] = useState<BenchmarkRow[]>([]);
  const [run, setRun] = useState<RunState>({ phase: 'idle', done: 0 });
  const [tier, setTier] = useState<TierFilter>('All');
  const [ranWith, setRanWith] = useState<Options>(options);
  const token = useRef(0);
  const running = run.phase === 'running';

  useEffect(() => () => { token.current++; }, []);

  async function start() {
    const current = ++token.current;
    setRows([]);
    setRanWith(options);
    setRun({ phase: 'running', done: 0 });
    const collected: BenchmarkRow[] = [];
    try {
      for (const [index, preset] of presets.entries()) {
        const metrics = await solver.solve(preset.board, options);
        if (current !== token.current) return;
        if (!metrics) throw new Error('The solver restarted before the benchmark finished.');
        collected.push(...toRows(preset, metrics));
        setRows([...collected]);
        setRun({ phase: 'running', done: index + 1 });
      }
      setRun({ phase: 'done', done: presets.length });
    } catch (error) {
      if (current === token.current) {
        setRun({ phase: 'error', done: collected.length / ALGORITHMS.length,
          error: error instanceof Error ? error.message : String(error) });
      }
    }
  }

  function cancel() {
    token.current++;
    setRun((previous) => ({ ...previous, phase: 'canceled' }));
  }

  const csvUrl = useMemo(() => run.phase === 'done'
    ? URL.createObjectURL(new Blob([toCsv(rows, ranWith.heuristic, ranWith.weight)], { type: 'text/csv' }))
    : null, [rows, run.phase, ranWith]);
  useEffect(() => () => { if (csvUrl) URL.revokeObjectURL(csvUrl); }, [csvUrl]);

  const series = ALGORITHMS.map((id) => ({ id, label: algorithmLabel(id, ranWith.weight) }));
  const maxMeanExpanded = Math.max(1, ...ALGORITHMS.map((id) => summarize(filterRows(rows, id, tier))?.expanded.mean ?? 0));
  const tierSummary = (group: string, algorithm: string) =>
    summarize(filterRows(rows, algorithm as Algorithm, group as Difficulty));
  const tierMean = (field: 'expanded' | 'runtimeMs') => (group: string, algorithm: string) => {
    const summary = tierSummary(group, algorithm);
    return summary ? (field === 'expanded' ? summary.expanded.mean : summary.runtimeMs.mean) : null;
  };
  const tierExtra = (group: string, algorithm: string) => tierSummary(group, algorithm)?.meanExtraMoves ?? null;

  return (
    <section className="search-screen benchmark-screen" aria-labelledby="benchmark-title">
      <button className="button button--quiet search-back" type="button" onClick={onBack}>
        <Icon name="back" size={17} /> Back to puzzle
      </button>
      <header className="search-heading">
        <h1 id="benchmark-title">Benchmark all puzzles</h1>
        <p>Run every algorithm on all {presets.length} library puzzles, eight per difficulty tier, and compare effort, memory, time and solution length.</p>
      </header>

      <div className="search-control-bar">
        <div className="search-action-group">
          <button className="button button--primary" type="button" onClick={start}
            disabled={running || solver.status !== 'ready'}>
            <Icon name="compare" size={18} /> {rows.length && !running ? 'Run again' : 'Run benchmark'}
          </button>
          {running && <button className="button button--quiet" type="button" onClick={cancel}>
            <Icon name="stop" size={16} /> Cancel
          </button>}
          {csvUrl && <a className="button button--secondary" href={csvUrl} download="rush-hour-benchmark.csv">
            <Icon name="download" size={17} /> Download CSV
          </a>}
        </div>
        <SearchOptions options={options} onChange={(patch) => setOptions((previous) => ({ ...previous, ...patch }))}
          disabled={running} />
      </div>

      <p className="search-summary" role="status">
        {solver.status === 'loading' ? 'Loading the Python solver…'
          : solver.status === 'error' ? `The solver could not run. ${solver.error ?? ''}`
            : running ? `Solving puzzle ${run.done + 1} of ${presets.length}…`
              : run.phase === 'done' ? `Finished ${presets.length} puzzles × ${ALGORITHMS.length} algorithms with ${heuristicInfo[ranWith.heuristic].name.toLowerCase()} and w = ${ranWith.weight}.`
                : run.phase === 'canceled' ? `Canceled after ${run.done} ${run.done === 1 ? 'puzzle' : 'puzzles'}.`
                  : run.phase === 'error' ? `The benchmark stopped: ${run.error}`
                    : 'Choose a heuristic and weight, then run the benchmark.'}
      </p>
      {running && <progress className="benchmark-progress" max={presets.length} value={run.done}
        aria-label="Benchmark progress" />}
      {solver.status === 'error' && <button type="button" className="button button--secondary" onClick={solver.retry}>Retry solver</button>}

      {rows.length > 0 && <>
        <div className="search-view-picker benchmark-tiers" role="group" aria-label="Difficulty tier">
          {(['All', ...TIERS] as TierFilter[]).map((option) => (
            <button key={option} type="button" className="button button--quiet" aria-pressed={tier === option}
              onClick={() => setTier(option)}>{option}</button>
          ))}
        </div>
        <div className="table-scroll panel" role="region" aria-label="Benchmark results table" tabIndex={0}>
          <table className="data-table">
            <caption>{tier === 'All' ? 'All tiers' : `${tier} tier`}: mean, minimum and maximum across puzzles</caption>
            <thead>
              <tr>
                <th scope="col">Algorithm</th>
                <th scope="col">Solved</th>
                <th scope="col">Shortest found</th>
                <th scope="col">Extra moves (mean / max)</th>
                <th scope="col">Expanded (mean)</th>
                <th scope="col">Expanded (min – max)</th>
                <th scope="col">Peak frontier (mean)</th>
                <th scope="col">Time (mean / total)</th>
              </tr>
            </thead>
            <tbody>
              {ALGORITHMS.map((algorithm) => {
                const summary = summarize(filterRows(rows, algorithm, tier));
                if (!summary) return null;
                return (
                  <tr key={algorithm} data-testid={`benchmark-${algorithm}`}>
                    <th scope="row"><span className={`algorithm-key algorithm-key--${algorithm}`} aria-hidden="true" />
                      {algorithmLabel(algorithm, ranWith.weight)}</th>
                    <td className="numeric">{summary.solved}/{summary.runs}</td>
                    <td className="numeric">{formatNumber(100 * summary.optimal / summary.runs)}%</td>
                    <td className="numeric">{formatNumber(summary.meanExtraMoves, 2)} / {summary.maxExtraMoves}</td>
                    <td className="numeric"><EffortCell value={summary.expanded.mean} max={maxMeanExpanded} algorithm={algorithm} /></td>
                    <td className="numeric">{formatNumber(summary.expanded.min)} – {formatNumber(summary.expanded.max)}</td>
                    <td className="numeric">{formatNumber(summary.meanPeakFrontier)}</td>
                    <td className="numeric">{formatNumber(summary.runtimeMs.mean, 1)} / {formatNumber(summary.runtimeMs.total)} ms</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="benchmark-charts">
          <BarChart figure="3" title="Search effort by difficulty" description="Mean expanded positions per puzzle, on a log scale."
            groups={TIERS} series={series} value={tierMean('expanded')} logScale />
          <BarChart figure="4" title="Solution quality by difficulty" description="Mean extra moves over the shortest solution. Zero is optimal."
            groups={TIERS} series={series} value={tierExtra} digits={2} />
          <BarChart figure="5" title="Search time by difficulty" description="Mean solver time per puzzle in milliseconds on this device."
            groups={TIERS} series={series} value={tierMean('runtimeMs')} unit=" ms" digits={1} />
        </div>
        <details className="search-guide" open>
          <summary>How this benchmark is fair</summary>
          <p>Every algorithm solves the same {presets.length} puzzles with the same move model (one slide of any distance is one move), the same limits (100,000 positions or 8 seconds of solver time), and the same heuristic for the informed searches. Times count solver work only and come from one run in this browser. For steadier timings, run <code>npm run benchmark</code>, which reports the median of three runs after a warm-up.</p>
          <p>Shortest solution lengths come from BFS and are stored with each puzzle, so “Shortest found” and “Extra moves” compare every algorithm against the true optimum.</p>
        </details>
      </>}
    </section>
  );
}
