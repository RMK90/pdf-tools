import type { LocalContent } from '../types.ts';

export const bates: LocalContent = {
  page: {
    title: 'Numeração Bates para PDF online grátis',
    description:
      'Adicione numeração Bates a um ou vários PDFs de uma vez. Os números seguem de um arquivo para o outro, com seu próprio prefixo. Grátis.',
    h1: 'Adicionar numeração Bates a vários PDFs',
    intro:
      'Dê a cada página um número só dela, como ABC-000123, ao longo de vários PDFs. A lista mostra o primeiro e o último de cada arquivo antes de começar. Nada é enviado.',
    howTo: [
      'Adicione seus arquivos e arraste para colocar em ordem.',
      'Defina o texto, o primeiro número e a quantidade de algarismos.',
      'Clique em Adicionar numeração Bates e baixe.',
    ],
    faq: [
      {
        question: 'O que é a numeração Bates?',
        answer:
          'Uma numeração contínua para um conjunto de documentos, de modo que “ABC-000123” é uma única página. É usada por escritórios de advocacia, auditorias e arquivos.',
      },
      {
        question: 'Como continuo uma série anterior?',
        answer:
          'Digite o número seguinte como primeiro número, com o mesmo texto e a mesma quantidade de algarismos.',
      },
      {
        question: 'Recebo um PDF ou vários?',
        answer:
          'Tantos quantos você adicionou, um a um ou em um ZIP. Se quiser um só, junte os arquivos antes.',
      },
      {
        question: 'Meus arquivos são enviados para algum servidor?',
        answer: 'Não. Eles são numerados no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Os números seguem a ordem da lista. Se você move um arquivo, o intervalo dele muda na hora.',
      'Depois de 999 com três algarismos vem 1000. Escolha bastantes desde o começo, para que arquivos e listas fiquem em ordem.',
      'Os números são texto pesquisável, então um editor de PDF pode mudá-los. Proteja os arquivos se isso importa.',
      'Texto e número juntos identificam uma única página, então nunca repita um intervalo.',
    ],
  },
  name: 'Numeração Bates',
  summary: 'Numera vários PDFs em uma única série.',
  keywords: ['carimbo bates', 'vários pdfs', 'jurídico', 'processo', 'autos', 'série', 'numerar'],
  labels: {
    start: 'Adicionar numeração Bates',
    working: 'Adicionando a numeração…',
    done: 'Seus PDFs estão prontos',
    options: {
      prefix: { label: 'Texto antes do número' },
      start: { label: 'Primeiro número' },
      length: { label: 'Quantidade de algarismos, com zeros na frente' },
      suffix: { label: 'Texto depois do número' },
      position: {
        label: 'Posição',
        choices: {
          'bottom-right': 'Embaixo à direita',
          'bottom-center': 'Embaixo no centro',
          'bottom-left': 'Embaixo à esquerda',
          'top-right': 'Em cima à direita',
          'top-center': 'Em cima no centro',
          'top-left': 'Em cima à esquerda',
        },
      },
      digits: { label: 'Algarismos', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distância até a borda em mm' },
      size: { label: 'Tamanho da letra em pontos' },
      bold: { label: 'Negrito' },
    },
  },
  variants: {},
};
