import { expect, type Locator } from '@playwright/test';

/**
 * What a finished screen must pass (the design pack of S47, section 8), as measures for every test. Each names what
 * is wrong, so that a red test says what to mend. They work in a page and in the tool frame, in every engine.
 * Fingers are in "fingers.ts".
 */

/** Less than a pixel is rounding. */
const ROUNDING = 0.6;

/** What is measured, and what is left out of it, by selector: the page of a document, text in the flow of a sentence. */
interface Scope {
  readonly except?: string;
}

/**
 * How much height the pages of a document have: from the top of what scrolls them, all that no bar, strip or sheet
 * covers and that is in the window. Gets the element that scrolls the pages, not one page.
 */
export async function pageHeight(scroller: Locator): Promise<number> {
  const page = scroller.page();
  const inWindow = await scroller.boundingBox();
  const size = page.viewportSize();
  if (inWindow === null || size === null) throw new Error('What scrolls the pages is not in view');
  return scroller.evaluate(
    (element, { top, windowHeight }) => {
      const own = element.getBoundingClientRect();
      // From here to the window of the browser, where the element is in a frame.
      const shift = top - own.top;
      const free = (x: number) => {
        let rows = 0;
        for (let y = Math.ceil(own.top) + 0.5; y < own.bottom; y++) {
          if (y + shift < 0 || y + shift > windowHeight) continue;
          const hit = document.elementFromPoint(x, y);
          if (hit !== null && element.contains(hit)) rows++;
        }
        return rows;
      };
      // A chip in one corner takes no height from the page, but a bar across it does.
      return Math.max(
        ...[0.1, 0.3, 0.5, 0.7, 0.9].map((share) => free(own.left + own.width * share)),
      );
    },
    { top: inWindow.y, windowHeight: size.height },
  );
}

/** At 390 by 844: 700 while reading, 640 with an option strip. */
export async function expectPageHeight(scroller: Locator, least: number): Promise<void> {
  const height = await pageHeight(scroller);
  expect(height, `The pages have ${String(height)} px of height`).toBeGreaterThanOrEqual(least);
}

const CONTROLS =
  'button, a[href], input:not([type=hidden], [type=file]), select, textarea, summary, [data-grip], ' +
  ':is([role=button], [role=tab], [role=menuitem], [role=menuitemcheckbox], [role=radio], [role=checkbox], [role=switch], [role=option], [role=gridcell])';

/**
 * Every control can be hit on 44 by 44 pixels. Counts what really answers to a press: the control itself, its label,
 * and the room that "::before" or "::after" add to it.
 */
export async function expectTargets(
  scope: Locator,
  { except, least = 44 }: Scope & { readonly least?: number } = {},
): Promise<void> {
  const small = await scope.evaluate(
    (root, { controls, except, least, rounding }) => {
      const found: string[] = [];
      const all = [...(root.matches(controls) ? [root] : []), ...root.querySelectorAll(controls)];
      for (const control of all) {
        if (!(control instanceof HTMLElement)) continue;
        if (except !== undefined && control.closest(except) !== null) continue;
        if (!control.checkVisibility({ visibilityProperty: true })) continue;
        const labels = control instanceof HTMLInputElement ? Array.from(control.labels ?? []) : [];
        const parts = [control, ...labels];
        const around = control.getBoundingClientRect();
        // One that is there for screen readers alone is pressed by its label, or not at all.
        if (labels.length === 0 && (around.width <= 1 || around.height <= 1)) continue;
        const isLarge = parts.some((part) => {
          const { width, height } = part.getBoundingClientRect();
          return width >= least - rounding && height >= least - rounding;
        });
        if (isLarge) continue;
        const shown =
          around.width > 1 && around.height > 1
            ? around
            : (labels[0]?.getBoundingClientRect() ?? around);
        const [x, y] = [shown.left + shown.width / 2, shown.top + shown.height / 2];
        const room = least / 2;
        const isInView = x >= room && y >= room && x < innerWidth - room && y < innerHeight - room;
        if (!isInView) control.scrollIntoView({ block: 'center', inline: 'center' });
        const now = control.getBoundingClientRect();
        const [dx, dy] = isInView ? [0, 0] : [now.left - around.left, now.top - around.top];
        const answers = (atX: number, atY: number) => {
          const hit = document.elementFromPoint(atX, atY);
          return hit !== null && parts.some((part) => part.contains(hit));
        };
        /** How far one can go from the middle, one way and the other. */
        const reach = (stepX: number, stepY: number) => {
          let far = 0;
          for (const way of [1, -1]) {
            for (let at = 0.5; at < least; at++) {
              if (!answers(x + dx + way * at * stepX, y + dy + way * at * stepY)) break;
              far++;
            }
          }
          return far;
        };
        // A press just beside an edge still counts for the control in some browsers. So its own size is right, unless
        // it is covered, or reaches clearly further than it is seen.
        const sizeOf = (far: number, side: number) =>
          far > side + 1.5 ? far : Math.min(far, Math.round(side));
        const [width, height] = [
          sizeOf(reach(1, 0), shown.width),
          sizeOf(reach(0, 1), shown.height),
        ];
        // A row of pixels can be lost where an edge lies between two.
        if (width >= least - 1 && height >= least - 1) continue;
        const name =
          control.getAttribute('aria-label') ??
          labels[0]?.textContent ??
          (control.textContent === '' ? control.outerHTML.slice(0, 120) : control.textContent);
        found.push(
          `'${name.trim()}' (${control.tagName.toLowerCase()}.${control.className}): ` +
            `${String(width)} x ${String(height)}`,
        );
      }
      return found;
    },
    { controls: CONTROLS, except, least, rounding: ROUNDING },
  );
  expect(small, `Controls that can be hit on less than ${String(least)} px`).toEqual([]);
}

/** No text that is seen is smaller than 12 px, also in fields. */
export async function expectTextSizes(
  scope: Locator,
  { except, least = 12 }: Scope & { readonly least?: number } = {},
): Promise<void> {
  const small = await scope.evaluate(
    (root, { except, least }) => {
      const found = new Set<string>();
      const look = (element: Element, text: string) => {
        if (except !== undefined && element.closest(except) !== null) return;
        if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return;
        const { width, height } = element.getBoundingClientRect();
        if (width <= 1 || height <= 1) return;
        const size = parseFloat(getComputedStyle(element).fontSize);
        if (size < least - 0.01) found.add(`'${text.trim().slice(0, 40)}': ${String(size)} px`);
      };
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const text = node.textContent ?? '';
        if (text.trim() !== '' && node.parentElement !== null) look(node.parentElement, text);
      }
      for (const field of root.querySelectorAll('input, select, textarea'))
        look(field, field.getAttribute('aria-label') ?? field.id);
      return [...found];
    },
    { except, least },
  );
  expect(small, `Text under ${String(least)} px`).toEqual([]);
}

/**
 * Something keeps its place and its size while something else happens, in every picture that is drawn meanwhile, and
 * until every movement has ended. For the page of a document when a tool, a bar or a sheet opens.
 */
export async function expectNothingMoves(
  what: Locator,
  action: () => Promise<unknown>,
  name = 'The page',
): Promise<void> {
  const watch = await what.evaluateHandle((element) => {
    const places: { x: number; y: number; width: number; height: number }[] = [];
    let isOn = true;
    const step = () => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const last = places.at(-1);
      if (last?.x !== x || last.y !== y || last.width !== width || last.height !== height)
        places.push({ x, y, width, height });
      if (isOn) requestAnimationFrame(step);
    };
    step();
    return {
      async end() {
        // Something that turns without end is no movement to wait for.
        const moving = document
          .getAnimations()
          .filter((one) => one.effect?.getComputedTiming().endTime !== Infinity)
          .map((one) => one.finished.catch(() => undefined));
        await Promise.all(moving);
        for (let pictures = 0; pictures < 6; pictures++)
          await new Promise((resolve) => requestAnimationFrame(resolve));
        isOn = false;
        return places;
      },
    };
  });
  await action();
  const places = await watch.evaluate((one) => one.end());
  await watch.dispose();
  const [first] = places;
  if (first === undefined) throw new Error(`${name} was never seen`);
  const moved = places.filter((place) =>
    (['x', 'y', 'width', 'height'] as const).some(
      (side) => Math.abs(place[side] - first[side]) > ROUNDING,
    ),
  );
  expect(moved.slice(0, 5), `${name} moved from ${JSON.stringify(first)}`).toEqual([]);
}

/** One action is taken back by one undo, and by no more. `read` gives what can be compared: places, colours, a count. */
export async function expectOneUndo(
  name: string,
  {
    read,
    act,
    undo,
  }: {
    readonly read: () => Promise<unknown>;
    readonly act: () => Promise<unknown>;
    readonly undo: () => Promise<unknown>;
  },
): Promise<void> {
  const before = JSON.stringify(await read());
  await act();
  await expect
    .poll(async () => JSON.stringify(await read()), { message: `${name} changed nothing` })
    .not.toBe(before);
  await undo();
  await expect
    .poll(async () => JSON.stringify(await read()), {
      message: `${name} is not undone by one undo`,
    })
    .toBe(before);
}

/** All of it can be seen: no part is beyond an edge of the browser's window. */
export async function expectInsideWindow(what: Locator, name = 'It'): Promise<void> {
  const size = what.page().viewportSize();
  const box = await what.boundingBox();
  if (size === null || box === null) throw new Error(`${name} is not there`);
  const beyond = {
    start: -box.x,
    top: -box.y,
    end: box.x + box.width - size.width,
    bottom: box.y + box.height - size.height,
  };
  const out = Object.entries(beyond).filter(([, far]) => far > ROUNDING);
  expect(out, `${name} reaches beyond the window`).toEqual([]);
}

/**
 * Text has a contrast of 4.5 to 1, large text and icons of 3. What lies below a text is found from the elements
 * around it, so leave out what lies over a picture. Controls that are off are left out, as WCAG does.
 */
export async function expectContrast(
  scope: Locator,
  { except, least = 4.5 }: Scope & { readonly least?: number } = {},
): Promise<void> {
  const weak = await scope.evaluate(
    (root, { except, least }) => {
      type Colour = readonly [red: number, green: number, blue: number, alpha: number];
      const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      if (paint === null) throw new Error('No canvas');
      const known = new Map<string, Colour>();
      const read = (colour: string): Colour => {
        const old = known.get(colour);
        if (old !== undefined) return old;
        paint.clearRect(0, 0, 1, 1);
        paint.fillStyle = colour;
        paint.fillRect(0, 0, 1, 1);
        const [red = 0, green = 0, blue = 0, alpha = 0] = paint.getImageData(0, 0, 1, 1).data;
        const made: Colour = [red, green, blue, alpha / 255];
        known.set(colour, made);
        return made;
      };
      const over = (top: Colour, below: Colour): Colour => {
        const share = (at: 0 | 1 | 2) => top[at] * top[3] + below[at] * (1 - top[3]);
        return [share(0), share(1), share(2), 1];
      };
      const light = (colour: Colour) => {
        const [red = 0, green = 0, blue = 0] = colour
          .slice(0, 3)
          .map((value) => value / 255)
          .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      /** Undefined where there is a picture, which this can't judge. */
      const groundOf = (element: Element): Colour | undefined => {
        const layers: Colour[] = [];
        for (let one: Element | null = element; one !== null; one = one.parentElement) {
          const { backgroundColor, backgroundImage } = getComputedStyle(one);
          if (backgroundImage !== 'none') return undefined;
          const colour = read(backgroundColor);
          if (colour[3] > 0) layers.push(colour);
          if (colour[3] === 1) break;
        }
        return layers.reduceRight<Colour>((below, top) => over(top, below), [255, 255, 255, 1]);
      };
      const found = new Set<string>();
      const look = (element: Element, colour: string, needed: number, name: string) => {
        if (except !== undefined && element.closest(except) !== null) return;
        if (element.closest('[aria-disabled=true], :disabled, [data-off]') !== null) return;
        if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return;
        const { width, height } = element.getBoundingClientRect();
        if (width <= 1 || height <= 1) return;
        const ground = groundOf(element);
        if (ground === undefined) return;
        const ink = over(read(colour), ground);
        const [bright = 0, dark = 0] = [light(ink), light(ground)].sort((a, b) => b - a);
        const ratio = (bright + 0.05) / (dark + 0.05);
        if (ratio < needed - 0.005)
          found.add(
            `${name}: ${ratio.toFixed(2)}, ${ink.slice(0, 3).map(Math.round).join(' ')} on ${ground.slice(0, 3).map(Math.round).join(' ')}`,
          );
      };
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const [text, element] = [(node.textContent ?? '').trim(), node.parentElement];
        if (text === '' || element === null) continue;
        // A radio or a tick that is off dims its label.
        if (element.closest('label')?.control?.matches(':disabled') === true) continue;
        const { color, fontSize, fontWeight } = getComputedStyle(element);
        const size = parseFloat(fontSize);
        const isLarge = size >= 24 || (size >= 18.66 && Number(fontWeight) >= 700);
        look(element, color, isLarge ? Math.min(3, least) : least, `'${text.slice(0, 40)}'`);
      }
      for (const icon of root.querySelectorAll('button svg')) {
        if (icon.closest('button')?.textContent !== '') continue;
        const name = icon.closest('button')?.getAttribute('aria-label') ?? 'no name';
        look(icon, getComputedStyle(icon).color, 3, `The icon of '${name}'`);
      }
      return [...found];
    },
    { except, least },
  );
  expect(weak, 'Too little contrast').toEqual([]);
}
