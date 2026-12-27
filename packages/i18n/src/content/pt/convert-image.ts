import { convertImagePages } from './convert-image-pages.ts';
import type { LocalContent } from '../types.ts';

export const convertImage: LocalContent = {
  page: {
    title: 'Conversor de imagens grátis - JPG, PNG, WebP e mais',
    description:
      'Converta imagens para JPG, PNG ou WebP, uma ou muitas de uma vez. Também lê GIF e BMP. Grátis, sem cadastro e sem enviar suas fotos.',
    h1: 'Converter uma imagem',
    intro:
      'Aqui você pode converter uma imagem em JPG, ou converter uma imagem para PNG ou WebP, ou muitas de uma vez. Tudo acontece no seu navegador, então nada é enviado.',
    howTo: [
      'Adicione imagens, mesmo que sejam de formatos diferentes.',
      'Escolha o formato novo.',
      'Clique em Converter imagens e baixe cada uma ou um ZIP.',
    ],
    faq: [
      {
        question: 'Qual formato eu escolho?',
        answer:
          'JPG para fotos: é leve e aceito em todo lugar. PNG para capturas de tela e logos: é exato e aceita transparência. WebP para sites: costuma ser menor, mas nem todo programa abre.',
      },
      {
        question: 'As imagens perdem qualidade?',
        answer:
          'Em PNG, não. JPG e WebP são salvos com qualidade alta, e você não deve notar diferença.',
      },
      {
        question: 'Converter para PNG tira o fundo?',
        answer:
          'Não. As áreas transparentes continuam assim em PNG e WebP, e ficam brancas em JPG, mas nenhuma nova é criada.',
      },
      {
        question: 'Minhas imagens são enviadas para algum servidor?',
        answer: 'Não. Elas são convertidas no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Lê JPG, JPEG, JFIF, PNG, WebP, GIF e BMP. AVIF e HEIC só funcionam em navegadores que conseguem mostrá-los.',
      'O local e os dados da câmera são removidos. Uma imagem que já está no formato escolhido volta intacta, com os dados dela.',
      'Alguns navegadores não conseguem salvar WebP. Você vê um aviso, e não um arquivo em outro formato.',
      'Quer as imagens em um só documento? Converta para PDF.',
    ],
  },
  name: 'Converter imagens',
  summary: 'Passa imagens para JPG, PNG ou WebP, muitas de uma vez.',
  keywords: [
    'converter imagem em jpg',
    'converter imagem para png',
    'conversor',
    'jpeg',
    'webp',
    'jfif',
    'avif',
    'gif',
    'bmp',
    'mudar formato',
    'foto',
  ],
  labels: {
    start: 'Converter imagens',
    working: 'Convertendo…',
    done: 'Suas imagens estão prontas',
    options: {
      format: {
        label: 'Formato novo',
        choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
        hints: {
          jpg: 'Leve, para fotos. O que é transparente fica branco.',
          png: 'Exato, para desenhos e capturas de tela. Não tira o fundo.',
          webp: 'Costuma ser o mais leve. Nem todo programa abre.',
        },
      },
    },
  },
  variants: convertImagePages,
};
