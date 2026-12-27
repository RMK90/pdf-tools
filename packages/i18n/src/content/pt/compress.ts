import type { LocalContent, OptionLabels } from '../types.ts';

/** Options both compression tools have. */
export const extraLabels: Readonly<Record<string, OptionLabels>> = {
  grayscale: { label: 'Passar as imagens para tons de cinza' },
  stripMetadata: { label: 'Remover título, autor e outros metadados' },
};

export const compress: LocalContent = {
  page: {
    title: 'Comprimir PDF grátis - compactar e reduzir o tamanho',
    description:
      'Comprima um PDF para mandar por e-mail ou anexar a um formulário, e escolha quanto reduzir. O texto continua nítido. Grátis e sem cadastro.',
    h1: 'Comprimir um PDF',
    intro:
      'Reduza o tamanho de um PDF encolhendo as imagens. O texto continua nítido e pesquisável, e você compara a primeira página antes de baixar. Nada é enviado.',
    howTo: [
      'Adicione seu PDF.',
      'Escolha um nível. Equilibrada serve para quase tudo.',
      'Clique em Comprimir PDF, compare e baixe.',
    ],
    faq: [
      {
        question: 'Qual nível eu escolho?',
        answer:
          'Equilibrada serve para quase tudo e fica boa na tela (150 dpi). Leve é para imprimir (220 dpi). Para compactar um PDF ao máximo, escolha Forte (100 dpi).',
      },
      {
        question: 'Quanto o arquivo diminui?',
        answer:
          'Depende dele. PDFs escaneados ou com muitas fotos costumam ficar com uma fração do tamanho. Um PDF só de texto quase não muda. Você vê os dois tamanhos antes de baixar.',
      },
      {
        question: 'Dá para reduzir o tamanho de um PDF sem perder qualidade?',
        answer:
          'Texto, links, marcadores e campos não perdem nada. As imagens perdem detalhes: na opção Leve é difícil notar, mesmo no papel.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. Ele é comprimido no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Se o resultado não ficar menor, você recebe o original.',
      'Um arquivo protegido continua com a senha.',
      'Precisa de um tamanho exato, como menos de 200 KB? Use “Comprimir para um tamanho”.',
      'Páginas escaneadas em preto e branco, áreas transparentes e anexos não são alterados.',
      'Comprima uma vez só, a partir do original. Repetir tira qualidade e economiza pouco.',
    ],
  },
  name: 'Comprimir PDF',
  summary: 'Reduz o tamanho de um PDF. O texto continua nítido.',
  keywords: [
    'compactar pdf',
    'reduzir tamanho pdf',
    'diminuir',
    'sem perder qualidade',
    'ao máximo',
    'menor',
    'mais leve',
    'otimizar',
    'e-mail',
  ],
  labels: {
    start: 'Comprimir PDF',
    working: 'Comprimindo…',
    done: 'Seu PDF está pronto',
    options: {
      preset: {
        label: 'Nível de compressão',
        choices: { light: 'Leve', balanced: 'Equilibrada', strong: 'Forte' },
        hints: {
          light: 'As imagens continuam nítidas, também no papel.',
          balanced: 'As imagens ficam boas na tela. Para e-mail e formulários.',
          strong: 'O menor arquivo. As imagens perdem detalhes quando você amplia.',
        },
      },
      ...extraLabels,
    },
  },
  variants: {},
};
