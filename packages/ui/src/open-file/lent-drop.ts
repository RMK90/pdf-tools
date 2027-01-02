import { useEffect, useState } from 'preact/hooks';

/**
 * In milliseconds without a word of a drag. Firefox speaks up every 350, and Safari never says that one element
 * was left for another, so the end of a drag can only be told by the silence.
 */
const SILENCE = 700;

/**
 * Files that are dropped or pasted anywhere in the frame. The page around it lends the frame the whole window while
 * a file is held over it, and the focus while a key for pasting is down, and has to hear when that is over:
 * "onDone". Says whether files are over the frame.
 */
export function useLentDrop(
  onFiles: (files: readonly File[], hasFolder: boolean) => void,
  onDone: () => void,
): boolean {
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    let timer = 0;
    let isHeld = false;
    const end = () => {
      clearTimeout(timer);
      isHeld = false;
      setIsOver(false);
      onDone();
    };
    const onDrag = (event: DragEvent) => {
      // Without this, the browser would open the dropped file in place of the page.
      event.preventDefault();
      if (event.dataTransfer?.types.includes('Files') !== true) return;
      isHeld = true;
      setIsOver(true);
      clearTimeout(timer);
      timer = window.setTimeout(end, SILENCE);
    };
    const onDragLeave = ({ clientX: x, clientY: y, relatedTarget }: DragEvent) => {
      const isOutside = x <= 0 || y <= 0 || x >= innerWidth || y >= innerHeight;
      if (relatedTarget === null && isOutside) end();
    };
    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      const items = [...(event.dataTransfer?.items ?? [])];
      const hasFolder = items.some((item) => item.webkitGetAsEntry()?.isDirectory === true);
      const files = [...(event.dataTransfer?.files ?? [])];
      end();
      if (files.length > 0 || hasFolder) onFiles(files, hasFolder);
    };
    // The window was lent just now. If the drag has left it already, nothing else would say so here.
    const onResize = () => {
      clearTimeout(timer);
      timer = window.setTimeout(end, 2 * SILENCE);
    };
    // No drag sends these. So one was given up, such as with the Escape key.
    const onMove = () => {
      if (isHeld) end();
    };
    const onPaste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      if (files.length === 0) return;
      event.preventDefault();
      onFiles(files, false);
    };
    const onKeyUp = ({ key }: KeyboardEvent) => {
      if (key === 'Control' || key === 'Meta') onDone();
    };
    document.addEventListener('dragenter', onDrag);
    document.addEventListener('dragover', onDrag);
    document.addEventListener('dragleave', onDragLeave);
    document.addEventListener('drop', onDrop);
    addEventListener('resize', onResize);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('paste', onPaste);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('dragenter', onDrag);
      document.removeEventListener('dragover', onDrag);
      document.removeEventListener('dragleave', onDragLeave);
      document.removeEventListener('drop', onDrop);
      removeEventListener('resize', onResize);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('keyup', onKeyUp);
    };
  }, [onFiles, onDone]);
  return isOver;
}
