import './x2t.js';

/**
 * The converter together with the layout code of the editors, as OnlyOffice itself makes a PDF:
 * file, inner format (converter), pages as drawing commands (editor), PDF (converter with fonts).
 * Good for Word files. Not solved here: pictures come out black, because the drawing names them by
 * the address of this page; slides come out empty, and a workbook never becomes ready.
 * The editors come from the packages of Euro-Office, because CryptPad publishes the converter alone.
 */
const SDK = '/euro/sdkjs';
const KINDS = {
  docx: { sdk: 'word', api: 'asc_docs_api', from: 8196 },
  pptx: { sdk: 'slide', api: 'asc_docs_api', from: 8196 },
  xlsx: { sdk: 'cell', api: 'spreadsheet_api', from: 8196 },
};
const script = (address) =>
  new Promise((resolve, reject) => {
    const element = document.createElement('script');
    element.src = new URL(address, location.href).href;
    element.onload = resolve;
    element.onerror = () => reject(new Error(`${address} did not load`));
    document.head.append(element);
  });
// The packages hide the first 32 bytes of each font behind this key.
const KEY = [160, 102, 214, 32, 20, 150, 71, 250, 149, 105, 184, 80, 176, 65, 73, 72];
const alone = globalThis.engine;
let api;
let kind;
let fontsWritten = false;

globalThis.engine = {
  async start() {
    await alone.start();
    this.converter = globalThis.Module;
    const view = document.createElement('div');
    view.id = 'editor_sdk';
    document.body.append(view);
    await script(`${SDK}/common/device_scale.js`);
    await script(`${SDK}/common/AllFonts.js`);
  },
  async open(extension) {
    // One page holds one kind of editor.
    if (kind && kind !== KINDS[extension]) throw new Error('needs a page of its own');
    kind = KINDS[extension];
    if (api) return;
    for (const part of ['jquery/jquery.min', 'socketio/socket.io.min', 'xregexp/xregexp-all-min']) {
      await script(`/euro/web-apps/vendor/${part}.js`);
    }
    await script(`${SDK}/${kind.sdk}/sdk-all-min.js`);
    api = new Asc[kind.api]({ 'id-view': 'editor_sdk', 'id-input': 'input' });
  },
  async convert(name, bytes) {
    const extension = name.split('.').at(-1);
    globalThis.Module = this.converter;
    const inner = await alone.write(name, bytes, 'Editor.bin');
    if (!inner.bytes) throw new Error(`converter: code ${inner.code}`);
    await this.open(extension);
    await new Promise((resolve, reject) => {
      api.asc_registerCallback('asc_onError', (code, level) =>
        reject(new Error(`editor: error ${code}, level ${level}`)),
      );
      // The event for "ready" waits for a server and never comes. Action 2 ends when the fonts are
      // there. Action 3, the pictures, follows only in a file that has some.
      let timer;
      api.asc_registerCallback('asc_onStartAction', (type, id) => id === 3 && clearTimeout(timer));
      api.asc_registerCallback('asc_onEndAction', (type, id) => {
        if (type === 1 && (id === 2 || id === 3)) timer = setTimeout(resolve, 200);
      });
      // The pictures lie beside the inner file; the editor asks for them by address.
      const media = {};
      for (const each of alone.media())
        media[`media/${each.name}`] = URL.createObjectURL(new Blob([each.bytes]));
      AscCommon.g_oDocumentUrls.addUrls(media);
      const info = new Asc.asc_CDocInfo();
      info.put_Id('1');
      info.put_Url('made');
      info.put_Title(name);
      info.put_Format(extension);
      info.put_UserInfo(new Asc.asc_CUserInfo());
      api.asc_setDocInfo(info);
      api.asc_openDocumentFromBytes(inner.bytes);
    });
    // The first call only ends the opening, the second lays the pages out.
    if (kind.sdk === 'word') for (let i = 0; i < 2; i++) api.asc_nativeCalculateFile();
    if (kind.sdk !== 'word') await new Promise((resolve) => setTimeout(resolve, 3000));
    const drawing =
      kind.sdk === 'cell'
        ? api.wb.printSheets(null, api.wb.calcPagesPrint(new Asc.asc_CAdjustPrint()))
            .DocumentRenderer.Memory.data
        : api.WordControl.m_oDrawingDocument.ToRendererPart(true);
    globalThis.Module = this.converter;
    if (!fontsWritten) {
      for (let i = 50; i < 267; i++) {
        const response = await fetch(`/euro/fonts/${String(i).padStart(3, '0')}`);
        if (!response.ok) continue;
        const font = new Uint8Array(await response.arrayBuffer());
        for (let at = 0; at < 32; at++) font[at] ^= KEY[at % 16];
        Module.FS.writeFile(`/working/fonts/${i}.ttf`, font);
      }
      fontsWritten = true;
    }
    const { code, bytes: result } = await alone.write(
      'pages.bin',
      drawing,
      'out.pdf',
      `<m_sFontDir>/working/fonts/</m_sFontDir><m_nFormatFrom>${kind.from}</m_nFormatFrom><m_nFormatTo>513</m_nFormatTo>`,
    );
    if (!result?.length)
      throw new Error(
        `last step: code ${code}, drawing of ${drawing.length} bytes. ${alone.said.slice(-4).join(' | ')}`,
      );
    return result;
  },
  memory: () => alone.memory(),
};
