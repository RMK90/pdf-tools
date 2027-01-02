import { countLine, locales, type Locale } from '@pdf-tools/i18n/words';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { OptionValues } from './model.ts';
import type { PageShape } from './pages.ts';
import { useLanguage } from './text.tsx';

/** The six places, by the name of their option. */
const SLOTS = [
  ['headerStart', 'top', 'start'],
  ['headerCenter', 'top', 'center'],
  ['headerEnd', 'top', 'end'],
  ['footerStart', 'bottom', 'start'],
  ['footerCenter', 'bottom', 'center'],
  ['footerEnd', 'bottom', 'end'],
] as const;
type Slot = (typeof SLOTS)[number];

const POINTS_PER_MM = 72 / 25.4;
/** As in the options of the tool. */
const LONGEST = 120;

interface Props {
  readonly shape: PageShape;
  readonly options: OptionValues;
  /** What the places that have text say on this page, with its number and the date. */
  readonly texts: readonly string[];
  readonly onOptions: (change: OptionValues) => void;
}

const isRtl = (options: OptionValues) => options['direction'] === 'rtl';

/** What the buttons write, in the language of the document. */
const tokensOf = (options: OptionValues) =>
  ({
    'header.insertPage': '{page}',
    'header.insertCount': countLine(options['language'] as Locale, '{page}', '{pages}'),
    'header.insertDate': '{date}',
  }) as const;

/** The places on the page where text goes. The one that is chosen opens a field next to it. */
export function HeaderSlots({ shape, options, texts, onOptions }: Props) {
  const { locale, t } = useLanguage();
  const [open, setOpen] = useState<Slot[0]>();
  const layer = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open !== undefined) field.current?.focus({ preventScroll: true });
  }, [open]);

  const sideOf = (align: Slot[2]) => {
    if (align === 'center') return 'center';
    return (align === 'start') === isRtl(options) ? 'right' : 'left';
  };
  // As high as the text and its distance from the edge.
  const deep = Number(options['margin']) * POINTS_PER_MM + Number(options['size']) * 1.5;
  const block = `max(2.75rem, ${String((deep / shape.height) * 100)}%)`;
  const filled = SLOTS.map(([name]) => name).filter((name) => String(options[name]).trim() !== '');
  const openEdge = SLOTS.find(([name]) => name === open)?.[1];
  const close = () => {
    if (open !== undefined) {
      layer.current?.querySelector<HTMLElement>(`[data-slot=${open}]`)?.focus();
    }
    setOpen(undefined);
  };
  const insert = (name: string, token: string) => {
    const input = field.current;
    if (input === null) return;
    const [from, to] = [input.selectionStart ?? 0, input.selectionEnd ?? 0];
    const text = input.value.slice(0, from) + token + input.value.slice(to);
    if (text.length <= LONGEST) {
      // Written at once, so that the cursor can go behind it.
      input.value = text;
      onOptions({ [name]: text });
      input.setSelectionRange(from + token.length, from + token.length);
    }
    input.focus();
  };
  return (
    <div
      ref={layer}
      class="slots"
      onPointerDown={({ target, currentTarget }) => {
        if (target === currentTarget) setOpen(undefined);
      }}
      onKeyDown={(event) => {
        if (open === undefined || event.key !== 'Escape') return;
        event.stopPropagation();
        close();
      }}
    >
      {SLOTS.map(([name, edge, align]) => {
        const place = `${edge}-${sideOf(align)}` as const;
        const text = String(options[name]);
        const label = t(`header.${place}`);
        return [
          <button
            key={name}
            type="button"
            class="slot"
            data-slot={name}
            data-place={place}
            data-empty={text === ''}
            style={{ blockSize: block }}
            aria-expanded={open === name}
            aria-label={text === '' ? label : `${label}: ${text}`}
            onClick={() => {
              setOpen(name);
              field.current?.focus({ preventScroll: true });
            }}
          >
            {text === '' && <span aria-hidden="true">+</span>}
          </button>,
          // At its true size, a line of a whole page can hardly be read. The field takes this room.
          filled.includes(name) && openEdge !== edge && (
            <span
              key={`${name}-says`}
              class="slot-says"
              data-slot-says={name}
              data-place={place}
              aria-hidden="true"
              style={{
                [edge === 'top' ? 'insetBlockStart' : 'insetBlockEnd']: `calc(${block} + 0.5rem)`,
              }}
            >
              {/* Until it is drawn, what was typed. Its direction is that of the text alone, or it would change sides. */}
              <bdi>
                {(texts.length === filled.length ? texts[filled.indexOf(name)] : undefined) ?? text}
              </bdi>
            </span>
          ),
          open === name && (
            <div
              key={`${name}-field`}
              class="slot-field"
              data-edge={edge}
              dir={locales[locale].dir}
              role="group"
              aria-label={label}
              style={{
                [edge === 'top' ? 'insetBlockStart' : 'insetBlockEnd']: `calc(${block} + 0.75rem)`,
              }}
            >
              <label>
                <span>{label}</span>
                <input
                  ref={field}
                  data-slot-text=""
                  class="text-input"
                  type="text"
                  dir="auto"
                  autocomplete="off"
                  maxLength={LONGEST}
                  value={text}
                  onInput={({ currentTarget }) => {
                    onOptions({ [name]: currentTarget.value });
                  }}
                  onKeyDown={({ key }) => {
                    if (key === 'Enter') close();
                  }}
                />
              </label>
              <div class="slot-inserts">
                {Object.entries(tokensOf(options)).map(([key, token]) => (
                  <button
                    key={key}
                    type="button"
                    class="button"
                    data-kind="plain"
                    onClick={() => {
                      insert(name, token);
                    }}
                  >
                    {t(key as keyof ReturnType<typeof tokensOf>)}
                  </button>
                ))}
              </div>
            </div>
          ),
        ];
      })}
    </div>
  );
}

/** What most people want, in one press. Places that are not named keep their text. */
export function HeaderStarts({ options, onOptions }: Omit<Props, 'shape' | 'texts'>) {
  const { t } = useLanguage();
  const tokens = tokensOf(options);
  const starts = {
    'header.start.page': { footerCenter: tokens['header.insertPage'] },
    'header.start.count': { footerCenter: tokens['header.insertCount'] },
    'header.start.date': {
      headerEnd: tokens['header.insertDate'],
      footerCenter: tokens['header.insertPage'],
    },
  } as const;
  return (
    <div class="slot-starts" role="group" aria-label={t('header.starts')}>
      <p class="hint">{t('header.how')}</p>
      <p class="slot-title">{t('header.starts')}</p>
      {Object.entries(starts).map(([key, change]) => (
        <button
          key={key}
          type="button"
          class="button"
          data-kind="plain"
          onClick={() => {
            onOptions(change);
          }}
        >
          {t(key as keyof typeof starts)}
        </button>
      ))}
    </div>
  );
}
