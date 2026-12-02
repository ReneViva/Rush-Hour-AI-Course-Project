import type { FrameSet, MetricsSet, Preset, WorkerReply, WorkerRequest } from './protocol';

type PyCallable = ((...args: (number | string)[]) => unknown) & { destroy(): void };
type PythonRuntime = {
  runPythonAsync(source: string): Promise<unknown>;
  globals: { get(name: string): PyCallable };
  FS: { mkdirTree(path: string): void; writeFile(path: string, data: string): void };
};
type SolverManifest = { package: string; modules: string[] };

const SOLVER_ROOT = '/solver';

async function fetchText(url: URL) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Could not load the Python solver (${response.status}).`);
  return response.text();
}

/** Download the solver package listed in manifest.json, as file name and source pairs. */
async function loadSolverSources(baseUrl: string) {
  const root = new URL('python/', baseUrl);
  const manifest = JSON.parse(await fetchText(new URL('manifest.json', root))) as SolverManifest;
  const files = await Promise.all(manifest.modules.map(async (module) =>
    [module, await fetchText(new URL(`${manifest.package}/${module}`, root))] as const));
  return { name: manifest.package, files };
}

const scope = self as unknown as {
  postMessage(message: WorkerReply): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
};
let runtime: PythonRuntime | null = null;

async function initialize(baseUrl: string) {
  const indexURL = new URL('pyodide/', baseUrl).href;
  const moduleUrl = new URL('pyodide.mjs', indexURL).href;
  const [module, solver] = await Promise.all([
    import(/* @vite-ignore */ moduleUrl) as Promise<{
      loadPyodide(options: { indexURL: string }): Promise<PythonRuntime>;
    }>,
    loadSolverSources(baseUrl),
  ]);

  const python = await module.loadPyodide({ indexURL });
  const packageDir = `${SOLVER_ROOT}/${solver.name}`;
  python.FS.mkdirTree(packageDir);
  for (const [file, source] of solver.files) python.FS.writeFile(`${packageDir}/${file}`, source);
  await python.runPythonAsync(`
import sys
sys.path.insert(0, ${JSON.stringify(SOLVER_ROOT)})
from ${solver.name}.bridge import advance, random_board, reset, solve_board, start
`);
  runtime = python;
}

function callPython(name: string, ...args: (number | string)[]) {
  if (!runtime) throw new Error('The solver is still loading.');
  const fn = runtime.globals.get(name);
  try {
    return fn(...args);
  } finally {
    fn.destroy();
  }
}

scope.onmessage = async ({ data }) => {
  try {
    switch (data.type) {
      case 'init':
        await initialize(data.baseUrl);
        scope.postMessage({ type: 'ready' });
        break;
      case 'start':
      case 'advance': {
        const result = data.type === 'start'
          ? callPython('start', JSON.stringify(data.board), JSON.stringify(data.options))
          : callPython('advance', data.rounds);
        scope.postMessage({ type: 'frames', id: data.id, frames: JSON.parse(String(result)) as FrameSet });
        break;
      }
      case 'solve': {
        const result = callPython('solve_board', JSON.stringify(data.board), JSON.stringify(data.options));
        scope.postMessage({ type: 'metrics', id: data.id, metrics: JSON.parse(String(result)) as MetricsSet });
        break;
      }
      case 'reset':
        callPython('reset');
        break;
      case 'random': {
        const result = callPython('random_board', data.seed);
        scope.postMessage({ type: 'preset', id: data.id, preset: JSON.parse(String(result)) as Preset | null });
        break;
      }
    }
  } catch (error) {
    scope.postMessage({
      type: 'error',
      id: 'id' in data ? data.id : undefined,
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
