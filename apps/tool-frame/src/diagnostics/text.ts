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
  it: {
    title: 'Misurazioni',
    note: 'Solo per le prove. Restano su questo dispositivo: fai una cattura dello schermo per condividerle.',
    device: 'Memoria del dispositivo',
    cores: 'Core del processore',
    transfer: 'Motore: download',
    compile: 'Motore: preparazione',
    open: 'Apertura dei file',
    firstThumbnail: 'Prima immagine di una pagina',
    work: 'Ultimo lavoro',
    memory: 'Memoria massima del motore',
    unknown: 'sconosciuto',
    gigabytes: 'GB',
    megabytes: 'MB',
    milliseconds: 'ms',
  },
  pt: {
    title: 'Medições',
    note: 'Só para testes. Elas não saem deste dispositivo: faça uma captura de tela para compartilhar.',
    device: 'Memória do dispositivo',
    cores: 'Núcleos do processador',
    transfer: 'Motor: download',
    compile: 'Motor: preparação',
    open: 'Abrir os arquivos',
    firstThumbnail: 'Primeira imagem de uma página',
    work: 'Último trabalho',
    memory: 'Memória máxima do motor',
    unknown: 'desconhecido',
    gigabytes: 'GB',
    megabytes: 'MB',
    milliseconds: 'ms',
  },
  fr: {
    title: 'Mesures',
    note: "Pour les essais seulement. Elles ne quittent pas cet appareil : faites une capture d'écran pour les partager.",
    device: "Mémoire de l'appareil",
    cores: 'Cœurs du processeur',
    transfer: 'Moteur : téléchargement',
    compile: 'Moteur : préparation',
    open: 'Ouverture des fichiers',
    firstThumbnail: "Première image d'une page",
    work: 'Dernier travail',
    memory: 'Mémoire maximale du moteur',
    unknown: 'inconnu',
    gigabytes: 'Go',
    megabytes: 'Mo',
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
