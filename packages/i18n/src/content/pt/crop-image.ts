import type { LocalContent } from '../types.ts';
import { idPhotoPages } from './id-photo-pages.ts';

export const cropImage: LocalContent = {
  page: {
    title: 'Recortar imagem online grátis - sob medida ou em círculo',
    description:
      'Recorte uma imagem marcando uma área ou em uma medida exata, em pixels ou centímetros. Também em círculo. Grátis e sem enviar sua foto.',
    h1: 'Recortar uma imagem',
    intro:
      'Marque a parte que você quer, escolha uma forma, como quadrado ou círculo, ou defina uma medida exata, por exemplo 3 × 4 cm. Nada é enviado.',
    howTo: [
      'Marque uma área e arraste os cantos para ajustar.',
      'Ou escolha uma forma ou medida, como Quadrado ou 4 × 6 cm.',
      'Clique em Recortar imagem e baixe.',
    ],
    faq: [
      {
        question: 'Como recorto uma foto 3 × 4?',
        answer:
          'Escolha Centímetros, digite 3 de largura e 4 de altura, e mova a área. A imagem é salva a 300 dpi, então sai nessa medida se você imprimir em tamanho real.',
      },
      {
        question: 'Dá para recortar uma imagem redonda?',
        answer:
          'Sim. Escolha Círculo. Você recebe um PNG com os cantos transparentes, algo que o JPG não aceita.',
      },
      {
        question: 'A foto fica pior depois?',
        answer:
          'Com forma livre ou fixa, não: os pixels que ficam não mudam. Com medida exata, uma área pequena precisa ser ampliada, e um aviso aparece quando isso acontece.',
      },
      {
        question: 'Serve para foto de passaporte?',
        answer:
          'Você recebe a medida que escolheu, nada mais. As regras mudam de país para país, então veja o que pedem.',
      },
      {
        question: 'Minha imagem é enviada para algum servidor?',
        answer: 'Não. Ela é recortada no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'A parte que você tira não está no arquivo novo, nem o local e os dados da câmera. Seu original não muda.',
      'No teclado, Tab leva até a área, as setas a movem e Shift com uma seta muda o tamanho.',
    ],
  },
  name: 'Recortar imagem',
  summary: 'Recorta uma parte, uma medida exata ou um círculo.',
  keywords: [
    'recortar foto',
    'recortar imagem redonda',
    'quadrada',
    '3x4',
    '4x6',
    'cortar',
    'recorte',
  ],
  labels: {
    start: 'Recortar imagem',
    working: 'Recortando…',
    done: 'Sua imagem está pronta',
    options: {
      shape: {
        label: 'Forma e medida',
        choices: {
          free: 'Livre',
          '1x1': 'Quadrado',
          '4x5': '4:5',
          '3x2': '3:2',
          '16x9': '16:9',
          '9x16': '9:16',
          round: 'Círculo',
          '4x6cm': '4 × 6 cm',
          cm: 'Centímetros',
          pixels: 'Pixels',
        },
      },
      widthCm: { label: 'Largura em centímetros' },
      heightCm: { label: 'Altura em centímetros' },
      width: { label: 'Largura em pixels' },
      height: { label: 'Altura em pixels' },
      format: {
        label: 'Formato',
        choices: { same: 'O mesmo da original', jpg: 'JPG', png: 'PNG' },
      },
    },
  },
  variants: idPhotoPages,
};
