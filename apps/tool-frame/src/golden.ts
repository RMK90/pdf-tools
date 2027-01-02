import { goldenText, runOperation, type Operation } from '@pdf-tools/golden';
import { boldTextFonts, startEngine, type EngineKind } from '@pdf-tools/pdf-core/browser';
import { startLinesEngine } from '@pdf-tools/pdf-core/browser-lines';

interface GoldenResult {
  /** The snapshot, exactly as it stands in a golden file. */
  readonly text: string;
  readonly picture: { readonly width: number; readonly height: number; readonly base64: string };
}

declare global {
  var runGolden: (
    operation: Operation,
    inputs: readonly { readonly base64: string; readonly password?: string | undefined }[],
  ) => Promise<GoldenResult>;
}

/** Those that run in a worker of their own, as in the tools. All others are done by the small one. */
const kinds: Partial<Record<Operation['type'], EngineKind>> = {
  compare: 'more',
  inspect: 'more',
  redact: 'more',
  'repair-arabic': 'more',
  blocks: 'text',
  'text-layer': 'text',
  word: 'text',
  excel: 'text',
};

/** Runs one case of the golden suite with the engine in its worker, as the tools use it. */
globalThis.runGolden = async (operation, inputs) => {
  const isOfEditor = ['change-lines', 'change-marks', 'copy-pages', 'reader'].includes(
    operation.type,
  );
  const session = isOfEditor ? startLinesEngine() : startEngine(kinds[operation.type]);
  try {
    const files = inputs.map(({ base64, password }) => ({
      bytes: Uint8Array.fromBase64(base64),
      password,
    }));
    const { snapshot, picture } = await runOperation(
      session.engine,
      operation,
      files,
      boldTextFonts,
    );
    const pixels = new Uint8Array(picture.pixels.buffer);
    const { width, height } = picture;
    return { text: goldenText(snapshot), picture: { width, height, base64: pixels.toBase64() } };
  } finally {
    session.end();
  }
};
