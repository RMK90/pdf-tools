import { isolate } from '@pdf-tools/i18n';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { formatBytes } from './format.ts';
import type { JobState, PixelSize, ResultFile, Thumbnail, ToolModel } from './model.ts';
import { Picture } from './picture.tsx';
import { Parts, useLanguage } from './text.tsx';
import { useViewer } from './viewer.tsx';

/** What was made, to look at before it is saved. Each thumbnail opens the closer look. */

type Done = Extract<JobState, { type: 'done' }>;
type Look = Thumbnail | string;

/** Pages shown as thumbnails. The closer look has all of them. */
const FIRST_PAGES = 12;
/** The longest side of a thumbnail, and of the pictures before and after, in pixels. */
const SMALL = 360;
const LARGE = 1000;

const isPdf = ({ name }: Pick<ResultFile, 'name'>) => /\.pdf$/i.test(name);
const isPicture = ({ name }: Pick<ResultFile, 'name'>) => /\.(jpe?g|png|webp)$/i.test(name);

/** Whether there is anything to look at. Text shows itself. */
export const canLook = (file: Pick<ResultFile, 'name'>) => isPdf(file) || isPicture(file);

const waiting = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | undefined;
/** Calls once, when an element first comes near the view. One observer for any number of them. */
function whenSeen(element: Element, onSeen: () => void): () => void {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer?.unobserve(target);
        waiting.get(target)?.();
      }
    },
    { rootMargin: '200px' },
  );
  waiting.set(element, onSeen);
  observer.observe(element);
  return () => {
    waiting.delete(element);
    observer?.unobserve(element);
  };
}

/** The address of a picture once it can be shown at once, so that nothing is empty meanwhile. */
async function loaded(image: Look | undefined): Promise<Look | undefined> {
  if (typeof image !== 'string') return image;
  const picture = new Image();
  picture.src = image;
  return picture.decode().then(
    () => image,
    () => undefined,
  );
}

interface MadeProps {
  /** What it shows, for people who cannot see it. */
  readonly name: string;
  readonly draw: () => Promise<Look | undefined>;
  /** Shown until it is drawn. */
  readonly first?: Thumbnail | undefined;
  readonly onLook: () => void;
}

/** One thumbnail. It is drawn when it comes into view. */
function Made({ name, draw, first, onLook }: MadeProps) {
  const { t } = useLanguage();
  const root = useRef<HTMLButtonElement>(null);
  const [image, setImage] = useState<Look | undefined>(first);
  const [isMissing, setIsMissing] = useState(false);
  useEffect(() => {
    if (root.current === null) return undefined;
    let isCurrent = true;
    const stop = whenSeen(root.current, () => {
      void draw()
        .then(loaded)
        .then((drawn) => {
          if (!isCurrent) return;
          if (drawn !== undefined) setImage(drawn);
          else setIsMissing(true);
        });
    });
    return () => {
      isCurrent = false;
      stop();
    };
    // Of what it shows, nothing changes for as long as the result is there.
  }, []);
  return (
    <button
      ref={root}
      type="button"
      class="made"
      aria-label={t('result.look', { name })}
      onClick={onLook}
    >
      {image === undefined ? (
        isMissing && <span class="hint">{t('size.noPicture')}</span>
      ) : typeof image === 'string' ? (
        <img src={image} alt="" draggable={false} decoding="async" />
      ) : (
        <Picture of={image} />
      )}
    </button>
  );
}

interface Props {
  readonly job: Done;
  readonly model: ToolModel;
}

/** The one file: the first pages of a PDF, or the picture. */
export function MadeFile({ job, model }: Props) {
  return isPdf(job) ? <MadePages model={model} /> : <MadePicture job={job} />;
}

function MadePicture({ job }: Pick<Props, 'job'>) {
  const look = useViewer();
  const draw = () => Promise.resolve(job.url);
  return (
    <div class="made-one" data-made="" data-view="">
      <Made
        name={isolate(job.name)}
        draw={draw}
        onLook={() => {
          look({ count: 1, at: 0, titleOf: () => job.name, draw });
        }}
      />
    </div>
  );
}

function MadePages({ model }: Pick<Props, 'model'>) {
  const { t } = useLanguage();
  const look = useViewer();
  const [shapes, setShapes] = useState<readonly PixelSize[]>();
  useEffect(() => {
    let isCurrent = true;
    void model.resultPages().then((found) => {
      if (isCurrent) setShapes(found ?? []);
    });
    return () => {
      isCurrent = false;
    };
  }, [model]);
  const total = shapes?.length ?? 0;
  const titleOf = (page: number) => t('stage.page', { page: page + 1, total });
  return (
    <>
      <p class="hint made-count">
        {total > FIRST_PAGES && t('result.first', { shown: FIRST_PAGES, total })}
      </p>
      <ul class="made-pages" data-made="" data-view="" data-single={total === 1 || undefined}>
        {shapes?.slice(0, FIRST_PAGES).map((_, page) => (
          <li key={page}>
            <Made
              name={titleOf(page)}
              draw={() => model.drawResult(page, total === 1 ? LARGE : SMALL)}
              onLook={() => {
                look({
                  count: total,
                  at: page,
                  titleOf,
                  draw: (at, fit) => model.drawResult(at, fit),
                });
              }}
            />
            <span aria-hidden="true">{page + 1}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Several files, each with a thumbnail and its own download. */
export function MadeFiles({
  files,
  model,
  titleId,
}: {
  readonly files: readonly ResultFile[];
  readonly model: ToolModel;
  readonly titleId: string;
}) {
  const { locale, t, parts } = useLanguage();
  const look = useViewer();
  const lookAt = async (index: number, file: ResultFile) => {
    if (!isPdf(file)) {
      look({
        count: files.length,
        at: index,
        titleOf: (at) => files[at]?.name ?? '',
        draw: (at) => Promise.resolve(files[at]?.url),
      });
      return;
    }
    const total = (await model.resultPages(index))?.length ?? 1;
    look({
      count: total,
      at: 0,
      titleOf: (at) => t('stage.page', { page: at + 1, total }),
      draw: (at, fit) => model.drawResult(at, fit, index),
    });
  };
  return (
    <ul class="results" data-made="" data-view="" aria-labelledby={titleId} tabIndex={0}>
      {files.map((file, index) => (
        <li key={file.url}>
          {canLook(file) && (
            <Made
              name={isolate(file.name)}
              draw={() =>
                isPdf(file) ? model.drawResult(0, SMALL, index) : Promise.resolve(file.url)
              }
              onLook={() => void lookAt(index, file)}
            />
          )}
          <a href={file.url} download={file.name}>
            <Parts of={parts('result.download', { name: file.name })} />
          </a>
          <span class="hint">
            {file.before === undefined || file.before === file.bytes ? (
              <bdi>{formatBytes(locale, file.bytes)}</bdi>
            ) : (
              <Parts
                of={parts('pictures.each', {
                  before: formatBytes(locale, file.before),
                  after: formatBytes(locale, file.bytes),
                })}
              />
            )}
            {file.note !== undefined && ` ${t(`picture.${file.note}`)}`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The first page, or the picture, before and after. The closer look goes from one to the other. */
export function BeforeAfter({
  job,
  model,
  before,
  after,
}: Props & { readonly before: Thumbnail | undefined; readonly after: Thumbnail | undefined }) {
  const { t } = useLanguage();
  const look = useViewer();
  const [entry] = model.state.files;
  const isPages = isPdf(job);
  const [source, setSource] = useState<string>();
  useEffect(() => {
    if (isPages || entry === undefined) return undefined;
    // Without a type, so that the browser goes by the content, as when it was read.
    const url = URL.createObjectURL(entry.file.slice());
    setSource(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, []);
  if (!isPages && source === undefined) return null;
  const names = [t('size.before'), t('size.after')];
  const draw = (at: number, fit: number): Promise<Look | undefined> => {
    if (!isPages) return Promise.resolve(at === 0 ? source : job.url);
    return at === 0 ? model.drawPage(0, 0, fit) : model.drawResult(0, fit);
  };
  const figure = (at: number, first: Thumbnail | undefined): ComponentChildren => (
    <figure class="size-page">
      <div class="size-frame">
        <Made
          name={names[at] ?? ''}
          first={first}
          draw={() => draw(at, LARGE)}
          onLook={() => {
            look({ count: 2, at, titleOf: (one) => names[one] ?? '', draw });
          }}
        />
      </div>
      <figcaption>{names[at]}</figcaption>
    </figure>
  );
  return (
    <div class="size-pictures" data-made="" data-view="">
      {figure(0, before)}
      {figure(1, after)}
    </div>
  );
}
