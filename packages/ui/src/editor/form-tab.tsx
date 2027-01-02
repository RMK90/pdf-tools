import type { FormInfo } from '@pdf-tools/pdf-core';
import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { PagesState } from '../pages.ts';
import { useFormFields } from '../form-fill.tsx';
import { answer, settleForm, type FormState } from '../form-state.ts';
import type { StageView } from '../stage-view.ts';

interface Props {
  readonly pages: PagesState;
  readonly form: FormInfo | undefined;
  readonly root: RefObject<HTMLElement | null>;
  readonly state: FormState;
  readonly onChange: (by: (before: FormState) => FormState) => void;
  readonly onPage: (page: number) => void;
  /** Moves the view only as far as it takes to see a place, in shares of the page. */
  readonly onReveal: (page: number, at: { readonly x: number; readonly y: number }) => void;
  readonly positionOf: (page: number) => number;
  /** A field has the focus, whichever tool is on. */
  readonly onEnter: () => void;
}

interface FormView extends StageView {
  /** How many fields can be filled in, on the pages that are left. A group of radio buttons is one. */
  readonly count: number;
  /** Goes to the field after the last one that had the focus, from page to page, and round to the first. */
  readonly onNext: () => void;
}

const FIELDS = '.stage .form-layer .form-control';

/** Whether the window of the pages shows only a part of it. */
function isCutOff(field: HTMLElement): boolean {
  const view = field.closest('.stage-scroller')?.getBoundingClientRect();
  if (view === undefined) return false;
  const box = field.getBoundingClientRect();
  return (
    box.left < view.left || box.right > view.right || box.top < view.top || box.bottom > view.bottom
  );
}

/** The fields of the file, on the same page as everything else. There is no tool for them: they are simply there. */
export function useFormTab({
  pages,
  form,
  root,
  state,
  onChange,
  onPage,
  onReveal,
  positionOf,
  onEnter,
}: Props): FormView {
  /** The last field that had the focus. Its element can be another one by now. */
  const last = useRef<{ readonly page: number; readonly at: number }>(undefined);
  /** The first field of the page that opens next gets the focus. */
  const isComing = useRef(false);
  const controls = () => {
    const names = new Set<string>();
    return Array.from(root.current?.querySelectorAll<HTMLElement>(FIELDS) ?? []).filter((one) => {
      if (!(one instanceof HTMLInputElement) || one.type !== 'radio') return true;
      if (names.has(one.name)) return false;
      names.add(one.name);
      return true;
    });
  };
  const bring = (field: HTMLElement) => {
    const page = field.closest('.stage-page')?.getBoundingClientRect();
    const box = field.getBoundingClientRect();
    if (page === undefined) return;
    onReveal(state.page, {
      x: (box.x + box.width / 2 - page.x) / page.width,
      y: (box.y + box.height / 2 - page.y) / page.height,
    });
  };
  const focus = (field: HTMLElement) => {
    field.focus({ preventScroll: true });
    bring(field);
  };
  /** A hand is on the page, which then stays below it. */
  const isPressed = useRef(false);
  useEffect(() => {
    const press = () => {
      isPressed.current = true;
      // The focus comes right after the press.
      setTimeout(() => {
        isPressed.current = false;
      });
    };
    document.addEventListener('mousedown', press, { capture: true });
    return () => {
      document.removeEventListener('mousedown', press, { capture: true });
    };
  }, []);
  const { over, still } = useFormFields({
    ...{ pages, form, page: state.page, values: state.values, onPage, positionOf },
    onAnswer: (field, value) => {
      onChange((before) => answer(before, field, value));
    },
    asTab: {
      onEnter: () => {
        const { activeElement } = document;
        const at = controls().findIndex(
          (one) =>
            one === activeElement ||
            (one instanceof HTMLInputElement &&
              one.type === 'radio' &&
              activeElement instanceof HTMLInputElement &&
              one.name === activeElement.name),
        );
        if (at >= 0) last.current = { page: state.page, at };
        // Browsers leave a field that is enlarged where it is as soon as a part of it is in view.
        if (activeElement instanceof HTMLElement && !isPressed.current && isCutOff(activeElement))
          bring(activeElement);
        onEnter();
      },
      onLeave: () => {
        onChange(settleForm);
      },
    },
  });
  useEffect(() => {
    if (!isComing.current) return;
    isComing.current = false;
    const [first] = controls();
    if (first !== undefined) focus(first);
  }, [state.page]);

  const open = (form?.fields ?? []).filter(
    ({ isReadOnly, page }) => !isReadOnly && positionOf(page) >= 0,
  );
  const withFields = [...new Set(open.map(({ page }) => page))].sort(
    (one, other) => positionOf(one) - positionOf(other),
  );
  const onNext = () => {
    const here = controls();
    const from = last.current?.page === state.page ? last.current.at + 1 : 0;
    const next = here[from];
    if (next !== undefined) {
      focus(next);
      return;
    }
    const to =
      withFields.find((page) => positionOf(page) > positionOf(state.page)) ?? withFields[0];
    last.current = undefined;
    if (to === undefined) return;
    if (to === state.page) {
      const [first] = here;
      if (first !== undefined) focus(first);
      return;
    }
    isComing.current = true;
    onPage(to);
  };
  return {
    options: null,
    over,
    ...(still === undefined ? {} : { still }),
    count: new Set(open.map(({ key }) => key)).size,
    onNext,
  };
}
