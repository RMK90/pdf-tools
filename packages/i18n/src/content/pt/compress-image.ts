import type { LocalContent } from '../types.ts';

export const compressImage: LocalContent = {
  page: {
    title: 'Comprimir imagem online grátis - reduzir JPG e PNG',
    description:
      'Comprima imagens sem mudar a largura nem a altura. Escolha a qualidade e compare o tamanho dos arquivos antes e depois. Grátis e sem enviar nada.',
    h1: 'Comprimir uma imagem',
    intro:
      'Reduza suas fotos para mandar por e-mail ou colocar em um site. Escolha uma qualidade: o arquivo fica menor e a imagem mantém todos os pixels. Nada é enviado.',
    howTo: [
      'Adicione uma ou várias imagens.',
      'Escolha uma qualidade. Equilibrada é um bom começo.',
      'Clique em Comprimir imagens, compare e baixe.',
    ],
    faq: [
      {
        question: 'Dá para comprimir uma imagem sem perder qualidade?',
        answer:
          'Algo sempre se perde, mas com “Melhor qualidade” é difícil notar. Comece por Equilibrada e olhe rostos, letras e céu. “Menor arquivo” é para prévias e mensagens.',
      },
      {
        question: 'Como deixo uma imagem abaixo de certos KB?',
        answer:
          'Use “Redimensionar uma imagem”. Digite ali o limite e receba a melhor qualidade que cabe.',
      },
      {
        question: 'Por que minha imagem não ficou menor?',
        answer:
          'Provavelmente ela já estava comprimida. Se a versão nova não for menor, você recebe a original.',
      },
      {
        question: 'Minhas imagens são enviadas para algum servidor?',
        answer: 'Não. Elas são comprimidas no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'JPG perde um pouco de detalhe fino. PNG fica com 256 cores e mantém a transparência. Se tiver menos cores, não perde nada.',
      'WebP continua WebP. Os outros formatos viram JPG.',
      'O local, a data e os dados da câmera são removidos, a não ser que você receba a original.',
      'Não comprima um JPG duas vezes. Parta do original com uma qualidade mais baixa.',
      'Para imprimir, escolha “Melhor qualidade” ou mande a original.',
    ],
  },
  name: 'Comprimir imagens',
  summary: 'Reduz o tamanho dos seus arquivos JPG e PNG.',
  keywords: [
    'comprimir imagem sem perder qualidade',
    'comprimir jpg',
    'comprimir png',
    'comprimir foto',
    'compactar',
    'diminuir tamanho',
    'webp',
  ],
  labels: {
    start: 'Comprimir imagens',
    working: 'Comprimindo…',
    done: 'Suas imagens estão prontas',
    options: {
      quality: {
        label: 'Qualidade',
        choices: { high: 'Melhor qualidade', medium: 'Equilibrada', low: 'Menor arquivo' },
        hints: {
          high: 'É difícil distinguir da original.',
          medium: 'Para sites e e-mail.',
          low: 'Podem aparecer marcas. Para prévias e mensagens.',
        },
      },
    },
  },
  variants: {},
};
