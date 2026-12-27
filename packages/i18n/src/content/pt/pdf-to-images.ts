import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const howTo: readonly string[] = [
  'Clique nas páginas que você quer, ou deixe todas.',
  'Escolha uma resolução.',
  'Clique em Converter para imagens e baixe.',
];

const variant = (format: string, own: OwnText, line: string): PageContent => ({
  title: `PDF para ${format} online grátis - converter sem cadastro`,
  h1: `Converter PDF para ${format}`,
  intro: `Converta cada página do seu PDF para uma imagem ${format}. ${line} Nada é enviado.`,
  howTo,
  ...own,
});

export const pdfToImages: LocalContent = {
  page: {
    title: 'Converter PDF para imagem grátis - PDF para JPG ou PNG',
    description:
      'Converta as páginas de um PDF para imagens JPG ou PNG, até 300 dpi. Todas ou só as que você escolher. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Converter um PDF para imagens',
    intro:
      'Passe um PDF para imagem em alta qualidade: todas as páginas ou só as que você escolher, em JPG ou PNG. Nada é enviado.',
    howTo: [
      'Escolha as páginas, ou deixe todas.',
      'Escolha JPG ou PNG e uma resolução.',
      'Clique em Converter para imagens e baixe.',
    ],
    faq: [
      {
        question: 'Escolho JPG ou PNG?',
        answer:
          'JPG para fotos e páginas escaneadas: é leve. PNG para texto e desenhos: as bordas ficam limpas, mas o arquivo é maior.',
      },
      {
        question: 'Como converto um PDF para imagem sem perder qualidade?',
        answer:
          'Escolha PNG e 300 dpi, que também servem para imprimir. Com 150 dpi fica nítido em quase todas as telas, e 72 dpi basta para uma olhada rápida.',
      },
      {
        question: 'Dá para tirar as fotos de dentro de um PDF assim?',
        answer:
          'Não. Você recebe uma imagem de cada página inteira, não as fotos soltas que ela contém.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. As imagens são criadas no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Páginas muito grandes, como pôsteres, podem não caber na memória do navegador a 300 dpi. Uma resolução mais baixa ajuda.',
      'O texto de uma imagem não pode ser selecionado nem pesquisado, e os links deixam de funcionar. Guarde o PDF.',
      'As páginas sempre têm fundo branco, também em PNG.',
      'As respostas de um formulário e os comentários de uma página aparecem na imagem dela.',
    ],
  },
  name: 'PDF para imagens',
  summary: 'Salva as páginas de um PDF em JPG ou PNG.',
  keywords: [
    'pdf para jpg',
    'pdf para png',
    'jpeg',
    'foto',
    'exportar',
    'pdf para imagem',
    'sem perder qualidade',
    'alta qualidade',
  ],
  labels: {
    start: 'Converter para imagens',
    working: 'Convertendo…',
    done: 'Suas imagens estão prontas',
    options: {
      format: {
        label: 'Formato',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Leve. Para fotos e páginas escaneadas.',
          png: 'Exato, mas o arquivo é maior.',
        },
      },
      dpi: {
        label: 'Resolução',
        choices: { '72': '72 dpi', '150': '150 dpi', '300': '300 dpi' },
        hints: {
          '72': 'Para uma olhada rápida na tela.',
          '150': 'Nítido em quase todas as telas.',
          '300': 'Para imprimir.',
        },
      },
    },
  },
  variants: {
    jpg: variant('JPG', pdfToPicturesFacts.jpg, 'Um JPG é leve e abre em qualquer lugar.'),
    png: variant('PNG', pdfToPicturesFacts.png, 'PNG mantém nítidos o texto e os desenhos.'),
  },
};
