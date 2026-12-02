// Copy runtime assets into public/ so Vite serves them in dev and bundles them in the build:
// the Pyodide runtime, third-party licenses, and the Python solver package plus a file manifest.
import { copyFile, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const solverSource = join('python', 'rushhour');
const solverTarget = join('public', 'python');

const pairs = [
  ...['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'pyodide-lock.json', 'python_stdlib.zip'].map(
    (file) => [join('node_modules', 'pyodide', file), join('public', 'pyodide', file)],
  ),
  [join('node_modules', 'react', 'LICENSE'), join('public', 'licenses', 'React.txt')],
  [join('node_modules', 'react-dom', 'LICENSE'), join('public', 'licenses', 'ReactDOM.txt')],
  ...[['public-sans', 'PublicSans'], ['source-serif-4', 'SourceSerif4'], ['jetbrains-mono', 'JetBrainsMono']].map(
    ([font, name]) => [join('node_modules', '@fontsource-variable', font, 'LICENSE'), join('public', 'licenses', `${name}.txt`)],
  ),
];

await rm(join(project, solverTarget), { recursive: true, force: true });
const modules = (await readdir(join(project, solverSource))).filter((file) => file.endsWith('.py')).sort();
pairs.push(...modules.map((file) => [join(solverSource, file), join(solverTarget, 'rushhour', file)]));

await Promise.all(pairs.map(async ([source, destination]) => {
  const target = join(project, destination);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(join(project, source), target);
}));
await writeFile(join(project, solverTarget, 'manifest.json'), `${JSON.stringify({ package: 'rushhour', modules }, null, 2)}\n`);
