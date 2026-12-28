/**
 * The newer way to copy needs a permission from the page around the frame. This one needs only the
 * press of the button. Something has to be selected, but what is copied is the whole text.
 */
export function copyText(text: string, shown: HTMLElement): boolean {
  let isCopied = false;
  const give = (event: ClipboardEvent) => {
    event.clipboardData?.setData('text/plain', text);
    event.preventDefault();
    isCopied = true;
  };
  const selection = getSelection();
  selection?.selectAllChildren(shown);
  document.addEventListener('copy', give, { once: true });
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- see above
  const isDone = document.execCommand('copy');
  document.removeEventListener('copy', give);
  selection?.removeAllRanges();
  return isDone && isCopied;
}
