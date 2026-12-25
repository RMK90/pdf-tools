import { goldenText, runOperation, type Operation } from '@pdf-tools/golden';
import { boldTextFonts, startEngine } from '@pdf-tools/pdf-core/browser';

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

/** Runs one case of the golden suite with the engine in its worker, as the tools use it. */
globalThis.runGolden = async (operation, inputs) => {
  const session = startEngine({ withMore: true });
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
