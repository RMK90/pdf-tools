import * as mupdf from 'mupdf';

/**
 * A picture of a document, which goes when it is destroyed. The engine's own "loadImage" takes hold of each picture
 * twice and gives back only one of the two, so all pictures of a file would stay in memory until the engine ends.
 */
export function ownImage(pdf: mupdf.PDFDocument, object: mupdf.PDFObject): mupdf.Image {
  const image = pdf.loadImage(object);
  mupdf.Image._drop(image.pointer);
  return image;
}
