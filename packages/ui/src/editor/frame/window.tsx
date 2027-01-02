import type { Thing } from '@pdf-tools/pdf-core';
import type { Locale } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { EditorFrameProps } from '../../editor-mode.ts';
import { useDroppedFiles } from '../../file-drop.ts';
import { useMedia } from '../../media.ts';
import { Banner } from '../../parts/index.ts';
import { useLanguage } from '../../text.tsx';
import { isRearranged, isTurned } from '../../unchanged.ts';
import type { Says } from '../contract.ts';
import { Finish, type FinishWords } from '../finish.tsx';
import { FinishReport } from '../finish-report.tsx';
import { countOf, finishInput } from '../finish-state.ts';
import { LinesReport } from '../line-report.tsx';
import { isUnfinished } from '../line-state.ts';
import { hasWork, inputOf } from '../parts.ts';
import { openPage, type EditorState } from '../steps.ts';
import { usableName } from './file-menu.tsx';
import { LeaveQuestion, type Leaving } from './leave.tsx';
import type { Outside } from './outside.ts';
import { BeforeSaving, passwordProblem, Refused, SaveButton, Saved, Saving } from './save.tsx';
import { isSaved, isUnsaved, savedNow, type SavedWork } from './saved.ts';
import { NotOpen } from './states.tsx';
import { Work } from './work.tsx';

interface Props extends EditorFrameProps {
  readonly says: Says;
  readonly locale: Locale;
  readonly setup: PageGridSetup;
  readonly words: FinishWords;
  readonly outside: Outside;
}

/** The whole window while a file is open: the file, its work, and what becomes of both. */
export function EditorWindow(props: Props) {
  const { says, locale, setup, words, outside, model, state, edited, onState } = props;
  const { next, accepts, comfortable, told } = props;
  const { t } = useLanguage();
  const isPhone = useMedia('(width < 48rem)');
  const input = useRef<HTMLInputElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const leaves = useRef<(() => boolean) | null>(null);
  const [leaving, setLeaving] = useState<Leaving>();
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [isResultOpen, setIsResultOpen] = useState(true);
  const [given, setGiven] = useState<string>();
  const [notice, setNotice] = useState<ComponentChildren>();
  /** A new password, for every save until the file is closed. Never in the state of the tool. */
  const typed = useRef('');
  const [wrong, setWrong] = useState<string>();
  const [saved, setSaved] = useState<SavedWork>();
  /** What the save that runs now would have saved, and of which pages alone. */
  const running = useRef<{
    readonly work: SavedWork;
    readonly finish: EditorState['finish'];
    readonly isPermanent: boolean;
    readonly only: readonly number[] | undefined;
  }>(undefined);
  /** What was asked for before the save, and goes on once it is there. */
  const after = useRef<Leaving>(undefined);

  const [file] = state.files;
  const { job, pages, adding } = state;
  const isBusy = job.type === 'working';

  const isOpenUnsaved = file?.state.type === 'ready' && isUnsaved(edited, pages, saved);
  const go = (to: Leaving) => {
    setLeaving(undefined);
    if (to === 'home') outside.goHome();
    else if (to === 'other') input.current?.click();
    else model.restart();
  };
  const leave = (to: Leaving) => {
    if (isOpenUnsaved) setLeaving(to);
    else go(to);
  };

  /** Why there is nothing to save, or not yet. */
  const missing = (): string | undefined => {
    if (adding?.isOpening === true) return t('files.opening');
    if (adding?.locked !== undefined) return says('addLocked');
    const openPageOf = edited.parts.line.open?.page;
    if (isUnfinished(edited.parts.line) && pages?.items.some((item) => item.page === openPageOf))
      return says('lineUnfinished');
    const hasAny =
      hasWork(edited.parts) ||
      countOf(edited.finish) > 0 ||
      pages === undefined ||
      isRearranged(pages) ||
      isTurned(pages);
    return hasAny ? undefined : says('needsOne');
  };
  const start = (work: EditorState, only?: readonly number[]) => {
    if (isBusy || pages === undefined) return;
    // Pages that are saved apart are a file of their own, also without any change.
    const problem = only === undefined ? missing() : undefined;
    if (problem !== undefined) {
      setNotice(problem);
      return;
    }
    const { isLocked } = work.finish;
    const password = typed.current;
    const wrongNow = isLocked ? passwordProblem(password) : undefined;
    if (wrongNow !== undefined) {
      setWrong(t(wrongNow));
      setIsSaveOpen(true);
      return;
    }
    const wish = finishInput(work.finish, work.parts);
    const { isPermanent } = work.parts.form;
    running.current = { work: savedNow(work, pages), finish: work.finish, isPermanent, only };
    setNotice(undefined);
    setIsSaveOpen(false);
    setIsResultOpen(true);
    // What is done next is a step of its own, also within the same drag.
    onState((now) => openPage(now, now.page));
    void model.start(
      {},
      {
        ...inputOf(work.parts),
        ...(wish && { finish: wish }),
        ...(isLocked && { newPassword: password }),
        ...(only && { only }),
      },
    );
  };
  const save = (only?: readonly number[]) => {
    // Nothing was done since: the file is there already.
    const made = running.current;
    const isThere = job.type === 'done' && made?.only === undefined && !isOpenUnsaved;
    const isSame =
      made?.finish === edited.finish && made.isPermanent === edited.parts.form.isPermanent;
    if (only === undefined && isThere && isSame && typed.current === '') {
      setIsSaveOpen(false);
      setIsResultOpen(true);
    } else start(edited, only);
  };
  const keep = (kinds: readonly Thing[]) => {
    const { finish } = edited;
    const kept = {
      ...edited,
      finish: { ...finish, kept: [...new Set([...finish.kept, ...kinds])] },
    };
    onState(() => kept);
    start(kept, running.current?.only);
  };

  useEffect(() => {
    if (job.type !== 'done') {
      if (job.type === 'answered' || job.type === 'failed') after.current = undefined;
      return;
    }
    // A file of some pages alone is not the work as a whole.
    if (running.current?.only === undefined) setSaved(running.current?.work);
  }, [job.type]);
  useEffect(() => {
    const to = after.current;
    if (job.type !== 'done' || to === undefined) return undefined;
    after.current = undefined;
    // The download has to begin before its file is let go.
    const timer = setTimeout(() => {
      go(to);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [job.type]);
  /** Another file, or none: nothing of this one stays. */
  useEffect(
    () => () => {
      typed.current = '';
    },
    [],
  );

  /** With the first change after a save, its file is no longer what is there, and is let go. */
  useEffect(() => {
    const made = running.current?.work;
    if (job.type !== 'done' || made === undefined) return;
    if (!isSaved(made, edited, pages)) model.edit();
  }, [job.type, edited.past, pages?.items]);

  const onBack = useRef(() => {});
  onBack.current = () => {
    if (leaving !== undefined) setLeaving(undefined);
    else if (isSaveOpen) setIsSaveOpen(false);
    else if ((job.type === 'done' && isResultOpen) || job.type === 'answered') closeResult();
    else if (leaves.current?.() !== true) leave('close');
  };
  useEffect(
    () =>
      outside.onBack(() => {
        onBack.current();
      }),
    [outside],
  );
  const closeResult = () => {
    setIsResultOpen(false);
    if (job.type === 'answered') model.edit();
  };

  const added = useRef<(files: readonly File[]) => void>(() => undefined);
  const [waiting, setWaiting] = useState<readonly File[]>();
  added.current = (files) => {
    if (files.length === 0 || document.querySelector('[data-takes-files]') !== null) return;
    if (!isOpenUnsaved) model.add(files);
    else {
      setWaiting(files);
      setLeaving('other');
    }
  };
  const [onDropped] = useState(() => (files: readonly File[]) => {
    added.current(files);
  });
  useDroppedFiles(onDropped);

  useEffect(() => {
    if (told !== undefined) setNotice(told.text);
  }, [told]);
  useLayoutEffect(() => {
    if (notice === undefined) return undefined;
    const timer = setTimeout(() => {
      setNotice(undefined);
    }, 6000);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  if (file === undefined) return null;
  const own = file.file.name.replace(/\.pdf$/i, '');
  const onHome = () => {
    leave('home');
  };
  const onOther = () => {
    leave('other');
  };
  const onClose = () => {
    leave('close');
  };
  /** As the result is called, unless it was given another name. */
  const nameOf = (made: string) => given ?? made.replace(/\.pdf$/i, '');
  const openSave = () => {
    setIsSaveOpen(!isSaveOpen);
  };
  const heavy =
    file.file.size > comfortable.bytes || (pages?.shapes.length ?? 0) > comfortable.pages;
  return (
    <>
      {file.state.type !== 'ready' || pages === undefined ? (
        <div class="editor-window">
          <NotOpen
            {...{ says, file, isPhone, onHome, onOther, onClose }}
            isLarge={file.file.size > comfortable.bytes}
            onUnlock={(password) => void model.unlock(file.key, password)}
            onRetry={() => {
              model.retry();
            }}
          />
        </div>
      ) : (
        <Work
          key={file.key}
          {...{ says, locale, setup, model, state, pages, edited, onState, isBusy, leaves }}
          {...{ onHome, onOther, onClose }}
          name={given ?? own}
          onRename={(name) => {
            setGiven(usableName(name, given ?? own));
          }}
          onSave={save}
          saving={
            <SaveButton
              {...{ says, place, isPhone, isBusy }}
              isOpen={isSaveOpen}
              count={countOf(edited.finish)}
              hasWork={missing() === undefined}
              onSave={() => {
                save();
              }}
              onMore={openSave}
            />
          }
        />
      )}
      {isBusy && (
        <Saving
          says={says}
          share={job.share}
          onCancel={() => {
            model.cancel();
          }}
        />
      )}
      {(notice !== undefined || job.type === 'failed') && (
        <div class="editor-notice">
          {job.type === 'failed' ? (
            <Banner
              icon="warning"
              kind="danger"
              action={{
                label: t('tool.retry'),
                onPress: () => {
                  start(edited, running.current?.only);
                },
              }}
              closeLabel={t('viewer.close')}
              onClose={() => {
                model.edit();
              }}
            >
              {t(job.code === 'not-loaded' ? 'tool.notStarted' : `error.${job.code}`)}
            </Banner>
          ) : (
            <Banner
              closeLabel={t('viewer.close')}
              onClose={() => {
                setNotice(undefined);
              }}
            >
              {notice}
            </Banner>
          )}
        </div>
      )}
      {isSaveOpen && (
        <BeforeSaving
          says={says}
          by={place}
          onClose={() => {
            setIsSaveOpen(false);
          }}
          onSave={() => {
            save();
          }}
        >
          {heavy && <p class="warning">{t('files.heavy')}</p>}
          <Finish
            {...{ words, says, typed, wrong }}
            state={edited.finish}
            parts={edited.parts}
            hasForm={state.form?.kind === 'fields'}
            onTyped={() => {
              setWrong(undefined);
            }}
            onChange={(change) => {
              onState((now) => ({ ...now, finish: { ...now.finish, ...change } }));
            }}
            onPermanent={(isPermanent) => {
              onState((now) => ({
                ...now,
                parts: { ...now.parts, form: { ...now.parts.form, isPermanent } },
              }));
            }}
          />
        </BeforeSaving>
      )}
      {job.type === 'done' && isResultOpen && !isSaveOpen && (
        <Saved {...{ says, job, next }} by={place} name={nameOf(job.name)} onClose={closeResult}>
          <Report {...{ props, job }} />
        </Saved>
      )}
      {job.type === 'answered' && (
        <Refused says={says} by={place} onClose={closeResult}>
          {job.report.type === 'finish' ? (
            <FinishReport
              {...{ locale, says }}
              report={job.report}
              kinds={words.kinds}
              onKeep={(job.report.kinds ?? []).length > 0 ? keep : undefined}
            />
          ) : (
            job.report.type === 'lines' && <LinesReport {...{ locale, says }} report={job.report} />
          )}
        </Refused>
      )}
      {leaving !== undefined && (
        <LeaveQuestion
          says={says}
          to={leaving}
          onStay={() => {
            setWaiting(undefined);
            setLeaving(undefined);
          }}
          onLeave={() => {
            if (waiting === undefined) go(leaving);
            else {
              setLeaving(undefined);
              setWaiting(undefined);
              model.add(waiting);
            }
          }}
          onSave={() => {
            // The choice of another file needs a press of its own, and so does one that was dropped.
            if (leaving !== 'other') after.current = leaving;
            setWaiting(undefined);
            setLeaving(undefined);
            save();
          }}
        />
      )}
      <input
        ref={input}
        class="visually-hidden"
        type="file"
        accept={accepts.join()}
        tabIndex={-1}
        aria-hidden="true"
        onChange={({ currentTarget }) => {
          const files = [...(currentTarget.files ?? [])];
          currentTarget.value = '';
          if (files.length > 0) model.add(files);
        }}
      />
    </>
  );
}

/** What was done with the file that was made. */
function Report({
  props: { says, locale, words },
  job,
}: {
  readonly props: Props;
  readonly job: Extract<Props['state']['job'], { type: 'done' }>;
}) {
  const { report } = job;
  if (report === undefined || !('type' in report)) return null;
  if (report.type === 'finish')
    return <FinishReport {...{ report, locale, says }} kinds={words.kinds} onKeep={undefined} />;
  return report.type === 'lines' ? <LinesReport {...{ report, locale, says }} /> : null;
}
