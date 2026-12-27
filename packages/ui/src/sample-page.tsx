import { isolate } from '@pdf-tools/i18n/words';
import { useEffect, useState } from 'preact/hooks';
import { formatPixels } from './format.ts';
import type { PixelSize, Thumbnail, ToolModel } from './model.ts';
import { keptPages, type PageShape, type PagesState } from './pages.ts';
import { Picture } from './picture.tsx';
import { useLanguage } from './text.tsx';
import { useViewer } from './viewer.tsx';

/** The longest side that is drawn, in pixels. A picture may be larger: its size is said in words. */
const MOST = 2400;

/** The pixels of a page as a picture, counted as the engine does: a part of a pixel is one more. */
export const pixelsOf = ({ width, height }: PageShape, dpi: number): PixelSize => {
  const count = (points: number) => Math.ceil((points * dpi) / 72 - 0.001);
  return { width: count(width), height: count(height) };
};

interface Props {
  readonly model: Pick<ToolModel, 'drawPage'>;
  readonly pages: PagesState;
  readonly dpi: number;
}

/** The first chosen page with the pixels it will have, so that the choice can be seen. */
export function SamplePage({ model, pages, dpi }: Props) {
  const { t } = useLanguage();
  const look = useViewer();
  const page = Math.min(...keptPages(pages, 'some').map((item) => item.page));
  const shape = pages.shapes[page];
  const pixels = shape === undefined ? undefined : pixelsOf(shape, dpi);
  const fit = pixels === undefined ? 0 : Math.min(MOST, Math.max(pixels.width, pixels.height));
  const [image, setImage] = useState<Thumbnail>();
  useEffect(() => {
    if (fit === 0) return undefined;
    let isCurrent = true;
    void model.drawPage(0, page, fit).then((drawn) => {
      if (isCurrent && drawn !== undefined) setImage(drawn);
    });
    return () => {
      isCurrent = false;
    };
  }, [model, page, fit]);
  if (pixels === undefined) return null;
  const title = t('view.sample', { page: page + 1, size: isolate(formatPixels(pixels)) });
  return (
    <figure class="sample" data-view="">
      <button
        type="button"
        class="made"
        data-sample=""
        aria-label={t('result.look', { name: title })}
        onClick={() => {
          look({
            count: 1,
            at: 0,
            titleOf: () => title,
            // With its own pixels, whatever the zoom: that is what is chosen here.
            draw: () => model.drawPage(0, page, fit),
          });
        }}
      >
        {image !== undefined && <Picture of={image} />}
      </button>
      <figcaption class="hint">{title}</figcaption>
    </figure>
  );
}
