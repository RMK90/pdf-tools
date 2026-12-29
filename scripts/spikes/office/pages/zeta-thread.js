// Runs in the thread of the office itself.
Module.zetajs.then((zetajs) => {
  const { beans, frame } = zetajs.uno.com.sun.star;
  const desktop = frame.Desktop.create(zetajs.getUnoComponentContext());
  const option = (Name, Value) => new beans.PropertyValue({ Name, Value });
  zetajs.mainPort.onmessage = ({ data: { from, to, filter } }) => {
    let answer = 'done';
    let model;
    try {
      model = desktop.loadComponentFromURL(`file://${from}`, '_blank', 0, [option('Hidden', true)]);
      model.storeToURL(`file://${to}`, [option('Overwrite', true), option('FilterName', filter)]);
    } catch (error) {
      try {
        const exception = zetajs.catchUnoException(error);
        answer = `${zetajs.getAnyType(exception)}: ${zetajs.fromAny(exception).Message}`;
      } catch (other) {
        answer = String(other);
      }
    }
    model?.close(false);
    zetajs.mainPort.postMessage(answer);
  };
  zetajs.mainPort.postMessage('ready');
});
