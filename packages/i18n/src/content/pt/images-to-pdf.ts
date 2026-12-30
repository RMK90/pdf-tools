import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  'Arraste as imagens para colocar em ordem.',
  'Escolha um tamanho de página e uma margem.',
  'Clique em Criar PDF e baixe.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `${format} para PDF online grátis - converter sem cadastro`,
  h1: `Converter ${format} para PDF`,
  intro: `Converta uma ou várias imagens ${format} para um PDF, uma por página. ${line}`,
  howTo,
  ...own,
});

export const imagesToPdf: LocalContent = {
  page: {
    title: 'Converter imagem para PDF grátis - JPG, PNG e WebP',
    description:
      'Converta imagens JPG, PNG e WebP para um PDF, uma por página e na ordem que você quiser. Grátis, sem cadastro e sem enviar suas fotos.',
    h1: 'Converter imagens para PDF',
    intro:
      'Reúna várias imagens em um só PDF, uma por página. As fotos mantêm a qualidade e ficam na posição certa.',
    howTo,
    faq: [
      {
        question: 'Quais formatos de imagem servem?',
        answer:
          'JPG, PNG, WebP, GIF e BMP. As fotos HEIC de um iPhone funcionam em navegadores que as mostram, como o Safari. Nos outros, salve antes como JPG.',
      },
      {
        question: 'Minhas fotos perdem qualidade?',
        answer:
          'JPG e PNG, não: cada pixel é mantido. WebP e HEIC são salvos de novo com qualidade alta, e você não deve notar diferença.',
      },
      {
        question: 'Posso colocar várias imagens em uma página?',
        answer: 'Não. Cada imagem vai em uma página própria, na ordem da lista.',
      },
      {
        question: 'Minhas imagens são enviadas para algum servidor?',
        answer: 'Não. O PDF é criado no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'O local, a data e os dados da câmera de uma foto não são salvos no PDF.',
      'As áreas transparentes continuam assim, e de um GIF animado só se usa o primeiro quadro.',
      'Fotos WebP e HEIC muito grandes podem perder um pouco de resolução em um celular.',
      'O PDF tem mais ou menos o tamanho das imagens somadas. Comprima depois se um formulário tiver limite.',
    ],
  },
  name: 'Imagens para PDF',
  summary: 'Junte várias imagens em um só PDF.',
  keywords: [
    'jpg para pdf',
    'jpeg',
    'png',
    'webp',
    'foto para pdf',
    'fotos',
    'escanear',
    'transformar em pdf',
    'imagem para pdf',
  ],
  labels: {
    start: 'Criar PDF',
    working: 'Criando seu PDF…',
    done: 'Seu PDF está pronto',
    options: {
      page: {
        label: 'Tamanho da página',
        choices: { image: 'Como a imagem', a4: 'A4', letter: 'Carta' },
      },
      orientation: {
        label: 'Orientação',
        choices: { auto: 'Conforme a imagem', portrait: 'Vertical', landscape: 'Horizontal' },
      },
      margin: {
        label: 'Margem',
        choices: { none: 'Sem margem', small: 'Pequena', large: 'Grande' },
      },
    },
  },
  variants: {
    jpg: variant(
      'JPG',
      picturesToPdfFacts.jpg,
      'As fotos são adicionadas sem mudanças nem perda de qualidade.',
    ),
    png: variant(
      'PNG',
      picturesToPdfFacts.png,
      'Todos os pixels são mantidos, e a transparência também.',
    ),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      'Útil para imagens salvas de um site, que muitos programas não abrem.',
    ),
  },
};
