import type { HomeWords } from './types.ts';

export const home: HomeWords = {
  groups: {
    sign: 'Editar e assinar',
    convert: 'Converter',
    organise: 'Organizar páginas',
    protect: 'Privacidade',
    edit: 'Números e marcas',
    optimise: 'Comprimir',
    images: 'Imagens',
    files: 'Arquivos',
  },
  intro:
    'Edite, converta, assine e proteja PDFs de graça. Sem conta, e seus documentos nunca são compartilhados com terceiros.',
  ticks: {
    device: 'Os arquivos ficam no seu dispositivo',
    tested: 'Testado: não envia nada',
    source: 'Código aberto',
  },
  card: {
    title: 'Abrir um arquivo',
    text: 'Um PDF abre no editor. Com um documento escaneado, uma imagem ou um ZIP, você escolhe o que fazer.',
    uploads: 'Nada é enviado.',
    all: 'Ver todas as ferramentas',
  },
  open: {
    drop: 'Solte em qualquer lugar',
    question: 'O que você quer fazer?',
    another: 'Escolher outro arquivo',
    scan: 'PDF escaneado',
    image: 'Imagem',
    archive: 'Arquivo ZIP',
    files: { one: '{count} arquivo', many: '{count} arquivos', other: '{count} arquivos' },
    unknown: 'Nenhuma outra ferramenta daqui abre este tipo de arquivo.',
    mixed: 'Nenhuma outra ferramenta daqui aceita estes arquivos juntos.',
    empty: 'Este arquivo está vazio.',
    folder: 'Isso é uma pasta. Escolha os arquivos que estão nela.',
    damaged: 'Este arquivo está danificado. Talvez dê para recuperar algumas páginas.',
    tooLarge: 'É grande demais para abrir aqui. O limite é de {limit}.',
    notLoaded: 'Não foi possível abrir o arquivo. Verifique sua conexão e tente de novo.',
    again: 'Em {tools}, você escolhe o arquivo de novo depois que o idioma carregar.',
  },
  measured: {
    title: 'Medido com arquivos públicos',
    how: 'Como testamos',
    word: { figure: 'Mantém o layout', on: 'verificado em 55 arquivos públicos' },
    arabic: {
      figure: '62% → 91%',
      on: 'das palavras copiadas corretamente no Chrome, em uma página de cada um de nove PDFs em árabe',
    },
    hidden: { figure: '14 de 56', on: 'PDFs públicos tinham texto oculto' },
    ocr: { figure: '7 idiomas', on: 'português e mais seis' },
  },
  star: 'Marque uma ferramenta com a estrela para deixá-la no topo.',
  source: { title: 'Código aberto', text: 'Qualquer pessoa pode ler o código.' },
  languages: { title: 'Sete idiomas', text: 'A maioria das ferramentas, em todos os sete.' },
  search: {
    pdfTo: 'Comprimir um PDF para {size}',
    imageTo: 'Reduzir uma imagem para {size}',
    none: 'Nenhum resultado',
    noneText: 'Tente outra palavra, como “juntar” ou “assinar”.',
    found: {
      one: '{count} resultado. Escolha com as setas e abra com Enter.',
      many: '{count} resultados. Escolha com as setas e abra com Enter.',
      other: '{count} resultados. Escolha com as setas e abra com Enter.',
    },
  },
};
