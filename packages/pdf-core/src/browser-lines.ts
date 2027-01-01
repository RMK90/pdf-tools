// Declarations of the files the build resolves, for every program that reads this file.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- they declare modules, so there is nothing to import
/// <reference path="./assets.d.ts" />
import workerUrl from './worker-lines.ts?worker&url';
import { startEngine } from './browser.ts';

/**
 * The engine for the tool "Edit PDF". Its address stands apart from the others, so that a build without the tool
 * does not hold the file.
 */
export const startLinesEngine = () => startEngine({ worker: workerUrl });
