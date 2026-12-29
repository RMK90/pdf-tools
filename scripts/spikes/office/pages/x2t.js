/**
 * The converter of OnlyOffice alone, without its editors. "convert" asks it for a PDF.
 * "inner" gives its own inner format, which the editors read, and says how large it is.
 */
globalThis.engine = {
  start() {
    return new Promise((resolve, reject) => {
      this.said = [];
      globalThis.Module = {
        noInitialRun: true,
        print: (line) => this.said.push(line),
        printErr: (line) => this.said.push(line),
        onAbort: (what) => reject(new Error(`abort: ${what}`)),
        onRuntimeInitialized: resolve,
      };
      const script = document.createElement('script');
      // It reads its own address, which must be a whole one.
      script.src = new URL('/x2t/x2t.js', location.href).href;
      script.onerror = () => reject(new Error('x2t.js did not load'));
      document.body.append(script);
    });
  },
  media() {
    const names = Module.FS.readdir('/working/media').filter((name) => !name.startsWith('.'));
    return names.map((name) => ({ name, bytes: Module.FS.readFile(`/working/media/${name}`) }));
  },
  async write(name, bytes, target, more = '') {
    const fs = Module.FS;
    for (const folder of ['/working', '/working/media', '/working/fonts', '/working/themes']) {
      if (!fs.analyzePath(folder).exists) fs.mkdir(folder);
    }
    fs.writeFile(`/working/${name}`, bytes);
    fs.writeFile(
      '/working/params.xml',
      `<?xml version="1.0" encoding="utf-8"?><TaskQueueDataConvert xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema"><m_sFileFrom>/working/${name}</m_sFileFrom><m_sThemeDir>/working/themes</m_sThemeDir><m_sFileTo>/working/${target}</m_sFileTo><m_bIsNoBase64>true</m_bIsNoBase64>${more}</TaskQueueDataConvert>`,
    );
    this.said.length = 0;
    const code = Module.ccall('main1', 'number', ['string'], ['/working/params.xml']);
    const there = fs.analyzePath(`/working/${target}`).exists;
    return { code, bytes: there ? fs.readFile(`/working/${target}`).slice() : undefined };
  },
  async convert(name, bytes) {
    const inner = await this.write(name, bytes, 'Editor.bin');
    const { code, bytes: result } = await this.write(
      name,
      bytes,
      'out.pdf',
      '<m_sFontDir>/working/fonts/</m_sFontDir><m_nFormatTo>513</m_nFormatTo>',
    );
    if (!result?.length) {
      throw new Error(
        `no PDF: code ${code}. Inner format: code ${inner.code}, ${inner.bytes?.length ?? 0} bytes, begins "${String.fromCharCode(...(inner.bytes ?? []).slice(0, 14))}". ${this.said.slice(-3).join(' | ')}`,
      );
    }
    return result;
  },
  memory: () => Module.HEAPU8?.length ?? null,
};
