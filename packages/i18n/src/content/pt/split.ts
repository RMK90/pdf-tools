import type { LocalContent } from '../types.ts';

export const split: LocalContent = {
  page: {
    title: 'Dividir PDF online grátis - separar páginas em arquivos',
    description:
      'Divida um PDF em vários arquivos ou em páginas soltas: clique entre duas páginas para cortar, ou defina um tamanho máximo. Grátis e sem cadastro.',
    h1: 'Dividir um PDF',
    intro:
      'Transforme um PDF em vários arquivos, ou salve cada página separada. Corte entre duas páginas, a cada tantas páginas, por tamanho ou por marcadores.',
    howTo: [
      'Clique entre duas páginas para cortar, ou escolha outra forma de dividir.',
      'Clique em “Descartar” ao lado dos arquivos de que não precisa.',
      'Clique em Dividir PDF e baixe os arquivos ou um ZIP.',
    ],
    faq: [
      {
        question: 'Dá para dividir um PDF por tamanho, para mandar por e-mail?',
        answer:
          'Sim. Escolha “Por tamanho de arquivo” e digite um máximo, como 10 MB. Cada arquivo recebe todas as páginas que cabem, em ordem.',
      },
      {
        question: 'Posso reunir páginas soltas em um arquivo?',
        answer:
          'Sim. Escolha “Escolher as páginas de cada arquivo” e clique nelas, ou digite: 1-3, 8. Ali você também muda a ordem dos arquivos.',
      },
      {
        question: 'Dá para dividir um PDF em dois, por páginas ou por capítulos?',
        answer:
          'Sim. Um corte divide em dois. Para separar um PDF por páginas, escolha “Um arquivo por página”. “Por marcadores” corta em cada marcador do primeiro nível, se houver. Depois você pode mudar os cortes.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. Ele é dividido no seu dispositivo, e continua funcionando sem internet depois de aberto.',
      },
    ],
    goodToKnow: [
      'Links e marcadores para páginas que foram para outro arquivo são removidos. Comentários e campos continuam na página deles.',
      'Ao escolher as páginas de cada arquivo, Shift e clique adiciona um intervalo; Ctrl e clique (Cmd no Mac) começa um arquivo novo.',
      'Uma página acima do limite vai para um arquivo só dela. Se ficar grande demais, comprima o PDF antes.',
      'Se o PDF precisa de senha, cada arquivo novo continua com ela.',
      'Funciona bem até cerca de 200 MB e 4.000 páginas em um computador, ou 60 MB em um celular.',
    ],
  },
  name: 'Dividir PDF',
  summary: 'Divida um PDF em vários arquivos.',
  keywords: [
    'separar pdf por páginas',
    'cortar',
    'partir',
    'desmembrar',
    'vários arquivos',
    'dividir pdf em dois',
    'dividir pdf por tamanho',
    'capítulos',
  ],
  labels: {
    start: 'Dividir PDF',
    working: 'Dividindo…',
    done: 'Seus PDFs estão prontos',
    options: {},
  },
  variants: {},
};
