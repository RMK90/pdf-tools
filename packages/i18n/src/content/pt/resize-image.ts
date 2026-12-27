import { pictureSizes } from './picture-sizes.ts';
import { pictureSizeList, sizeId, type SizeUnit } from '../sizes.ts';
import type { LocalContent, PageContent } from '../types.ts';

function ownText(id: string) {
  const own = pictureSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return own;
}

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const size = `${String(amount)} ${unit}`;
  return {
    title: `Comprimir imagem para ${size} grátis - reduzir uma foto`,
    h1: `Comprimir uma imagem para ${size}`,
    intro: `Deixe uma foto com ${size} ou menos, com a melhor qualidade que cabe. Nada é enviado.`,
    howTo: [
      `Deixe o limite em ${size}. Adicione uma medida em pixels, se precisar.`,
      'Clique em Redimensionar imagem, compare e baixe.',
    ],
    ...ownText(sizeId(amount, unit)),
  };
};

/** An exact size in pixels. The page says nothing about what any authority asks for. */
const inPixels = (width: number, height: number): PageContent => {
  const size = `${String(width)} x ${String(height)}`;
  return {
    title: `Redimensionar imagem para ${size} pixels online grátis`,
    h1: `Redimensionar uma imagem para ${size} pixels`,
    intro: `Receba uma imagem com exatos ${String(width)} pixels de largura e ${String(height)} de altura. Mostre a foto inteira, com espaço em volta, ou preencha a medida e corte os lados. Nada é enviado.`,
    howTo: [
      'Se a forma não combina, mostre a imagem inteira ou preencha a medida.',
      'Clique em Redimensionar imagem, compare e baixe.',
    ],
    ...ownText(`${String(width)}x${String(height)}`),
  };
};

export const resizeImage: LocalContent = {
  page: {
    title: 'Redimensionar imagem online grátis - em pixels ou KB',
    description:
      'Redimensione uma imagem para os pixels exatos, ou reduza o arquivo a um limite em KB para um formulário. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Redimensionar uma imagem',
    intro:
      'Aqui você pode mudar o tamanho de uma imagem em pixels, reduzir o arquivo em KB, ou as duas coisas. Para comprimir, digite o máximo de KB permitido. Nada é enviado.',
    howTo: [
      'Digite uma medida em pixels, um limite em KB ou os dois.',
      'Clique em Redimensionar imagem, compare e baixe.',
    ],
    faq: [
      {
        question: 'Dá para redimensionar uma imagem sem perder qualidade?',
        answer:
          'Ao diminuir em pixels, quase nada se nota. Com um limite em “Tamanho máximo (KB)”, a qualidade do JPG baixa só o necessário, e se não bastar, a imagem também perde pixels.',
      },
      {
        question: 'Pediram pixels exatos. O que digito?',
        answer:
          'Abra o cadeado e digite a largura e a altura. Se a forma não combina, “Mostrar a imagem inteira” coloca espaço branco em volta e “Preencher a medida” corta os lados.',
      },
      {
        question: 'Qualquer imagem pode ficar bem pequena?',
        answer:
          'Quase qualquer uma, mas perdendo detalhe. Se não for possível, você recebe a menor versão e vê o tamanho dela. Escolha JPG, porque o PNG não pode baixar a qualidade.',
      },
      {
        question: 'Minha imagem é enviada para algum servidor?',
        answer: 'Não. Ela é redimensionada no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Aceita JPG, PNG, WebP, GIF e BMP, e também HEIC em navegadores que o mostram, como o Safari. Você recebe um JPG ou um PNG.',
      'O local, a data e os dados da câmera são removidos.',
      'Com pixels exatos e um limite muito baixo ao mesmo tempo, o resultado pode ter menos pixels do que você pediu. Você vê a medida.',
      'Aqui 1 KB são 1000 bytes, então o resultado também cabe onde se contam 1024.',
    ],
  },
  name: 'Redimensionar imagem',
  summary: 'Dá a uma imagem pixels exatos ou um limite, como 100 KB.',
  keywords: [
    'redimensionar imagem sem perder qualidade',
    'mudar tamanho',
    'foto',
    'dimensões',
    'medidas',
    'diminuir imagem',
    'comprimir imagem',
    'jpg',
    'png',
    'KB',
  ],
  labels: {
    start: 'Redimensionar imagem',
    working: 'Redimensionando…',
    done: 'Sua imagem está pronta',
    options: {
      width: { label: 'Largura (pixels)' },
      height: { label: 'Altura (pixels)' },
      kilobytes: { label: 'Tamanho máximo (KB)' },
      fit: {
        label: 'Se a forma não combina',
        choices: { fit: 'Mostrar a imagem inteira', crop: 'Preencher a medida' },
        hints: { fit: 'Coloca espaço em volta.', crop: 'Corta os lados.' },
      },
      format: {
        label: 'Formato',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Leve. O que é transparente fica branco.',
          png: 'Exato, mas o arquivo é maior. Mantém a transparência.',
        },
      },
    },
  },
  variants: {
    ...Object.fromEntries(
      pictureSizeList.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
    ),
    // People in Brazil ask for this size, and in no other language (docs/KEYWORDS.md).
    '70kb': variant(70, 'KB'),
    '480x640': inPixels(480, 640),
  },
};
