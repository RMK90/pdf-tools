import { isolate } from '@pdf-tools/i18n';
import { placePicture, type PictureLayout } from '@pdf-tools/pdf-core';
import type { ToolRunner } from '@pdf-tools/tools';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { formatBytes, formatPixels } from './format.ts';
import { Icon } from './icon.tsx';
import type { FileEntry, OptionValues, PixelSize, Thumbnail, ToolModel } from './model.ts';
import { Stage } from './page-stage.tsx';
import { Picture } from './picture.tsx';
import { resizePlan } from './resize-plan.ts';
import { useLanguage } from './text.tsx';
import { useViewer, type Look } from './viewer.tsx';

interface Props {
  readonly run: ToolRunner;
  readonly model: ToolModel;
  readonly files: readonly FileEntry[];
  readonly options: OptionValues;
}

/** A page of one of the files, or a picture. */
interface Leaf {
  readonly key: string;
  readonly index: number;
  readonly page: number;
  readonly file: File;
  readonly pixels: PixelSize | undefined;
}

const leavesOf = (files: readonly FileEntry[]): Leaf[] =>
  files.flatMap(({ key, file, state }, index): Leaf[] =>
    state.type !== 'ready'
      ? []
      : Array.from({ length: Math.max(1, state.pages) }, (_, page) => ({
          key: `${key} ${String(page)}`,
          index,
          page,
          file,
          pixels: state.pixels,
        })),
  );

/** The closer look at everything that was chosen, beginning at one page or picture. */
function lookAt(
  model: ToolModel,
  leaves: readonly Leaf[],
  at: number,
  t: ReturnType<typeof useLanguage>['t'],
  onClose?: (at: number) => void,
): Look {
  const urls: string[] = [];
  return {
    count: leaves.length,
    at,
    titleOf: (one) =>
      t(leaves[one]?.pixels === undefined ? 'stage.page' : 'view.picture', {
        page: one + 1,
        total: leaves.length,
      }),
    draw: async (one, fit) => {
      const leaf = leaves[one];
      if (leaf === undefined) return undefined;
      if (leaf.pixels === undefined) return model.drawPage(leaf.index, leaf.page, fit);
      // Without a type, so that the browser goes by the content, as when it was read.
      const url = URL.createObjectURL(leaf.file.slice());
      urls.push(url);
      return Promise.resolve(url);
    },
    onClose: (last) => {
      onClose?.(last);
      for (const url of urls) URL.revokeObjectURL(url);
    },
  };
}

/** Opens the closer look at one of the files. */
export function useLookAtFile(model: ToolModel, files: readonly FileEntry[]) {
  const { t } = useLanguage();
  const look = useViewer();
  return (index: number) => {
    const leaves = leavesOf(files);
    const at = leaves.findIndex((leaf) => leaf.index === index);
    if (at >= 0) look(lookAt(model, leaves, at, t));
  };
}

/** Until a page is drawn, as high as most pages are. */
const PAPER = { width: 1, height: 1.414 };
/** The longest side of a page picture. More would not be seen, and fills the memory of phones. */
const MAX_PIXELS = 2400;
const MM_PER_POINT = 25.4 / 72;

/**
 * What was chosen, large enough to recognise, for the tools that have nothing to work on in it. The
 * pages of several files follow each other, as they do in the list.
 */
export function FileView({ run, model, files, options }: Props) {
  const { t } = useLanguage();
  const look = useViewer();
  const [at, setAt] = useState(0);
  const leaves = leavesOf(files);
  const shown = Math.min(at, leaves.length - 1);
  const leaf = leaves[shown];
  if (leaf === undefined) {
    const isOpening = files.some(({ state }) => state.type === 'opening');
    return (
      <div class="stage-empty" data-view="">
        {isOpening && <p class="hint">{t('files.opening')}</p>}
      </div>
    );
  }
  const step = (name: 'earlier' | 'later', to: number, label: string) => (
    <button
      type="button"
      class="icon-button"
      data-page={name}
      aria-label={label}
      aria-disabled={leaves[to] === undefined}
      onClick={() => {
        if (leaves[to] !== undefined) setAt(to);
      }}
    >
      <Icon name={name} />
    </button>
  );
  const isPicture = leaf.pixels !== undefined;
  const bar = (
    <>
      {leaves.length > 1 && step('earlier', shown - 1, t('viewer.previous'))}
      <span aria-live="polite">
        {t(isPicture ? 'view.picture' : 'stage.page', { page: shown + 1, total: leaves.length })}
        {files.length > 1 && (
          <>
            {' · '}
            <bdi>{leaf.file.name}</bdi>
          </>
        )}
      </span>
      {leaves.length > 1 && step('later', shown + 1, t('viewer.next'))}
    </>
  );
  const onLook = () => {
    look(lookAt(model, leaves, shown, t, setAt));
  };
  if (!isPicture) {
    return <PageView key={leaf.key} leaf={leaf} model={model} bar={bar} onLook={onLook} />;
  }
  return (
    <PictureView
      leaf={leaf}
      pixels={leaf.pixels}
      run={run}
      model={model}
      options={options}
      bar={bar}
      onLook={onLook}
    />
  );
}

interface ViewProps {
  readonly leaf: Leaf;
  readonly model: ToolModel;
  readonly bar: ComponentChildren;
  readonly onLook: () => void;
}

function PageView({ leaf: { index, page }, model, bar, onLook }: ViewProps) {
  const { t } = useLanguage();
  const [width, setWidth] = useState(0);
  const [image, setImage] = useState<Thumbnail>();
  const [isMissing, setIsMissing] = useState(false);
  useEffect(() => {
    if (width === 0) return undefined;
    let isCurrent = true;
    const fit = Math.round(Math.min(width * devicePixelRatio * PAPER.height, MAX_PIXELS));
    void model.drawPage(index, page, fit).then((drawn) => {
      if (!isCurrent) return;
      setIsMissing(drawn === undefined);
      if (drawn !== undefined) setImage(drawn);
    });
    return () => {
      isCurrent = false;
    };
  }, [model, index, page, width]);
  return (
    <Stage
      shape={image ?? PAPER}
      name={t('stage.name')}
      isDrawn={image !== undefined}
      bar={bar}
      onLook={onLook}
      onWidth={setWidth}
    >
      {image !== undefined && <Picture of={image} />}
      {isMissing && <p class="stage-missing">{t('size.noPicture')}</p>}
    </Stage>
  );
}

const oneOf = <Value extends string>(values: readonly [Value, ...Value[]], value: unknown) =>
  values.find((known) => known === value) ?? values[0];

/** Waits for a pause in choosing before anything is tried out, in milliseconds. */
const PAUSE = 300;

/** A picture as the options will make it, with its size before and after. */
function PictureView({
  leaf: { file, index, key },
  pixels,
  run: { operation },
  model,
  options,
  bar,
  onLook,
}: ViewProps & {
  readonly pixels: PixelSize;
  readonly run: ToolRunner;
  readonly options: OptionValues;
}) {
  const { locale, t } = useLanguage();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const made = URL.createObjectURL(file.slice());
    setUrl(made);
    return () => {
      URL.revokeObjectURL(made);
    };
  }, [file]);

  // What a smaller file or another format comes to can only be known by making it.
  const isTried = operation === 'convert-image' || operation === 'compress-image';
  const wish = isTried ? `${key} ${JSON.stringify(options)}` : undefined;
  const [tried, setTried] = useState<{ readonly wish: string; readonly bytes: number }>();
  useEffect(() => {
    if (wish === undefined) return undefined;
    const end = new AbortController();
    const timer = setTimeout(() => {
      void model.tryOut(index, options, end.signal).then((bytes) => {
        if (!end.signal.aborted && bytes !== undefined) setTried({ wish, bytes });
      });
    }, PAUSE);
    return () => {
      clearTimeout(timer);
      end.abort();
    };
  }, [model, wish]);

  const now = t('view.now', {
    size: isolate(formatPixels(pixels)),
    bytes: isolate(formatBytes(locale, file.size)),
  });
  const plan = planOf(operation, pixels, options);
  const result = () => {
    if (operation === 'images-to-pdf') {
      const [width, height] = [plan.shape.width, plan.shape.height].map((points) =>
        Math.round(points * MM_PER_POINT),
      );
      return t('view.paper', { size: isolate(`${String(width)} × ${String(height)}`) });
    }
    const size = isolate(formatPixels(plan.shape));
    if (operation === 'resize-image') {
      return options['limit'] === 'most'
        ? t('view.resultMost', {
            size,
            limit: isolate(formatBytes(locale, Number(options['kilobytes']) * 1000)),
          })
        : t('view.resultSize', { size });
    }
    return tried?.wish === wish && tried !== undefined
      ? t('view.result', { size, bytes: isolate(formatBytes(locale, tried.bytes)) })
      : t('view.resultSize', { size });
  };
  return (
    <>
      <Stage
        shape={plan.shape}
        name={t('view.name')}
        isDrawn={url !== undefined}
        bar={bar}
        onLook={onLook}
      >
        <div class="stage-clip">
          {url !== undefined && (
            <img src={url} alt="" draggable={false} style={sharesOf(plan.box, plan.shape)} />
          )}
        </div>
      </Stage>
      <p class="hint stage-note" data-becomes="" role="status">
        <span>{now}</span> <span>{result()}</span>
      </p>
    </>
  );
}

interface Plan {
  readonly shape: PixelSize;
  /** Where all of the picture lies on it. What reaches over the edge is cut off. */
  readonly box: { readonly x: number; readonly y: number } & PixelSize;
}

/** The same plans as the work itself uses. */
function planOf(operation: string, pixels: PixelSize, options: OptionValues): Plan {
  if (operation === 'images-to-pdf') {
    const layout: PictureLayout = {
      page: oneOf(['image', 'a4', 'letter'], options['page']),
      orientation: oneOf(['auto', 'portrait', 'landscape'], options['orientation']),
      margin: oneOf(['none', 'small', 'large'], options['margin']),
    };
    const { page, box } = placePicture([pixels.width, pixels.height], layout);
    const [x, y, width, height] = box;
    // A PDF counts from the bottom.
    return {
      shape: { width: page[0], height: page[1] },
      box: { x, y: page[1] - y - height, width, height },
    };
  }
  if (operation === 'resize-image' && options['size'] === 'exact') {
    const { canvas, from, to } = resizePlan(pixels, {
      type: options['fit'] === 'crop' ? 'crop' : 'fit',
      width: Math.max(1, Number(options['width'])),
      height: Math.max(1, Number(options['height'])),
    });
    const scale = to[2] / from[2];
    return {
      shape: canvas,
      box: {
        x: to[0] - from[0] * scale,
        y: to[1] - from[1] * scale,
        width: pixels.width * scale,
        height: pixels.height * scale,
      },
    };
  }
  return { shape: pixels, box: { x: 0, y: 0, ...pixels } };
}

const sharesOf = ({ x, y, width, height }: Plan['box'], shape: PixelSize) => {
  const share = (part: number, whole: number) => `${String((part / whole) * 100)}%`;
  return {
    insetInlineStart: share(x, shape.width),
    insetBlockStart: share(y, shape.height),
    inlineSize: share(width, shape.width),
    blockSize: share(height, shape.height),
  };
};
