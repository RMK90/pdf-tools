import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
import { documentSizes, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const size = `${String(amount)} ${unit}`;
  const own = compressSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return {
    title: `Comprimir PDF para ${size} online grátis`,
    h1: `Comprimir um PDF para ${size}`,
    intro: `Precisa de um PDF com ${size} ou menos? Você recebe a melhor qualidade que cabe. O texto, os links e os marcadores não mudam, e nada é enviado.`,
    howTo: [
      `Deixe o tamanho em ${size} ou digite outro.`,
      'Clique em Comprimir PDF, compare e baixe.',
    ],
    ...own,
  };
};

export const compressToSize: LocalContent = {
  page: {
    title: 'Comprimir PDF para um tamanho exato - de 100 KB a 10 MB',
    description:
      'Deixe seu PDF no tamanho que um formulário pede, como 200 KB ou 1 MB. Você recebe a melhor qualidade que cabe. Grátis e sem cadastro.',
    h1: 'Comprimir um PDF para um tamanho exato',
    intro:
      'Pediram para comprimir um PDF para 1 MB, ou outro tamanho? Digite o limite em KB ou MB e receba a melhor qualidade que cabe. O texto continua sendo texto, e nada é enviado.',
    howTo: ['Digite o tamanho máximo, em KB ou MB.', 'Clique em Comprimir PDF, compare e baixe.'],
    faq: [
      {
        question: 'Recebo o tamanho exato?',
        answer:
          'Você recebe um arquivo igual ou menor que o tamanho digitado, normalmente um pouco menor. O limite nunca é ultrapassado sem aviso.',
      },
      {
        question: 'E se meu PDF não puder ficar tão pequeno?',
        answer:
          'Você recebe a menor versão possível e vê o tamanho dela. Tente tons de cinza ou divida o PDF em dois. Transformar cada página em imagem é o último recurso.',
      },
      {
        question: '1 MB são 1000 ou 1024 KB?',
        answer:
          'Aqui, 1 KB são 1000 bytes e 1 MB são 1000 KB. Sites que contam 1024 aceitam um pouco mais, então seu arquivo também cabe lá.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. Todas as versões são criadas e medidas no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'São criadas até cinco versões, e você recebe a melhor que cabe. Se seu arquivo já cabe, as imagens não são alteradas.',
      'As imagens baixam no máximo até 72 dpi. Texto, fontes e desenhos não encolhem, então alguns arquivos não podem ficar muito pequenos.',
      'Transformar as páginas em imagens tira links, comentários e campos, e o texto não pode mais ser selecionado nem pesquisado.',
      'Um arquivo protegido continua com a senha.',
    ],
  },
  name: 'Comprimir para um tamanho',
  summary: 'Deixa um PDF abaixo de um limite, como 200 KB ou 1 MB.',
  keywords: [
    'reduzir para',
    'limite',
    'tamanho exato',
    'tamanho máximo',
    '100 KB',
    '200 KB',
    '300 KB',
    '500 KB',
    '1 MB',
    '2 MB',
    '3 MB',
    '5 MB',
    '10 MB',
    'kilobytes',
    'megabytes',
    'mais leve',
  ],
  labels: {
    start: 'Comprimir PDF',
    working: 'Comprimindo…',
    done: 'Seu PDF está pronto',
    options: {
      target: { label: 'Tamanho máximo' },
      unit: { label: 'Unidade', choices: { kb: 'KB', mb: 'MB' } },
      ...extraLabels,
    },
  },
  variants: Object.fromEntries(
    documentSizes.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
  ),
};
