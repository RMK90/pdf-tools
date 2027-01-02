import { render, type ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { TEXT_COLOURS, type TextColour } from '../../text-items.ts';
import {
  AppBar,
  Banner,
  BarLine,
  BarSpace,
  BottomBar,
  BottomBarItem,
  Button,
  CheckRow,
  ColourDots,
  CountChip,
  Drop,
  DropOrSheet,
  Field,
  IconButton,
  MenuButton,
  NumberField,
  OptionsBar,
  Panel,
  PartIcon,
  partIconNames,
  Question,
  SegmentedChoice,
  Sheet,
  SplitButton,
  ToolBar,
  ToolButton,
  Menu,
  type Ground,
  type MenuItem,
  type ToolChoice,
} from '../index.ts';
import { ThingOnPage } from './thing.tsx';
import { showStates } from './states.ts';
import { words, type Words } from './words.ts';

/**
 * Every part in every state, to look at and to test. Built for staging alone (apps/web/src/staging/parts.astro).
 */
export function mountWorkshop(root: Element): void {
  render(<Workshop />, root);
  showStates();
}

const colourOf = (colour: TextColour) =>
  `rgb(${TEXT_COLOURS[colour].map((share) => String(Math.round(share * 255))).join(' ')})`;
const inksOf = (w: Words) =>
  (['black', 'blue', 'red'] as const).map((value) => ({
    value,
    label: w[value],
    colour: colourOf(value),
  }));
const nothing = () => undefined;

function Workshop() {
  const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
  const [scheme, setScheme] = useState<'device' | 'dark'>('device');
  const w = words[dir === 'rtl' ? 'ar' : 'en'];
  return (
    <div
      class="shop"
      dir={dir}
      lang={dir === 'rtl' ? 'ar' : 'en'}
      data-zone={scheme === 'dark' ? 'top' : undefined}
    >
      <div class="shop-switches" dir="ltr" lang="en">
        <SegmentedChoice
          label="Direction"
          labelAt="above"
          value={dir}
          onChange={setDir}
          segments={[
            { value: 'ltr', label: 'English' },
            { value: 'rtl', label: 'Arabic' },
          ]}
        />
        <SegmentedChoice
          label="Colours"
          labelAt="above"
          value={scheme}
          onChange={setScheme}
          segments={[
            { value: 'device', label: 'As the device' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
      </div>
      {/* Everything anew, as a page in the other language would be. */}
      <div key={dir} class="shop-parts">
        <Whole w={w} />
        <OnAPage w={w} />
        <Buttons w={w} />
        <IconButtons w={w} />
        <Fields w={w} />
        <Choices w={w} />
        <Openers w={w} />
        <Tools w={w} />
        <Sentences w={w} />
        <Tokens />
        <Icons />
      </div>
    </div>
  );
}

interface Says {
  readonly w: Words;
}

/** The headings and captions are for us, and in English. */
function Section({
  name,
  children,
  note,
}: {
  readonly name: string;
  readonly note?: string;
  readonly children: ComponentChildren;
}) {
  const id = `part-${name.toLowerCase().replaceAll(' ', '-')}`;
  return (
    <section aria-labelledby={id} data-section={name}>
      <div dir="ltr" lang="en" class="shop-heading">
        <h2 id={id}>{name}</h2>
        {note !== undefined && <p>{note}</p>}
      </div>
      {children}
    </section>
  );
}

const grounds = ['light', 'page', 'night', 'floating'] as const;
type Lies = (typeof grounds)[number];
const groundNames: Readonly<Record<Lies, string>> = {
  light: 'On a card',
  page: 'On the page ground',
  night: 'On night',
  floating: 'On a floating bar',
};

function OnGrounds({
  of = grounds,
  children,
}: {
  readonly of?: readonly Lies[];
  readonly children: (ground: Lies) => ComponentChildren;
}) {
  return (
    <div class="shop-grounds">
      {of.map((lies) => (
        <div
          key={lies}
          class="shop-ground"
          data-lies={lies}
          data-ground={lies === 'page' ? 'light' : (lies satisfies Ground)}
        >
          <h3 dir="ltr" lang="en">
            {groundNames[lies]}
          </h3>
          <div class="shop-row">{children(lies)}</div>
        </div>
      ))}
    </div>
  );
}

/** One part in one state, with the name of the state below it. */
function State({
  name,
  children,
}: {
  readonly name: string;
  readonly children: ComponentChildren;
}) {
  return (
    <figure class="shop-state">
      <div>{children}</div>
      <figcaption dir="ltr" lang="en">
        {name}
      </figcaption>
    </figure>
  );
}

const kinds = ['primary', 'secondary', 'plain', 'danger'] as const;

function Buttons({ w }: Says) {
  const text = { primary: w.save, secondary: w.addPages, plain: w.saveFile, danger: w.delete };
  const icon = {
    primary: undefined,
    secondary: 'plus',
    plain: 'download',
    danger: 'delete',
  } as const;
  return (
    <Section
      name="Buttons"
      note="One primary in a view. In a bar it is 40 px high to see and 44 to press."
    >
      <OnGrounds of={['light', 'page', 'night']}>
        {() => (
          <>
            {kinds.map((kind) => {
              const own = { kind, icon: icon[kind], onPress: nothing };
              return (
                <div key={kind} class="shop-line">
                  <State name={kind}>
                    <Button {...own}>{text[kind]}</Button>
                  </State>
                  <State name="hover">
                    <Button {...own} data-show="hover">
                      {text[kind]}
                    </Button>
                  </State>
                  <State name="focus">
                    <Button {...own} data-show="focus">
                      {text[kind]}
                    </Button>
                  </State>
                  <State name="off">
                    <Button {...own} isOff>
                      {text[kind]}
                    </Button>
                  </State>
                  <State name="busy">
                    <Button {...own} isBusy>
                      {text[kind]}
                    </Button>
                  </State>
                </div>
              );
            })}
            <div class="shop-line">
              <State name="pressed">
                <Button icon="bold" isPressed onPress={nothing}>
                  {w.bold}
                </Button>
              </State>
              <State name="split">
                <SplitButton moreLabel={w.saveOptions} items={saveItems(w)} onPress={nothing}>
                  {w.save}
                </SplitButton>
              </State>
              <State name="split, in a bar">
                <SplitButton
                  isSlim
                  moreLabel={w.saveOptions}
                  items={saveItems(w)}
                  onPress={nothing}
                >
                  {w.save}
                </SplitButton>
              </State>
              <State name="split, off">
                <SplitButton isOff moreLabel={w.saveOptions} items={saveItems(w)} onPress={nothing}>
                  {w.save}
                </SplitButton>
              </State>
              <State name="split, busy">
                <SplitButton
                  isBusy
                  moreLabel={w.saveOptions}
                  items={saveItems(w)}
                  onPress={nothing}
                >
                  {w.save}
                </SplitButton>
              </State>
            </div>
          </>
        )}
      </OnGrounds>
      <div class="shop-narrow">
        <Button kind="primary" isLarge isWide onPress={nothing}>
          {w.place}
        </Button>
      </div>
    </Section>
  );
}

const saveItems = (w: Words): readonly MenuItem[] => [
  { id: 'save', label: w.savePdf, icon: 'download', keys: 'Ctrl+S', onSelect: nothing },
  { id: 'new', label: w.saveNew, icon: 'extract', onSelect: nothing },
];
const thingItems = (w: Words): readonly MenuItem[] => [
  { id: 'duplicate', label: w.duplicate, icon: 'copy', keys: 'Ctrl+D', onSelect: nothing },
  { id: 'edit', label: w.edit, icon: 'edit', isOff: true, onSelect: nothing },
  { id: 'bold', label: w.bold, icon: 'bold', isChecked: true, onSelect: nothing },
  {
    id: 'delete',
    label: w.delete,
    icon: 'delete',
    keys: 'Delete',
    kind: 'danger',
    startsGroup: true,
    onSelect: nothing,
  },
];

function IconButtons({ w }: Says) {
  return (
    <Section name="Icon buttons" note="44 by 44 px. The name shows under the pointer.">
      <OnGrounds>
        {() => (
          <div class="shop-line">
            <State name="rest">
              <IconButton icon="search" label={w.search} onPress={nothing} />
            </State>
            <State name="hover">
              <IconButton icon="search" label={w.search} data-show="hover" onPress={nothing} />
            </State>
            <State name="focus">
              <IconButton icon="search" label={w.search} data-show="focus" onPress={nothing} />
            </State>
            <State name="pressed">
              <IconButton icon="bold" label={w.bold} isPressed onPress={nothing} />
            </State>
            <State name="off">
              <IconButton icon="redo" label={w.redo} isOff onPress={nothing} />
            </State>
            <State name="busy">
              <IconButton icon="search" label={w.search} isBusy onPress={nothing} />
            </State>
            <State name="count">
              <IconButton icon="comments" label={`${w.comments}, 3`} count={3} onPress={nothing} />
            </State>
            <State name="menu">
              <MenuButton icon="more" label={w.more} items={thingItems(w)} />
            </State>
            <State name="menu, words">
              <MenuButton icon="open" label={w.fileMenu} text={w.file} items={fileItems(w)} />
            </State>
          </div>
        )}
      </OnGrounds>
    </Section>
  );
}

const fileItems = (w: Words): readonly MenuItem[] => [
  { id: 'rename', label: w.rename, icon: 'edit', onSelect: nothing },
  { id: 'open', label: w.openFile, icon: 'folder', onSelect: nothing },
  { id: 'close', label: w.close, icon: 'close', startsGroup: true, onSelect: nothing },
];

function Fields({ w }: Says) {
  const [name, setName] = useState<string>(w.nameValue);
  const [password, setPassword] = useState('correct horse');
  const [link, setLink] = useState<string>(w.linkValue);
  const [size, setSize] = useState(12);
  const [page, setPage] = useState(1);
  return (
    <Section name="Fields">
      <OnGrounds of={['light', 'night']}>
        {() => (
          <div class="shop-fields">
            <Field label={w.name} hint={w.nameHint} value={name} onInput={setName} />
            <Field label={w.name} placeholder={w.name} value="" onInput={nothing} />
            <Field label={w.name} value={name} data-show="focus" onInput={setName} />
            <Field
              kind="password"
              label={w.password}
              showLabel={w.showPassword}
              hideLabel={w.hidePassword}
              autocomplete="new-password"
              value={password}
              onInput={setPassword}
            />
            <Field
              kind="url"
              label={w.link}
              problem={link.includes('.') ? undefined : w.linkProblem}
              value={link}
              onInput={setLink}
            />
            <Field label={w.name} isOff value={name} onInput={nothing} />
            <NumberField
              label={w.size}
              unit="pt"
              min={4}
              max={200}
              value={size}
              onChange={setSize}
            />
            <span class="shop-page">
              <NumberField
                label={w.page}
                labelAt="hidden"
                isNarrow
                min={1}
                max={2}
                value={page}
                onChange={setPage}
              />
              {w.of}
            </span>
          </div>
        )}
      </OnGrounds>
    </Section>
  );
}

function Choices({ w }: Says) {
  const [ink, setInk] = useState<string>('blue');
  const [size, setSize] = useState<'as' | 'small' | 'mail'>('as');
  const [mark, setMark] = useState<'highlight' | 'underline' | 'strike' | 'draw'>('highlight');
  const [isLocked, setIsLocked] = useState(true);
  const [isClean, setIsClean] = useState(false);
  const [password, setPassword] = useState('correct horse');
  return (
    <Section name="Choices">
      <OnGrounds of={['light', 'night', 'floating']}>
        {(lies) => (
          <div class="shop-fields">
            <SegmentedChoice
              label={w.fileSize}
              labelAt="above"
              isWide
              value={size}
              onChange={setSize}
              segments={[
                { value: 'as', label: w.asItIs },
                { value: 'small', label: w.smallerFile },
                { value: 'mail', label: w.email },
              ]}
            />
            <SegmentedChoice
              label={w.mark}
              value={mark}
              onChange={setMark}
              segments={[
                { value: 'highlight', label: w.highlight, icon: 'highlight' },
                { value: 'underline', label: w.underline, icon: 'underline' },
                { value: 'strike', label: w.strike, icon: 'strike' },
                { value: 'draw', label: w.draw, icon: 'draw', isOff: true },
              ]}
            />
            <ColourDots label={w.ink} dots={inksOf(w)} value={ink} onChange={setInk} />
            <ColourDots
              label={w.ink}
              isLabelSeen
              size="sheet"
              dots={inksOf(w)}
              value={ink}
              onChange={setInk}
            />
            {lies !== 'floating' && (
              <>
                <CheckRow label={w.passwordSet} isChecked={isLocked} onChange={setIsLocked}>
                  <Field
                    kind="password"
                    label={w.password}
                    labelAt="hidden"
                    showLabel={w.showPassword}
                    hideLabel={w.hidePassword}
                    value={password}
                    onInput={setPassword}
                  />
                </CheckRow>
                <CheckRow
                  label={w.hidden}
                  hint={w.hiddenHint}
                  isChecked={isClean}
                  onChange={setIsClean}
                />
                <CheckRow label={w.hidden} isOff isChecked={false} onChange={nothing} />
              </>
            )}
          </div>
        )}
      </OnGrounds>
    </Section>
  );
}

/** What is in the sheet for a signature, as in the mockup. */
function SignatureMaker({ w }: Says) {
  const [way, setWay] = useState<'draw' | 'type' | 'image'>('draw');
  const [ink, setInk] = useState<string>('blue');
  const [name, setName] = useState('');
  return (
    <>
      <SegmentedChoice
        label={w.signature}
        isWide
        value={way}
        onChange={setWay}
        segments={[
          { value: 'draw', label: w.draw },
          { value: 'type', label: w.type },
          { value: 'image', label: w.image },
        ]}
      />
      {way === 'type' ? (
        <Field label={w.name} value={name} onInput={setName} />
      ) : (
        <div class="shop-pad">
          <Scribble />
        </div>
      )}
      {way === 'image' && <MenuButton icon="more" label={w.more} items={thingItems(w)} />}
      <div class="shop-between">
        <ColourDots
          label={w.ink}
          isLabelSeen
          size="sheet"
          dots={inksOf(w)}
          value={ink}
          onChange={setInk}
        />
        <Button kind="plain" icon="download" onPress={nothing}>
          {w.saveFile}
        </Button>
      </div>
    </>
  );
}

const Scribble = () => (
  <svg class="shop-scribble" viewBox="0 0 150 52" aria-hidden="true">
    <path d="M6 38c14-5 22-30 30-30s-10 36 0 36 10-18 20-18-2 16 12 16 22-10 34-10 18 5 42 2" />
  </svg>
);

type Opened = 'sheet' | 'drop' | 'either' | 'question' | 'menu';

function Openers({ w }: Says) {
  const [open, setOpen] = useState<Opened>();
  const [at, setAt] = useState({ x: 0, y: 0 });
  const drop = useRef<HTMLButtonElement>(null);
  const either = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(undefined);
  };
  const toggle = (what: Opened) => () => {
    setOpen(open === what ? undefined : what);
  };
  const maker = {
    title: w.signature,
    closeLabel: w.close,
    onClose: close,
    foot: (
      <Button kind="primary" isLarge isWide onPress={close}>
        {w.place}
      </Button>
    ),
  };
  return (
    <Section
      name="What opens"
      note="Escape and a press beside it close it, and the focus goes back. A sheet closes when its head is pulled down."
    >
      <div class="shop-row">
        <div class="shop-line">
          <State name="sheet, for phones">
            <Button data-open="sheet" onPress={toggle('sheet')}>
              {w.signature}
            </Button>
          </State>
          <State name="panel at its button">
            <Button data-open="drop" place={drop} onPress={toggle('drop')}>
              {w.saveOptions}
            </Button>
          </State>
          <State name="either, by the window">
            <Button data-open="either" place={either} onPress={toggle('either')}>
              {w.sign}
            </Button>
          </State>
          <State name="question">
            <Button data-open="question" onPress={toggle('question')}>
              {w.close}
            </Button>
          </State>
          <State name="menu">
            <MenuButton icon="more" label={w.more} items={thingItems(w)} />
          </State>
        </div>
        <div
          class="shop-target"
          data-open="point"
          onContextMenu={(event) => {
            event.preventDefault();
            setAt({ x: event.clientX, y: event.clientY });
            setOpen('menu');
          }}
        >
          <span dir="ltr" lang="en">
            The right mouse button opens a menu here
          </span>
        </div>
      </div>
      {open === 'sheet' && (
        <Sheet {...maker}>
          <SignatureMaker w={w} />
        </Sheet>
      )}
      {open === 'drop' && <SaveDrop w={w} by={drop} onClose={close} />}
      {open === 'either' && (
        <DropOrSheet {...maker} by={either}>
          <SignatureMaker w={w} />
        </DropOrSheet>
      )}
      {open === 'question' && (
        <Question
          title={w.unsaved}
          onClose={close}
          answers={[
            { id: 'keep', label: w.keep, onPress: close },
            { id: 'leave', label: w.leave, kind: 'danger', onPress: close },
          ]}
        >
          {w.unsavedText}
        </Question>
      )}
      {open === 'menu' && <Menu label={w.more} at={at} items={thingItems(w)} onClose={close} />}
    </Section>
  );
}

function SaveDrop({
  w,
  by,
  onClose,
}: Says & { readonly by: { current: HTMLElement | null }; readonly onClose: () => void }) {
  const [isLocked, setIsLocked] = useState(true);
  const [isClean, setIsClean] = useState(false);
  const [password, setPassword] = useState('correct horse');
  const [size, setSize] = useState<'as' | 'small' | 'mail'>('as');
  return (
    <Drop
      title={w.beforeSaving}
      closeLabel={w.close}
      by={by}
      align="end"
      onClose={onClose}
      foot={
        <>
          <Button kind="primary" icon="download" isWide onPress={onClose}>
            {w.savePdf}
          </Button>
          <p class="shop-small">{w.original}</p>
        </>
      }
    >
      <CheckRow label={w.passwordSet} isChecked={isLocked} onChange={setIsLocked}>
        <Field
          kind="password"
          label={w.password}
          labelAt="hidden"
          showLabel={w.showPassword}
          hideLabel={w.hidePassword}
          value={password}
          onInput={setPassword}
        />
      </CheckRow>
      <SegmentedChoice
        label={w.fileSize}
        labelAt="above"
        isWide
        value={size}
        onChange={setSize}
        segments={[
          { value: 'as', label: w.asItIs },
          { value: 'small', label: w.smallerFile },
          { value: 'mail', label: w.email },
        ]}
      />
      <CheckRow label={w.hidden} hint={w.hiddenHint} isChecked={isClean} onChange={setIsClean} />
    </Drop>
  );
}

const toolsOf = (w: Words): readonly ToolChoice[] => [
  { id: 'select', label: w.select, icon: 'select' },
  { id: 'text', label: w.text, icon: 'text', startsGroup: true },
  { id: 'line', label: w.editText, icon: 'editText' },
  { id: 'sign', label: w.sign, icon: 'sign' },
  { id: 'highlight', label: w.highlight, icon: 'highlight' },
  { id: 'draw', label: w.draw, icon: 'draw' },
  { id: 'shape', label: w.shape, icon: 'shape' },
  { id: 'note', label: w.note, icon: 'note' },
  { id: 'stamp', label: w.stamp, icon: 'stamp' },
  { id: 'image', label: w.image, icon: 'image' },
  { id: 'qr', label: w.qr, icon: 'qr' },
];

/** The bars together, as the editor has them: on a wide window, and on a phone. */
function Whole({ w }: Says) {
  const [tool, setTool] = useState('sign');
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState('pages');
  const [isSaving, setIsSaving] = useState(false);
  const save = useRef<HTMLDivElement>(null);
  const [item, setItem] = useState('mark');
  const [mark, setMark] = useState<'highlight' | 'underline' | 'strike' | 'draw'>('highlight');
  const [ink, setInk] = useState<string>('blue');
  return (
    <Section name="Together" note="Made of the parts below. Nothing in it does anything to a file.">
      <div class="shop-frames">
        <div class="shop-wide" data-frame="wide">
          <AppBar label={w.file}>
            <MenuButton icon="open" label={w.fileMenu} text={w.file} items={fileItems(w)} />
            <BarSpace />
            <IconButton
              icon="earlier"
              label={w.previous}
              isOff={page === 1}
              onPress={() => {
                setPage(1);
              }}
            />
            <NumberField
              label={w.page}
              labelAt="hidden"
              isNarrow
              min={1}
              max={2}
              value={page}
              onChange={setPage}
            />
            <span class="shop-nowrap">{w.of}</span>
            <IconButton
              icon="later"
              label={w.next}
              isOff={page === 2}
              onPress={() => {
                setPage(2);
              }}
            />
            <BarLine />
            <IconButton icon="minus" label={w.smaller} onPress={nothing} />
            <MenuButton
              icon="open"
              label={w.zoom}
              text="100%"
              items={[
                {
                  id: 'width',
                  label: w.fitWidth,
                  icon: 'fitWidth',
                  isChecked: true,
                  onSelect: nothing,
                },
                {
                  id: 'page',
                  label: w.fitPage,
                  icon: 'fitPage',
                  isChecked: false,
                  onSelect: nothing,
                },
              ]}
            />
            <IconButton icon="plus" label={w.larger} onPress={nothing} />
            <BarSpace />
            <IconButton icon="search" label={w.search} onPress={nothing} />
            <IconButton icon="undo" label={w.undo} onPress={nothing} />
            <IconButton icon="redo" label={w.redo} isOff onPress={nothing} />
            <IconButton icon="comments" label={`${w.comments}, 3`} count={3} onPress={nothing} />
            <IconButton icon="help" label={w.help} onPress={nothing} />
            <SplitButton
              isSlim
              place={save}
              moreLabel={w.saveOptions}
              isOpen={isSaving}
              onMore={() => {
                setIsSaving(!isSaving);
              }}
              onPress={nothing}
            >
              {w.save}
            </SplitButton>
          </AppBar>
          {isSaving && (
            <SaveDrop
              w={w}
              by={save}
              onClose={() => {
                setIsSaving(false);
              }}
            />
          )}
          <ToolBar
            label={w.tools}
            moreLabel={w.more}
            tools={toolsOf(w)}
            open={tool}
            onOpen={setTool}
            end={
              <Button icon="pages" onPress={nothing}>
                {w.organise}
              </Button>
            }
          />
          <div class="shop-middle">
            <Panel
              side="start"
              title={w.pages}
              open={tab}
              onOpen={setTab}
              tabs={[
                { id: 'pages', label: w.pages, icon: 'pages' },
                { id: 'contents', label: w.contents, icon: 'contents' },
                { id: 'comments', label: w.comments, icon: 'comments' },
              ]}
            >
              <div class="shop-thumb" />
            </Panel>
            <div class="shop-area">
              {tool === 'text' && (
                <OptionsBar label={w.text}>
                  <NumberField
                    label={w.size}
                    labelAt="beside"
                    isNarrow
                    min={4}
                    max={200}
                    value={12}
                    onChange={nothing}
                  />
                  <ColourDots label={w.ink} dots={inksOf(w)} value={ink} onChange={setInk} />
                  <IconButton icon="bold" label={w.bold} isPressed onPress={nothing} />
                </OptionsBar>
              )}
              <div class="shop-paper" />
            </div>
            <Panel side="end" title={w.comments} count={3} closeLabel={w.close} onClose={nothing}>
              <p class="shop-pad-in">{w.note}</p>
            </Panel>
          </div>
        </div>
        <div class="shop-phone" data-frame="phone">
          <AppBar label={w.file}>
            <IconButton icon="earlier" label={w.back} onPress={nothing} />
            <strong class="shop-name">
              <bdi>{w.file}</bdi>
            </strong>
            <IconButton icon="undo" label={w.undo} onPress={nothing} />
            <IconButton icon="redo" label={w.redo} isOff onPress={nothing} />
            <Button kind="primary" isSlim onPress={nothing}>
              {w.save}
            </Button>
          </AppBar>
          <div class="shop-area">
            <div class="shop-paper" />
            <span class="shop-chip">
              <CountChip label={`${w.page} 1 ${w.of}`} onPress={nothing}>
                <bdi>1 / 2</bdi>
              </CountChip>
            </span>
            {item === 'mark' && (
              <OptionsBar
                kind="strip"
                label={w.mark}
                end={
                  <Button
                    kind="plain"
                    onPress={() => {
                      setItem('');
                    }}
                  >
                    {w.done}
                  </Button>
                }
              >
                <SegmentedChoice
                  label={w.mark}
                  value={mark}
                  onChange={setMark}
                  segments={[
                    { value: 'highlight', label: w.highlight, icon: 'highlight' },
                    { value: 'underline', label: w.underline, icon: 'underline' },
                    { value: 'strike', label: w.strike, icon: 'strike' },
                    { value: 'draw', label: w.draw, icon: 'draw' },
                  ]}
                />
                <ColourDots label={w.ink} dots={inksOf(w)} value={ink} onChange={setInk} />
              </OptionsBar>
            )}
          </div>
          <BottomBar label={w.tools}>
            {(
              [
                ['text', w.textShort, 'text'],
                ['sign', w.sign, 'sign'],
                ['mark', w.mark, 'highlight'],
                ['pages', w.pages, 'pages'],
                ['more', w.more, 'more'],
              ] as const
            ).map(([id, label, icon]) => (
              <BottomBarItem
                key={id}
                icon={icon}
                label={label}
                isOpen={item === id}
                onPress={() => {
                  setItem(id);
                }}
              />
            ))}
          </BottomBar>
        </div>
      </div>
    </Section>
  );
}

function OnAPage({ w }: Says) {
  return (
    <Section
      name="A thing on a page"
      note="Drag it, pull a corner, scroll, and make the window narrower: the bar stays beside it and folds into More."
    >
      <ThingOnPage w={w} inks={inksOf(w)} />
    </Section>
  );
}

function Tools({ w }: Says) {
  return (
    <Section name="Tool buttons and chips">
      <OnGrounds of={['light', 'page']}>
        {() => (
          <div class="shop-line">
            <State name="rest">
              <ToolButton icon="sign" label={w.sign} isOpen={false} onPress={nothing} />
            </State>
            <State name="hover">
              <ToolButton
                icon="sign"
                label={w.sign}
                isOpen={false}
                data-show="hover"
                onPress={nothing}
              />
            </State>
            <State name="focus">
              <ToolButton
                icon="sign"
                label={w.sign}
                isOpen={false}
                data-show="focus"
                onPress={nothing}
              />
            </State>
            <State name="in use">
              <ToolButton icon="sign" label={w.sign} isOpen onPress={nothing} />
            </State>
            <State name="off">
              <ToolButton icon="sign" label={w.sign} isOpen={false} isOff onPress={nothing} />
            </State>
            <State name="chip">
              <CountChip>
                <bdi>1 / 2</bdi>
              </CountChip>
            </State>
            <State name="chip, to press">
              <CountChip label={w.page} onPress={nothing}>
                <bdi>12 / 240</bdi>
              </CountChip>
            </State>
          </div>
        )}
      </OnGrounds>
    </Section>
  );
}

function Sentences({ w }: Says) {
  return (
    <Section
      name="Banners and hints"
      note="A hint leaves after 4 seconds or with the first press or key. Here it stays."
    >
      <div class="shop-banners">
        <Banner
          icon="form"
          action={{ label: w.nextField, onPress: nothing }}
          closeLabel={w.close}
          onClose={nothing}
        >
          {w.banner}
        </Banner>
        <Banner icon="warning" kind="warning" closeLabel={w.close} onClose={nothing}>
          {w.warning}
        </Banner>
        <Banner icon="warning" kind="danger">
          {w.danger}
        </Banner>
      </div>
      <p class="shop-hint">
        <span class="part-hint">{w.hint}</span>
      </p>
    </Section>
  );
}

const colours = [
  'night',
  'night-raised',
  'night-pressed',
  'night-line',
  'night-control',
  'night-action',
  'accent',
  'accent-strong',
  'danger',
  'text',
  'text-muted',
  'border',
  'border-control',
  'background',
  'surface',
  'surface-raised',
  'ground',
  'selected',
  'on-selected',
  'track',
  'floating',
] as const;
const shadows = ['tile', 'page', 'floating', 'menu', 'sheet'] as const;
const sizes = ['tool', 'caption', 'small', 'control', 'body', 'large'] as const;
const radii = ['control', 'button', 'bar', 'card', 'sheet'] as const;

function Tokens() {
  return (
    <Section name="Tokens">
      <div dir="ltr" lang="en" class="shop-tokens">
        <ul class="shop-swatches">
          {colours.map((name) => (
            <li key={name}>
              <span style={{ background: `var(--color-${name})` }} />
              {name}
            </li>
          ))}
        </ul>
        <ul class="shop-swatches">
          {radii.map((name) => (
            <li key={name}>
              <span style={{ borderRadius: `var(--radius-${name})` }} />
              {`radius ${name}`}
            </li>
          ))}
          {shadows.map((name) => (
            <li key={name}>
              <span style={{ boxShadow: `var(--shadow-${name})` }} />
              {`shadow ${name}`}
            </li>
          ))}
        </ul>
        {sizes.map((name) => (
          <p
            key={name}
            style={{ fontSize: `var(--text-${name})` }}
          >{`Text ${name}: letter.pdf, page 1 of 2`}</p>
        ))}
      </div>
    </Section>
  );
}

function Icons() {
  return (
    <Section name="Icons">
      <ul class="shop-icons">
        {partIconNames.map((name) => (
          <li key={name} data-part-icon={name}>
            <PartIcon name={name} />
            <span dir="ltr" lang="en">
              {name}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
