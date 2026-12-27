import type { LocalContent } from '../types.ts';

export const merge: LocalContent = {
  page: {
    title: 'Juntar PDF online grátis - unir PDFs em um só arquivo',
    description:
      'Junte arquivos PDF em um só, na ordem que você quiser. Grátis, sem cadastro e sem enviar nada: tudo acontece no seu navegador.',
    h1: 'Juntar arquivos PDF',
    intro:
      'Aqui você pode unir PDF com PDF, quantos quiser, na ordem que preferir. Tudo acontece no seu navegador, então nada é enviado.',
    howTo: [
      'Adicione seus PDFs.',
      'Arraste para colocar na ordem certa.',
      'Clique em Juntar PDF e baixe o resultado.',
    ],
    faq: [
      {
        question: 'Existe limite de arquivos ou de tamanho?',
        answer:
          'Você pode mesclar PDF em qualquer quantidade. O tamanho depende do dispositivo: cerca de 200 MB no total em um computador e 60 MB em um celular.',
      },
      {
        question: 'Meus arquivos são enviados para algum servidor?',
        answer:
          'Não. Eles são unidos no seu dispositivo, e funciona até sem internet depois que a página carrega.',
      },
      {
        question: 'Posso juntar PDFs protegidos com senha?',
        answer: 'Sim, se você souber a senha. O arquivo unido fica sem nenhuma.',
      },
      {
        question: 'Marcadores, links e campos de formulário continuam lá?',
        answer:
          'Sim, assim como os comentários e o tamanho das páginas. As assinaturas digitais não, então assine de novo depois de juntar.',
      },
    ],
    goodToKnow: [
      'Os anexos e as propriedades do documento (título, autor) não passam para o arquivo unido.',
      'Se dois arquivos têm um campo de formulário com o mesmo nome, o segundo ganha outro nome, para que os dois guardem seu valor.',
      'Um arquivo que abre sem senha é unido normalmente, mesmo que tivesse limites para imprimir ou copiar.',
      'Não dá para adicionar mais de 500 MB no total.',
    ],
  },
  name: 'Juntar PDF',
  summary: 'Junta vários PDFs em um só arquivo.',
  keywords: [
    'unir pdf',
    'mesclar pdf',
    'combinar',
    'fundir',
    'agrupar',
    'juntar arquivos',
    'em um só',
    'um único arquivo',
  ],
  labels: { start: 'Juntar PDF', working: 'Juntando…', done: 'Seu PDF está pronto', options: {} },
  variants: {},
};
