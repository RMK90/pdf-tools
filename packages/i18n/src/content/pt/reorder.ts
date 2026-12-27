import type { LocalContent } from '../types.ts';

export const reorder: LocalContent = {
  page: {
    title: 'Organizar PDF online grátis - reordenar as páginas',
    description:
      'Organize as páginas de um PDF arrastando cada uma para o lugar certo, e gire ou exclua as que precisar. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Organizar as páginas de um PDF',
    intro:
      'Arraste as páginas para a nova ordem. Dá para organizar o PDF de uma vez só, porque aqui você também gira e exclui páginas. Nada é enviado.',
    howTo: [
      'Arraste cada página para o lugar dela. No celular, segure a página primeiro.',
      'Gire ou exclua páginas, se precisar.',
      'Clique em Salvar alterações e baixe.',
    ],
    faq: [
      {
        question: 'Como movo várias páginas de uma vez?',
        answer:
          'Selecione todas e arraste uma: as outras vão junto, em ordem. No computador, Shift e clique seleciona um intervalo, e Ctrl e clique (Cmd no Mac) adiciona páginas soltas.',
      },
      {
        question: 'Posso desfazer uma mudança?',
        answer:
          'Sim. Desfazer e Refazer vão passo a passo, e “Voltar à ordem original” leva você ao começo.',
      },
      {
        question: 'Dá para reordenar as páginas pelo teclado?',
        answer:
          'Sim. Vá até uma página com as setas e aperte Alt com uma seta para movê-la. R gira a página, e Delete marca para excluir.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. As páginas são organizadas no seu dispositivo, e funciona sem internet depois que o arquivo abre.',
      },
    ],
    goodToKnow: [
      'Links e marcadores continuam levando à página certa. A lista de marcadores mantém a própria ordem.',
      'Se o PDF precisa de senha, o arquivo novo continua com ela. Os limites para imprimir ou copiar não passam para ele.',
      'Funciona bem até cerca de 200 MB e 4.000 páginas em um computador, ou 60 MB em um celular.',
    ],
  },
  name: 'Organizar páginas',
  summary: 'Arrasta páginas para outra ordem, gira ou exclui.',
  keywords: ['organizar pdf', 'reordenar', 'mover páginas', 'mudar a ordem', 'ordenar'],
  labels: {
    start: 'Salvar alterações',
    working: 'Salvando…',
    done: 'Seu PDF está pronto',
    options: {},
  },
  variants: {},
};
