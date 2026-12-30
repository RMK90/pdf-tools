import type { LocalContent } from '../types.ts';

export const redact: LocalContent = {
  page: {
    title: 'Tarjar PDF online grátis - ocultar texto para sempre',
    description:
      'Tarje textos, nomes e imagens de um PDF. O que fica debaixo de uma tarja é removido do arquivo, não só coberto. Grátis e sem enviar nada.',
    h1: 'Tarjar um PDF',
    intro:
      'Desenhe tarjas sobre o que ninguém deve ler. Tudo o que está embaixo é removido, não só coberto, e o resultado é conferido antes de chegar a você.',
    howTo: [
      'Desenhe tarjas sobre o que quer remover, um pouco mais largas que as palavras.',
      'Clique em Tarjar PDF e confira as páginas e as palavras repetidas.',
      'Baixe o resultado e guarde o original em um lugar privado.',
    ],
    faq: [
      {
        question: 'O texto é mesmo removido do PDF?',
        answer:
          'Sim. Para ocultar texto em um PDF, muitos programas só o cobrem. Aqui ele é removido, e se algo sobrar debaixo de uma tarja, nenhum arquivo é criado.',
      },
      {
        question: 'O mesmo nome é removido em outras páginas?',
        answer:
          'Só o que você marcar. Depois você vê onde mais essas palavras aparecem e pode marcá-las. A busca não inclui imagens nem outras formas de escrever.',
        next: {
          text: 'Para procurar texto debaixo de retângulos, comentários e anexos: {page}',
          tool: 'inspect',
        },
      },
      {
        question: 'Alguém pode adivinhar o que havia ali?',
        answer:
          'Às vezes. O comprimento de uma tarja dá uma pista do tamanho da palavra. Desenhe mais larga, ou sobre a linha inteira.',
      },
      {
        question: 'Funciona com páginas escaneadas?',
        answer:
          'Sim. Essa parte da imagem é apagada, e também o texto pesquisável embaixo dela. Procure você as repetições em outras páginas.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. As tarjas são aplicadas no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Marcadores, anexos, scripts, propriedades e tags para leitores de tela também são sempre removidos, porque podem conter as mesmas palavras. O PDF fica menos acessível.',
      'As assinaturas digitais são removidas. Um campo de formulário que encosta em uma tarja é removido inteiro, em todo lugar onde o valor dele aparece.',
      'Tarjar um documento PDF deve remover o texto: tente selecionar o que está debaixo de uma tarja, e você não vai conseguir.',
      'Se algo não pode ser removido com segurança, o arquivo não é criado. Converta as páginas para imagens, crie um PDF com elas e tarje esse.',
    ],
  },
  name: 'Tarjar PDF',
  summary: 'Remova texto e imagens de um PDF para sempre.',
  keywords: [
    'tarjar documento pdf',
    'ocultar texto pdf',
    'tarja preta',
    'censurar',
    'apagar texto',
    'anonimizar',
    'LGPD',
    'nomes',
  ],
  labels: {
    start: 'Tarjar PDF',
    working: 'Removendo e conferindo…',
    done: 'PDF tarjado. Confira cada página antes de baixar.',
    options: {
      colour: { label: 'Cor das tarjas', choices: { black: 'Preto', white: 'Branco' } },
    },
  },
  variants: {},
};
