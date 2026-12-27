import type { LocalContent } from '../types.ts';

export const deletePages: LocalContent = {
  page: {
    title: 'Excluir páginas de PDF online grátis - remover páginas',
    description:
      'Exclua páginas de um PDF e salve o resto em um arquivo novo. Clique nas que não quer mais ou digite os números. Grátis e sem cadastro.',
    h1: 'Excluir páginas de um PDF',
    intro:
      'Clique nas páginas de que não precisa e receba um PDF novo sem elas. Seu original não muda e nada é enviado.',
    howTo: [
      'Clique nas páginas que quer excluir, ou digite: 2, 4-6.',
      'Clique em Excluir páginas e baixe.',
    ],
    faq: [
      {
        question: 'Dá para recuperar as páginas excluídas?',
        answer:
          'Do arquivo novo, não: elas são removidas, não escondidas. O original continua com elas, então guarde-o para o caso de precisar.',
      },
      {
        question: 'Como removo as páginas em branco?',
        answer:
          'Clique em cada uma. Elas não são detectadas sozinhas, porque uma página que parece vazia pode ter um carimbo ou uma anotação.',
      },
      {
        question: 'Os números impressos nas páginas mudam?',
        answer:
          'Não. O número impresso faz parte da página, então vai haver um salto onde você removeu páginas.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. As páginas são removidas no seu dispositivo, e funciona sem internet depois que o arquivo abre.',
      },
    ],
    goodToKnow: [
      'Marcadores e links que levam a uma página excluída saem com ela.',
      'Precisa sobrar pelo menos uma página.',
      'Se o PDF precisa de senha, o arquivo novo continua com ela. Os limites para imprimir ou copiar não passam para ele.',
      'Funciona bem até cerca de 200 MB e 4.000 páginas em um computador, ou 60 MB em um celular.',
    ],
  },
  name: 'Excluir páginas',
  summary: 'Remove as páginas de que você não precisa.',
  keywords: ['remover páginas pdf', 'apagar páginas', 'deletar', 'eliminar', 'páginas em branco'],
  labels: {
    start: 'Excluir páginas',
    working: 'Excluindo páginas…',
    done: 'Seu PDF está pronto',
    options: {},
  },
  variants: {},
};
