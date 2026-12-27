/** The button beside the address on the About page, for computers without a mail program. */
const button = document.querySelector<HTMLButtonElement>('button[data-copy]');
const said = document.querySelector<HTMLElement>('[data-copied]');
if (button !== null && said !== null && 'clipboard' in navigator) {
  button.hidden = false;
  button.addEventListener('click', () => {
    navigator.clipboard.writeText(button.dataset['copy'] ?? '').then(
      () => {
        said.textContent = said.dataset['copied'] ?? '';
      },
      // The address stands there to be selected.
      () => undefined,
    );
  });
}
