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
    intro: `Deixe um PDF com ${size} ou menos, com a melhor qualidade possível. O texto, os links e os marcadores não mudam.`,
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
      'Deixe seu PDF no tamanho que um formulário pede, como 200 KB ou 1 MB, com a melhor qualidade possível. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Comprimir um PDF para um tamanho exato',
    intro:
      'Digite um limite em KB ou MB e receba a melhor qualidade possível. O texto continua nítido e pesquisável.',
    howTo: ['Digite o tamanho máximo, em KB ou MB.', 'Clique em Comprimir PDF, compare e baixe.'],
    faq: [
      {
        question: 'O arquivo fica com o tamanho exato?',
        answer:
          'Ele fica no tamanho que você digitou ou, normalmente, um pouco abaixo. O limite nunca é ultrapassado sem aviso.',
      },
      {
        question: 'Dá para comprimir qualquer PDF para 1 MB?',
        answer:
          'Nem sempre. Se não der, você recebe a menor versão possível e vê o tamanho dela. Tente tons de cinza ou divida o PDF em dois. Transformar cada página em imagem é o último recurso.',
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
  summary: 'Comprima um PDF até o tamanho que você escolher.',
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
