import { useRef, useState, type FormEvent } from 'react';
import { Benchmark } from '../components/benchmark/Benchmark';
import { Icon } from '../components/Icons';
import { Replay } from '../components/Replay';
import { Search } from '../components/search/Search';
import allPresets from '../data/presets.json';
import { usePuzzleEditor } from '../hooks/usePuzzleEditor';
import { useSolverWorker } from '../hooks/useSolverWorker';
import { useTheme } from '../hooks/useTheme';
import { applyMove, describeMove, isSolved, type Board, type Move } from '../lib/model';
import type { Algorithm, Preset } from '../solver/protocol';
import { EditView } from './EditView';
import { PlayView } from './PlayView';

const presets = allPresets as Preset[];
const firstPuzzle = presets[0];
const MAX_SEED = 4_294_967_295;

type Mode = 'play' | 'edit' | 'search' | 'replay' | 'benchmark';
type Turn = { board: Board; text: string };
type ReplayRun = { moves: Move[]; algorithm: Algorithm; weight: number | null };

/** App shell: owns the puzzle state and switches between play, edit, compare, replay and benchmark. */
export function App() {
  const [mode, setMode] = useState<Mode>('play');
  const [board, setBoard] = useState<Board>(firstPuzzle.board);
  const [initial, setInitial] = useState<Board>(firstPuzzle.board);
  const [preset, setPreset] = useState<Preset | null>(firstPuzzle);
  const [history, setHistory] = useState<Turn[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [lastMove, setLastMove] = useState('');
  const [seed, setSeed] = useState('');
  const [randomPending, setRandomPending] = useState(false);
  const [randomError, setRandomError] = useState<string | null>(null);
  const [replay, setReplay] = useState<ReplayRun | null>(null);
  const [snapshot, setSnapshot] = useState<Board>(board);
  const randomRequest = useRef(0);
  const main = useRef<HTMLElement>(null);
  const solver = useSolverWorker();
  const editor = usePuzzleEditor();
  const { theme, choose: chooseTheme } = useTheme();
  const solved = isSolved(board);

  /** Switch screens and move keyboard focus to the new heading. */
  function goTo(next: Mode) {
    if (mode === next) return;
    setMode(next);
    requestAnimationFrame(() => {
      const heading = main.current?.querySelector('h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
      window.scrollTo(0, 0);
    });
  }

  function invalidateRandom() {
    randomRequest.current++;
    setRandomPending(false);
    setRandomError(null);
  }

  function load(next: Board, source: Preset | null) {
    invalidateRandom();
    solver.reset();
    setInitial(next);
    setBoard(next);
    setPreset(source);
    setHistory([]);
    setSelected(null);
    setLastMove('');
  }

  function selectPreset(id: string) {
    const next = presets.find((entry) => entry.id === id);
    if (next) load(next.board, next);
  }

  function move(action: Move) {
    if (solved) return;
    const next = applyMove(board, action);
    if (!next) return;
    setHistory((previous) => [...previous, { board, text: lastMove }]);
    setBoard(next);
    setLastMove(describeMove(board, action));
  }

  function undo() {
    const turn = history.at(-1);
    if (!turn) return;
    setBoard(turn.board);
    setLastMove(turn.text);
    setHistory((previous) => previous.slice(0, -1));
  }

  function reset() {
    invalidateRandom();
    solver.reset();
    setBoard(initial);
    setHistory([]);
    setSelected(null);
    setLastMove('');
  }

  function beginEdit() {
    invalidateRandom();
    solver.reset();
    editor.start(board);
    goTo('edit');
  }

  function saveEdit() {
    if (!editor.draft) return;
    load(editor.draft, null);
    goTo('play');
  }

  function compare() {
    invalidateRandom();
    setSnapshot(board);
    setReplay(null);
    solver.start(board);
    goTo('search');
  }

  function openBenchmark() {
    invalidateRandom();
    solver.reset();
    goTo('benchmark');
  }

  function returnToPlay() {
    solver.reset();
    setReplay(null);
    goTo('play');
  }

  async function randomize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (randomPending || solver.status !== 'ready') return;
    const request = ++randomRequest.current;
    const chosen = seed === '' ? crypto.getRandomValues(new Uint32Array(1))[0] : Number(seed);
    if (!Number.isInteger(chosen) || chosen < 0 || chosen > MAX_SEED) {
      setRandomError('Enter a whole seed from 0 to 4,294,967,295.');
      return;
    }
    setRandomPending(true);
    setRandomError(null);
    try {
      const entry = await solver.random(chosen);
      if (request !== randomRequest.current) return;
      if (entry) load(entry.board, entry);
      else setRandomError('No puzzle was found for that seed. Try another seed.');
    } catch {
      if (request === randomRequest.current) setRandomError('Could not generate a puzzle. Try again.');
    } finally {
      if (request === randomRequest.current) setRandomPending(false);
    }
  }

  function screen() {
    switch (mode) {
      case 'search':
        return <Search solver={solver} onBack={returnToPlay} onReplay={(path, algorithm, weight) => {
          setReplay({ moves: path, algorithm, weight });
          goTo('replay');
        }} />;
      case 'replay':
        if (replay) {
          return <Replay board={snapshot} moves={replay.moves} algorithm={replay.algorithm} weight={replay.weight}
            onBack={() => goTo('search')} />;
        }
        break;
      case 'benchmark':
        return <Benchmark solver={solver} presets={presets} onBack={returnToPlay} />;
      case 'edit':
        if (editor.draft) {
          return <EditView editor={editor} draft={editor.draft} onDone={saveEdit} onCancel={() => goTo('play')}
            onChooseCell={() => main.current?.querySelector<HTMLButtonElement>('[data-cell][tabindex="0"]')?.focus()} />;
        }
        break;
    }
    return <PlayView board={board} preset={preset} presets={presets} moveCount={history.length} lastMove={lastMove}
      solved={solved} selected={selected} solverStatus={solver.status}
      random={{ seed, pending: randomPending, error: randomError, onSeedChange: setSeed, onSubmit: randomize }}
      onSelect={setSelected} onMove={move} onUndo={undo} onReset={reset} onCompare={compare}
      onBenchmark={openBenchmark} onEdit={beginEdit} onSelectPreset={selectPreset} onRetrySolver={solver.retry} />;
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to puzzle</a>
      <header className="site-header">
        <button className="brand" onClick={returnToPlay} aria-label="Rush Hour Lab home">
          <span className="brand-mark"><Icon name="car" size={23} /></span>
          <span className="brand-copy">Rush Hour<span> Lab</span></span>
        </button>
        <div className="header-actions">
          <span className="course-label">CS246/346 <span aria-hidden="true">·</span> Artificial Intelligence</span>
          <div className="theme-switch" role="group" aria-label="Color theme">
            <button type="button" aria-pressed={theme === 'light'} onClick={() => chooseTheme('light')} aria-label="Light theme">
              <Icon name="sun" size={15} /><span>Light</span>
            </button>
            <button type="button" aria-pressed={theme === 'dark'} onClick={() => chooseTheme('dark')} aria-label="Dark theme">
              <Icon name="moon" size={15} /><span>Dark</span>
            </button>
          </div>
        </div>
      </header>

      <main ref={main} className="site-main" id="main-content">{screen()}</main>

      <footer className="site-footer">
        <span>Rush Hour Lab</span>
        <span>American University of Armenia · Artificial Intelligence</span>
      </footer>
    </div>
  );
}
