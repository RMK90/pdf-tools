import type { Locale } from '@pdf-tools/i18n/words';

/** Texts of the panel. Not in the catalogues, which every build carries. */
export const diagnosticsText: Readonly<Record<Locale, DiagnosticsText>> = {
  en: {
    title: 'Measurements',
    note: 'For testing only. They stay on this device: take a screenshot to share them.',
    device: 'Memory of the device',
    cores: 'Processor cores',
    transfer: 'Engine: download',
    compile: 'Engine: prepare',
    open: 'Open the files',
    firstThumbnail: 'First page picture',
    work: 'Last piece of work',
    memory: 'Highest engine memory',
    unknown: 'not known',
    gigabytes: 'GB',
    megabytes: 'MB',
    milliseconds: 'ms',
  },
  ar: {
    title: 'القياسات',
    note: 'للاختبار فقط. تبقى على هذا الجهاز، فالتقط صورة للشاشة لمشاركتها.',
    device: 'ذاكرة الجهاز',
    cores: 'أنوية المعالج',
    transfer: 'المحرك: التنزيل',
    compile: 'المحرك: التجهيز',
    open: 'فتح الملفات',
    firstThumbnail: 'أول صورة لصفحة',
    work: 'آخر عملية',
    memory: 'أعلى ذاكرة للمحرك',
    unknown: 'غير معروف',
    gigabytes: 'جيجابايت',
    megabytes: 'ميجابايت',
    milliseconds: 'مللي ثانية',
  },
  es: {
    title: 'Mediciones',
    note: 'Solo para pruebas. No salen de este dispositivo: haz una captura de pantalla para compartirlas.',
    device: 'Memoria del dispositivo',
    cores: 'Núcleos del procesador',
    transfer: 'Motor: descarga',
    compile: 'Motor: preparación',
    open: 'Abrir los archivos',
    firstThumbnail: 'Primera imagen de una página',
    work: 'Último trabajo',
    memory: 'Memoria máxima del motor',
    unknown: 'desconocido',
    gigabytes: 'GB',
    megabytes: 'MB',
    milliseconds: 'ms',
  },
  de: {
    title: 'Messwerte',
    note: 'Nur zum Testen. Sie bleiben auf diesem Gerät: Machen Sie einen Screenshot, um sie weiterzugeben.',
    device: 'Speicher des Geräts',
    cores: 'Prozessorkerne',
    transfer: 'Engine: Download',
    compile: 'Engine: Vorbereitung',
    open: 'Dateien öffnen',
    firstThumbnail: 'Erstes Seitenbild',
    work: 'Letzte Aufgabe',
    memory: 'Höchster Speicher der Engine',
    unknown: 'nicht bekannt',
    gigabytes: 'GB',
    megabytes: 'MB',
    milliseconds: 'ms',
  },
};

export interface DiagnosticsText {
  readonly title: string;
  readonly note: string;
  readonly device: string;
  readonly cores: string;
  readonly transfer: string;
  readonly compile: string;
  readonly open: string;
  readonly firstThumbnail: string;
  readonly work: string;
  readonly memory: string;
  readonly unknown: string;
  readonly gigabytes: string;
  readonly megabytes: string;
  readonly milliseconds: string;
}
