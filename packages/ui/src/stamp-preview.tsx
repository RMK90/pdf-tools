import type { DrawnStamp, PicturePixels, RemoteContent, StampPlace } from '@pdf-tools/pdf-core';
import { isolate } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Picture } from './picture.tsx';
import type { OptionValues, ToolModel } from './model.ts';
import { PageStage, placeStyle } from './page-stage.tsx';
import type { PageShape, PagesState } from './pages.ts';
import { PicturePicker } from './picture-picker.tsx';
import { useLanguage } from './text.tsx';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly options: OptionValues;
  readonly picture: PicturePixels | undefined;
  /** Name of the file shown, where there are others. */
  readonly firstFile: string | undefined;
  /** Lies over the page, to work on. "texts" is what will be on this page, in the order of the places. */
  readonly over?: (shape: PageShape, texts: readonly string[]) => ComponentChildren;
  /** The options, beside it. */
  readonly children: ComponentChildren;
}

interface Shown {
  readonly place: StampPlace;
  readonly drawn: DrawnStamp;
  readonly text: string;
}

/** Waits for a pause in typing before anything is drawn, in milliseconds. */
const PAUSE = 150;
const PICTURE_PIXELS = 900;

/** One page with what will be on it, drawn from the same plan as the document. */
export function StampPreview({ model, pages, options, picture, firstFile, over, children }: Props) {
  const { t } = useLanguage();
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState<readonly Shown[]>([]);
  const [isRefused, setIsRefused] = useState(false);
  const draw = useDrawings(model);
  const { selected, shapes } = pages;
  useEffect(() => {
    let isCurrent = true;
    const update = async () => {
      const plan = await model.planStamps(options, picture === undefined ? {} : { picture });
      const here = plan?.places.filter((place) => place.page === page) ?? [];
      const drawings = await Promise.all(
        here.map(async (place) => {
          const content = plan?.contents[place.content];
          const drawn = content === undefined ? undefined : await draw(content);
          const text = content?.type === 'text' ? content.text : '';
          return drawn === undefined ? undefined : { place, drawn, text };
        }),
      );
      if (!isCurrent) return;
      const all = drawings.filter((one) => one !== undefined);
      setShown(all);
      setIsRefused(plan === undefined || all.length < drawings.length);
    };
    const timer = setTimeout(() => void update(), PAUSE);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [model, draw, options, picture, selected, page]);

  const shape = shapes[page];
  return (
    <Workspace
      stage={
        <>
          {firstFile !== undefined && (
            <p class="hint">{t('stamp.firstFile', { name: isolate(firstFile) })}</p>
          )}
          <PageStage shapes={shapes} images={model.pageImages} page={page} onPage={setPage}>
            {shape !== undefined &&
              shown.map(({ place, drawn }, index) => {
                const [width, height] = place.size ?? drawn.size;
                const [across, down] = place.anchor ?? [0, 0];
                const [x, y] = [place.at[0] - across * width, place.at[1] - down * height];
                return (
                  <div
                    key={index}
                    class="stamp-shown"
                    data-stamp={place.below === true ? 'below' : 'above'}
                    style={{
                      ...placeStyle({ x, y, width, height }, shape),
                      opacity: String(place.opacity ?? 1),
                      rotate: `${String(place.rotation ?? 0)}deg`,
                      transformOrigin: `${String(across * 100)}% ${String(down * 100)}%`,
                    }}
                  >
                    <Picture of={drawn} />
                  </div>
                );
              })}
            {shape !== undefined &&
              over?.(
                shape,
                shown.map(({ text }) => text),
              )}
          </PageStage>
          <div role="alert">{isRefused && <p class="problem">{t('sign.noLetters')}</p>}</div>
        </>
      }
      side={children}
    />
  );
}

/** Asks for the picture of a stamp. */
export function StampPicture({
  model,
  onPicture,
}: {
  readonly model: ToolModel;
  readonly onPicture: (picture: PicturePixels | undefined) => void;
}) {
  const { t } = useLanguage();
  const [isUnread, setIsUnread] = useState(false);
  return (
    <div>
      <PicturePicker
        model={model}
        label={t('stamp.picture')}
        cutsPaper={false}
        onDone={(chosen) => {
          onPicture(chosen);
          setIsUnread(chosen === undefined);
        }}
      />
      <div role="alert">{isUnread && <p class="problem">{t('sign.noPicture')}</p>}</div>
    </div>
  );
}

/** Draws each different thing once, since most options only move it. */
function useDrawings(model: ToolModel) {
  const texts = useRef(new Map<string, Promise<DrawnStamp | undefined>>());
  const pictures = useRef(new WeakMap<object, Promise<DrawnStamp | undefined>>());
  const [draw] = useState(() => (content: RemoteContent) => {
    const make = () => model.drawStamp(content, PICTURE_PIXELS);
    if (content.type === 'picture') {
      const known = pictures.current.get(content.picture) ?? make();
      pictures.current.set(content.picture, known);
      return known;
    }
    const key = JSON.stringify(content);
    const known = texts.current.get(key) ?? make();
    // Someone who types makes many. Only the last ones are worth their memory.
    if (texts.current.size > 40) texts.current.clear();
    texts.current.set(key, known);
    return known;
  });
  return draw;
}

export type StampProblem = 'stamp.needsText' | 'stamp.needsPicture' | 'stamp.pastEnd';

/** Why there is nothing to put on the pages yet. */
export function stampProblem(
  options: OptionValues,
  texts: readonly string[],
  needsPicture: boolean,
  picture: PicturePixels | undefined,
  pages: number,
): StampProblem | undefined {
  if (needsPicture) return picture === undefined ? 'stamp.needsPicture' : undefined;
  if (texts.length > 0 && texts.every((name) => String(options[name]).trim() === '')) {
    return 'stamp.needsText';
  }
  return Number(options['firstPage'] ?? 1) > pages ? 'stamp.pastEnd' : undefined;
}
