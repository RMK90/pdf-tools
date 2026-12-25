/** Of an address that holds its data itself, "data:image/png;base64,...". */
export function blobOf(address: string): Blob {
  const [head = '', data = ''] = address.split(',', 2);
  const text = atob(data);
  const bytes = new Uint8Array(text.length);
  for (let at = 0; at < text.length; at++) bytes[at] = text.charCodeAt(at);
  return new Blob([bytes], { type: /^data:([^;]+)/.exec(head)?.[1] ?? '' });
}
