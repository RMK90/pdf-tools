import { countChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const pageNumbers: LocalContent = {
  page: {
    title: 'Numerar páginas de PDF online grátis',
    description:
      'Numere as páginas de um PDF, em cima ou embaixo, como 1, 1 / 9 ou Página 1 de 9. Grátis, sem cadastro e sem enviar seu arquivo a lugar nenhum.',
    h1: 'Numerar as páginas de um PDF',
    intro:
      'Escolha onde os números ficam e como aparecem, e veja na página antes de salvar. Você pode pular a capa e começar por qualquer número. Nada é enviado.',
    howTo: [
      'Escolha a posição e o formato.',
      'Para pular a capa, coloque 2 em “Primeira página numerada”.',
      'Clique em Numerar páginas e baixe.',
    ],
    faq: [
      {
        question: 'Como deixo a capa sem número?',
        answer:
          'Coloque 2 em “Primeira página numerada”. Assim a segunda página recebe o primeiro número.',
      },
      {
        question: 'E se as páginas já tiverem números?',
        answer:
          'Os novos entram por cima e os antigos continuam lá. Eles fazem parte da página e não dá para removê-los aqui.',
      },
      {
        question: 'Um número cobre meu texto. O que faço?',
        answer:
          'Mude para outro canto, diminua a distância até a borda ou use uma letra menor. A prévia mostra como fica.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. Os números são colocados no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Em “1 / 9”, o total é o último número usado. Uma capa sem número não conta.',
      '“Página 1 de 9” também existe em outros idiomas, e há números na escrita árabe (١ ٢ ٣).',
      'Quer numerar vários arquivos em sequência? Use a numeração Bates.',
      'Junte ou organize primeiro e numere por último, para que os números sigam a ordem final.',
      'Os números fazem parte da página, então são impressos e aparecem em qualquer leitor.',
    ],
  },
  name: 'Numerar páginas',
  summary: 'Coloca números nas páginas, no formato que você quiser.',
  keywords: ['número de página', 'numeração', 'paginar', 'paginação', 'contar', 'folhas'],
  labels: {
    start: 'Numerar páginas',
    working: 'Numerando…',
    done: 'Seu PDF está pronto',
    options: {
      position: {
        label: 'Posição',
        choices: {
          'top-left': 'Em cima à esquerda',
          'top-center': 'Em cima no centro',
          'top-right': 'Em cima à direita',
          'bottom-left': 'Embaixo à esquerda',
          'bottom-center': 'Embaixo no centro',
          'bottom-right': 'Embaixo à direita',
        },
      },
      format: { label: 'Formato', choices: { number: '1', of: '1 / 9', ...countChoices } },
      digits: { label: 'Algarismos', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      firstPage: { label: 'Primeira página numerada' },
      start: { label: 'Começar em' },
      margin: { label: 'Distância até a borda em mm' },
      size: { label: 'Tamanho da letra em pontos' },
      bold: { label: 'Negrito' },
    },
  },
  variants: {},
};
