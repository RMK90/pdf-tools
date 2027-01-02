import type { FormField, FormInfo, FormValues } from '@pdf-tools/pdf-core';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import type { ToolModel } from './model.ts';
import { PageStage, placeStyle } from './page-stage.tsx';
import type { PageShape, PagesState } from './pages.ts';
import type { StageView } from './stage-view.ts';
import { useLanguage } from './text.tsx';
import { seenPage, type TurnedPage } from './turned.ts';
import { Workspace } from './workspace.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly form: FormInfo;
  /** What was entered so far, by the key of the field. */
  readonly values: FormValues;
  readonly onChange: (key: string, value: FormValues[string]) => void;
  readonly children: ComponentChildren;
}

interface FieldsSetup {
  readonly pages: PagesState;
  readonly form: FormInfo | undefined;
  /** The page that is open, from 0. */
  readonly page: number;
  readonly values: FormValues;
  readonly onAnswer: (field: FormField, value: FormValues[string]) => void;
  readonly onPage: (page: number) => void;
  /** Where a page stands now, from 0. Below 0 it has been taken out. */
  readonly positionOf: (page: number) => number;
  /**
   * Beside other work on the same page: the Tab key goes on to the next page with fields, and the button
   * for that page puts the focus into its first one.
   */
  readonly asTab?: {
    /** A field has the focus. */
    readonly onEnter: () => void;
    /** Whatever is typed next is another step. */
    readonly onLeave: () => void;
  };
}

/**
 * The fields of the page that is open, as controls of the browser, each where the page shows it. The same
 * code is a tool of its own and a tab of the editor (docs/tools/edit-pdf.md).
 */
export function useFormFields({
  pages,
  form,
  page,
  values,
  onAnswer,
  onPage,
  positionOf,
  asTab,
}: FieldsSetup): StageView {
  const { t } = useLanguage();
  const layer = useRef<HTMLDivElement>(null);
  /** Which field of the page that opens next gets the focus. */
  const goesTo = useRef<'first' | 'last'>(undefined);
  useEffect(() => {
    const way = goesTo.current;
    goesTo.current = undefined;
    const field =
      way === undefined ? undefined : stopsIn(layer.current).at(way === 'first' ? 0 : -1);
    if (field !== undefined) focusInView(field);
  }, [page]);
  const editable = form?.fields.filter(({ isReadOnly }) => !isReadOnly) ?? [];
  const withFields = [...new Set(editable.map((field) => field.page))]
    .filter((one) => positionOf(one) >= 0)
    .sort((one, other) => positionOf(one) - positionOf(other));
  const shape = pages.shapes[page] ?? { width: 1, height: 1 };
  const seen = seenPage(pages, page);
  const fieldsOn = (at: number) => editable.filter((field) => field.page === at);
  const here = fieldsOn(page);
  const at = positionOf(page);
  const later = withFields.find((one) => positionOf(one) > at);
  const earlier = withFields.findLast((one) => positionOf(one) < at);
  // With other work to do, people come to a page without fields that has none after it.
  const next = later ?? (asTab !== undefined && here.length === 0 ? earlier : undefined);
  const goTo = (to: number, way: 'first' | 'last') => {
    if (asTab !== undefined) goesTo.current = way;
    onPage(to);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey) return;
    const to = event.shiftKey ? earlier : later;
    if (to === undefined) return;
    if (stopsIn(layer.current).at(event.shiftKey ? 0 : -1) !== stopOf(event.target)) return;
    event.preventDefault();
    goTo(to, event.shiftKey ? 'last' : 'first');
  };
  const places = (at: number, isStill = false) => {
    const own = pages.shapes[at] ?? { width: 1, height: 1 };
    return fieldsOn(at).map((field, index) => (
      // The place is one of the page. The field in it takes the direction of what is typed.
      <div
        // A field can be shown in several places, all with the same key.
        key={`${field.key}-${String(index)}`}
        class="form-place"
        style={{
          ...placeStyle(
            {
              x: field.box[0],
              y: field.box[1],
              width: field.box[2],
              height: field.box[3],
            },
            own,
          ),
          fontSize: `${String((textSize(field) / own.width) * 100)}cqi`,
        }}
      >
        <Control
          field={field}
          page={own}
          value={values[field.key] ?? field.value}
          {...(isStill ? { stillOn: at } : {})}
          onChange={(value) => {
            onAnswer(field, value);
          }}
        />
      </div>
    ));
  };
  return {
    options: (
      <>
        {next !== undefined && (
          <button
            type="button"
            class="button"
            data-kind="plain"
            data-action="next-fields"
            onClick={() => {
              goTo(next, 'first');
            }}
          >
            {t('form.next', { page: positionOf(next) + 1 })}
          </button>
        )}
        {here.length === 0 && <p class="hint">{t('form.noneHere')}</p>}
      </>
    ),
    over: here.length > 0 && (
      <div
        ref={layer}
        class="form-layer"
        style={seen === undefined ? undefined : turnedLayer(shape, seen)}
        {...(asTab !== undefined && {
          onKeyDown,
          onFocusCapture: asTab.onEnter,
          onBlurCapture: asTab.onLeave,
          // Safari gives a tick box and a radio button no focus, and the focus says what is worked on. The others
          // give it at the press. Later, in the click, it would draw the field again and lose the answer.
          onMouseDown: (event: MouseEvent) => {
            const control = (event.target as Element).closest<HTMLElement>(
              '.form-control:is([type=checkbox], [type=radio])',
            );
            if (control === null) return;
            event.preventDefault();
            control.focus({ preventScroll: true });
          },
        })}
      >
        {places(page)}
      </div>
    ),
    still: (at) => {
      const own = pages.shapes[at];
      const turned = seenPage(pages, at);
      if (own === undefined || turned === undefined || fieldsOn(at).length === 0) return false;
      return (
        <div class="form-layer" style={turnedLayer(own, turned)}>
          {places(at, true)}
        </div>
      );
    },
    first: { step: 'first.fill-form', isNeeded: Object.keys(values).length === 0 },
  };
}

/**
 * The layer is as large as the page was before it was turned here, around the same middle, and is turned
 * as a whole. So a field, its letters and what is typed all turn with the page.
 */
function turnedLayer(shape: PageShape, seen: TurnedPage) {
  if (seen.by === 0) return undefined;
  const beyond = (own: number, whole: number) => `${String((1 - own / whole) * 50)}%`;
  return {
    insetInline: beyond(shape.width, seen.width),
    insetBlock: beyond(shape.height, seen.height),
    transform: `rotate(${String(seen.by)}deg)`,
  };
}

/**
 * Safari sometimes moves the view to a wrong place when a field gets the focus right after the view was
 * moved to its page. So the view is moved here, and only if the field is out of it.
 */
function focusInView(field: HTMLElement): void {
  field.focus({ preventScroll: true });
  const scroller = field.closest('.stage-scroller');
  if (scroller === null) return;
  const [box, view] = [field.getBoundingClientRect(), scroller.getBoundingClientRect()];
  if (box.top < view.top || box.bottom > view.bottom) {
    scroller.scrollTop += box.top - view.top - view.height * 0.35;
  }
  if (box.left < view.left || box.right > view.right) {
    scroller.scrollLeft += box.left - view.left - view.width * 0.35;
  }
}

/** Where the Tab key stops: every field, and once in a group of radio buttons. */
function stopsIn(layer: HTMLElement | null): HTMLElement[] {
  const controls = Array.from(layer?.querySelectorAll<HTMLElement>('.form-control') ?? []);
  return [...new Set(controls.map(stopOf))];
}

/** The control itself, or the one that stands for its group: what is marked, or else the first. */
function stopOf(target: EventTarget | HTMLElement | null): HTMLElement {
  const control = target as HTMLElement;
  if (!(control instanceof HTMLInputElement) || control.type !== 'radio') return control;
  const group = Array.from(
    control.closest('.form-layer')?.querySelectorAll<HTMLInputElement>('[type=radio]') ?? [],
  ).filter(({ name }) => name === control.name);
  return group.find(({ checked }) => checked) ?? group[0] ?? control;
}

/**
 * Fills in a form. As high with fields as without, on every page: the page around the tool sees the
 * height, and must learn nothing.
 */
export function FormFill({ model, pages, form, values, onChange, children }: Props) {
  const { t } = useLanguage();
  const [page, setPage] = useState(
    () => form.fields.find(({ isReadOnly }) => !isReadOnly)?.page ?? 0,
  );
  const { options, over, first } = useFormFields({
    ...{ pages, form, page, values },
    onAnswer: ({ key }, value) => {
      onChange(key, value);
    },
    onPage: setPage,
    positionOf: (at) => at,
  });
  if (form.kind !== 'fields') {
    return (
      <Workspace
        side={children}
        stage={
          <p class="notice" role="status">
            {t(form.kind === 'xfa' ? 'form.xfa' : 'form.none')}
          </p>
        }
      />
    );
  }
  return (
    <Workspace
      side={children}
      stage={
        <>
          <PageStage
            shapes={pages.shapes}
            images={model.pageImages}
            page={page}
            onPage={setPage}
            first={first}
          >
            {over}
          </PageStage>
          <div class="form-next">{options}</div>
        </>
      }
    />
  );
}

/** In points: what fits the field, and no larger than text usually is. */
function textSize({ box: [, , , height], ...field }: FormField): number {
  const isTall = (field.type === 'text' && field.isMultiline) || field.type === 'choice';
  return Math.max(6, Math.min(12, isTall ? 12 : height * 0.65));
}

interface ControlProps {
  readonly field: FormField;
  readonly value: FormValues[string];
  readonly onChange: (value: FormValues[string]) => void;
  /** Shown on this page, which is not the open one. */
  readonly stillOn?: number;
  readonly page: PageShape;
}

/** What goes for a field alone, below it, or above it near the foot of the page. */
function FieldNote({ id, box: [x, y, width], page, text }: NoteProps) {
  return (
    <span
      id={id}
      class="form-note"
      data-at={x + width / 2 > page.width / 2 ? 'end' : 'start'}
      data-above={y > page.height * 0.75 || undefined}
    >
      {/* The page does not mirror, so its place must not follow the direction of the sentence. */}
      <span dir="auto">{text}</span>
    </span>
  );
}
interface NoteProps {
  readonly id: string;
  readonly box: FormField['box'];
  readonly page: PageShape;
  readonly text: string;
}

function Control({ field, value, onChange, stillOn, page }: ControlProps) {
  const { t } = useLanguage();
  const noteId = useId();
  const common = {
    class: 'form-control',
    // One name for one control, also for radio buttons, whose names make them a group.
    ...(stillOn === undefined ? { 'data-field': field.name } : {}),
    required: field.isRequired,
    'aria-label': field.label,
  };
  switch (field.type) {
    case 'text': {
      const text = {
        ...common,
        dir: 'auto',
        maxLength: field.maxLength,
        value: String(value),
        onInput: (event: { readonly currentTarget: { readonly value: string } }) => {
          onChange(event.currentTarget.value);
        },
      } as const;
      if (field.isMultiline) return <textarea {...text} />;
      return field.isSecret ? (
        <>
          <input
            {...text}
            type="password"
            autocomplete="off"
            // What the file had goes too, and nobody has to come here for that.
            data-kept={(value !== '' && value === field.value) || undefined}
            aria-describedby={noteId}
          />
          <FieldNote id={noteId} box={field.box} page={page} text={t('form.secret')} />
        </>
      ) : (
        <input {...text} type="text" autocomplete="off" />
      );
    }
    case 'check':
      return (
        <input
          {...common}
          type="checkbox"
          checked={value === field.option}
          onChange={({ currentTarget }) => {
            onChange(currentTarget.checked ? field.option : '');
          }}
        />
      );
    case 'radio':
      return (
        <input
          {...common}
          aria-label={`${field.label}: ${field.option}`}
          type="radio"
          name={stillOn === undefined ? field.key : `${field.key} ${String(stillOn)}`}
          checked={value === field.option}
          onChange={() => {
            onChange(field.option);
          }}
        />
      );
    case 'choice': {
      const chosen = [value].flat();
      // Some lists take a word of one's own, which then is none of their entries.
      const own = [field.value]
        .flat()
        .filter((one) => one !== '' && !field.options.some((option) => option.value === one));
      const options = [...own.map((one) => ({ value: one, label: one })), ...field.options];
      return (
        <select
          {...common}
          dir="auto"
          multiple={field.isMultiple}
          onChange={({ currentTarget }) => {
            const values = Array.from(currentTarget.selectedOptions, (option) => option.value);
            onChange(values.filter((one) => one !== ''));
          }}
        >
          {/* So that nothing can be chosen, too. */}
          {!field.isMultiple && <option value="" selected={chosen.length === 0} />}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              selected={chosen.includes(option.value)}
            >
              {option.label}
            </option>
          ))}
        </select>
      );
    }
  }
}
