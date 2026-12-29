// Starts ZetaOffice without its helper, whose "data:" script our policy would refuse.
globalThis.engine = {
  start(fonts = []) {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      canvas.id = 'qtcanvas';
      canvas.hidden = true;
      document.body.append(canvas);
      globalThis.Module = {
        canvas,
        uno_scripts: ['/zetajs/source/zeta.js', '/pages/zeta-thread.js'].map(
          (each) => new URL(each, location.href).href,
        ),
        locateFile: (name) => `/zeta/${name}`,
        mainScriptUrlOrBlob: new Blob([`importScripts('${location.origin}/zeta/soffice.js')`], {
          type: 'text/javascript',
        }),
        preRun: [() => writeFonts(fonts)],
        onAbort: (what) => reject(new Error(`abort: ${what}`)),
      };
      const script = document.createElement('script');
      script.src = '/zeta/soffice.js';
      script.onerror = () => reject(new Error('soffice.js did not load'));
      script.onload = () =>
        Module.uno_main.then((port) => {
          this.port = port;
          port.onmessage = ({ data }) => data === 'ready' && resolve();
        }, reject);
      document.body.append(script);
    });
  },
  async convert(name, bytes, filter) {
    const from = `/tmp/in-${name}`;
    FS.writeFile(from, bytes);
    const answer = await new Promise((resolve) => {
      this.port.onmessage = ({ data }) => resolve(data);
      this.port.postMessage({ from, to: '/tmp/out.pdf', filter });
    });
    FS.unlink(from);
    if (answer !== 'done') throw new Error(answer);
    const result = FS.readFile('/tmp/out.pdf').slice();
    FS.unlink('/tmp/out.pdf');
    return result;
  },
  memory: () => Module.HEAPU8.length,
};
function writeFonts(fonts) {
  for (const { filename, data } of fonts)
    FS.writeFile(`/instdir/share/fonts/truetype/${filename}`, data);
}
