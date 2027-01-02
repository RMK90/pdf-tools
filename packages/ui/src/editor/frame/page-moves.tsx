import { useEffect, useRef, useState } from 'preact/hooks';
import {
  CountChip,
  DropOrSheet,
  Button,
  IconButton,
  Menu,
  PartIcon,
  type MenuItem,
} from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import type { Says } from '../contract.ts';
import type { Fit } from '../sheet.ts';
import { PERCENTS } from './percent.ts';

interface FieldProps {
  readonly says: Says;
  /** From 1. */
  readonly at: number;
  readonly total: number;
  /** From 1, and there is such a page. */
  readonly onGo: (to: number) => void;
}

/** The number of the page as a field. Enter goes there, and so does leaving it. Escape leaves it as it was. */
function PageNumber({
  says,
  at,
  total,
  onGo,
  takesFocus = false,
}: FieldProps & { takesFocus?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string>();
  useEffect(() => {
    if (!takesFocus) return;
    input.current?.focus();
    input.current?.select();
  }, []);
  const go = () => {
    const typed = Number(draft ?? '');
    setDraft(undefined);
    if (draft === undefined || draft.trim() === '' || !Number.isFinite(typed)) return;
    onGo(Math.min(Math.max(Math.round(typed), 1), total));
  };
  return (
    <label class="page-number">
      <input
        ref={input}
        class="page-field"
        type="text"
        inputMode="numeric"
        autocomplete="off"
        enterkeyhint="go"
        aria-label={says('pageField')}
        data-page="field"
        size={Math.max(2, String(total).length)}
        value={draft ?? String(at)}
        onFocus={({ currentTarget }) => {
          currentTarget.select();
        }}
        onInput={({ currentTarget }) => {
          setDraft(currentTarget.value);
        }}
        onBlur={go}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            go();
          } else if (event.key === 'Escape') {
            event.stopPropagation();
            setDraft(undefined);
          }
        }}
      />
    </label>
  );
}

/** Earlier and later page, and the number of this one. */
export function PageMoves({
  isNarrow,
  ...props
}: FieldProps & {
  /** There is room for the number alone. The pages scroll. */
  readonly isNarrow: boolean;
}) {
  const { at, total, onGo } = props;
  const { t } = useLanguage();
  const step = (name: 'earlier' | 'later', to: number, label: string) => (
    <IconButton
      icon={name}
      label={label}
      isOff={to < 1 || to > total}
      data-page={name}
      onPress={() => {
        onGo(to);
      }}
    />
  );
  return (
    <div class="page-moves">
      {!isNarrow && step('earlier', at - 1, t('stage.previous'))}
      <PageNumber {...props} />
      <span class="page-total" aria-hidden="true">
        {props.says('pageOf', { total })}
      </span>
      {/* Said when it changes. */}
      <span class="part-unseen stage-at" aria-live="polite">
        {t('stage.page', { page: at, total })}
      </span>
      {!isNarrow && step('later', at + 1, t('stage.next'))}
    </div>
  );
}

/** On a phone: "1 / 2" over the corner of the page. A tap on it asks for a number. */
export function PageChip({
  says,
  at,
  total,
  onOpen,
}: Omit<FieldProps, 'onGo'> & { readonly onOpen: () => void }) {
  const { t } = useLanguage();
  return (
    <div class="page-chip">
      <CountChip
        on="floating"
        data-page="chip"
        aria-haspopup="dialog"
        label={says('pageGo')}
        onPress={onOpen}
      >
        {t('stage.pageShort', { page: at, total })}
      </CountChip>
      <span class="part-unseen stage-at" aria-live="polite">
        {t('stage.page', { page: at, total })}
      </span>
    </div>
  );
}

/** The number that the chip asks for. It stands beside the bars of the window, which would cover it in the chip. */
export function PageSheet({ onClose, ...props }: FieldProps & { readonly onClose: () => void }) {
  const { says, total, onGo } = props;
  const chip = {
    get current() {
      return document.querySelector<HTMLElement>('.page-chip');
    },
  };
  const { t } = useLanguage();
  return (
    <DropOrSheet title={says('pageGo')} by={chip} closeLabel={t('viewer.close')} onClose={onClose}>
      <div class="page-go">
        <PageNumber
          {...props}
          takesFocus
          onGo={(to) => {
            onGo(to);
            onClose();
          }}
        />
        <span>{says('pageOf', { total })}</span>
        <Button kind="primary" data-action="go" onPress={onClose}>
          {says('pageGoNow')}
        </Button>
      </div>
    </DropOrSheet>
  );
}

interface ZoomProps {
  readonly says: Says;
  readonly percent: number;
  readonly fit: Fit | undefined;
  readonly onZoom: (by: 1 | -1) => void;
  readonly onPercent: (percent: number) => void;
  readonly onFit: (to: Fit) => void;
  /** There is room for the menu alone, which has all sizes too. */
  readonly isNarrow: boolean;
  /** At the end of the range. */
  readonly isLeast: boolean;
  readonly isMost: boolean;
}

/** Smaller, the size in percent with its menu, larger, and all of the page. */
export function ZoomMoves(props: ZoomProps) {
  const { says, percent, fit, onZoom, onPercent, onFit, isNarrow, isLeast, isMost } = props;
  const { locale, t } = useLanguage();
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const shown = (value: number) =>
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(
      value / 100,
    );
  const fitted = (to: Fit, label: string, icon: MenuItem['icon']): MenuItem => ({
    ...{ id: `fit-${to}`, label, icon, isChecked: fit === to },
    onSelect: () => {
      onFit(to);
    },
  });
  return (
    <div class="zoom-moves">
      {!isNarrow && (
        <IconButton
          icon="minus"
          label={t('stage.smaller')}
          isOff={isLeast}
          data-zoom="minus"
          onPress={() => {
            onZoom(-1);
          }}
        />
      )}
      <button
        ref={button}
        type="button"
        class="part-text-button"
        data-zoom="menu"
        aria-label={says('zoomMenu', { percent: shown(percent) })}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
      >
        <span class="zoom-now">{shown(percent)}</span>
        <PartIcon name="open" />
      </button>
      {!isNarrow && (
        <>
          <IconButton
            icon="plus"
            label={t('stage.larger')}
            isOff={isMost}
            data-zoom="plus"
            onPress={() => {
              onZoom(1);
            }}
          />
          <IconButton
            icon="fit"
            label={t('viewer.fitPage')}
            data-zoom="fit"
            onPress={() => {
              onFit('page');
            }}
          />
        </>
      )}
      {isOpen && (
        <Menu
          label={says('zoomMenu', { percent: shown(percent) })}
          by={button}
          items={[
            fitted('reading', says('zoomReading'), 'pages'),
            fitted('width', t('viewer.fitWidth'), 'fitWidth'),
            fitted('page', t('viewer.fitPage'), 'fitPage'),
            ...PERCENTS.map((value, at): MenuItem => ({
              ...{ id: String(value), label: shown(value), startsGroup: at === 0 },
              isChecked: fit === undefined && value === percent,
              onSelect: () => {
                onPercent(value);
              },
            })),
          ]}
          onClose={() => {
            setIsOpen(false);
          }}
        />
      )}
    </div>
  );
}
