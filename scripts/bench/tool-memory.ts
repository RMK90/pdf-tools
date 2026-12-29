import { createMupdfEngine, openFile } from '@pdf-tools/pdf-core/node';
import { toolCases } from './tool-cases.ts';

/** Does the work of one tool with 200 MB and prints the memory of the engine, in MB. For tools.ts. */
const [id = '', folder = ''] = process.argv.slice(2);
const { files, engine: work } = toolCases[id] ?? {};
if (files === undefined || work === undefined) throw new Error(`Nothing to measure for "${id}"`);
const engine = createMupdfEngine();
await work(
  engine,
  (await files(folder, '200 MB')).map((file) => openFile(file).source),
);
console.log(Math.round(engine.memoryBytes() / 1_000_000));
