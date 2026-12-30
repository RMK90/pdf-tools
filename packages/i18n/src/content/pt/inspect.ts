import type { LocalContent } from '../types.ts';

export const inspect: LocalContent = {
  page: {
    title: 'Ver metadados e dados ocultos de um PDF - online grátis',
    description:
      'Veja quais metadados, comentários, texto oculto, anexos e scripts um PDF contém, e remova antes de compartilhar. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Ver e remover os dados ocultos de um PDF',
    intro:
      'Descubra o que um PDF contém além das páginas: metadados, comentários, texto oculto, anexos e scripts. Depois, salve uma cópia sem eles.',
    howTo: [
      'Escolha um PDF e leia o relatório.',
      'Desmarque o que quer manter e clique em Salvar cópia limpa.',
    ],
    faq: [
      {
        question: 'As palavras debaixo de um retângulo preto continuam no arquivo?',
        answer:
          'Dá para conferir aqui. Se o arquivo ainda tiver palavras debaixo de um retângulo ou de uma imagem, o relatório mostra quais são. Ele não encontra palavras dentro de imagens nem cobertas só em parte.',
        next: {
          text: 'Para remover palavras para sempre, e não só cobrir: {page}',
          tool: 'redact',
        },
      },
      {
        question: 'O que não dá para encontrar?',
        answer:
          'Palavras dentro de imagens, o conteúdo dos anexos, palavras cobertas só em parte e imagens debaixo de um retângulo. O relatório diz o que foi procurado. Pode haver outras coisas.',
      },
      {
        question: 'Serve para verificar se um PDF tem vírus?',
        answer:
          'Não, isto não é uma verificação de vírus. Mostra o que um arquivo contém e pode fazer, como scripts e links, mas não se causam danos. Nada sai do seu dispositivo.',
      },
      {
        question: 'Como removo nomes que todos podem ver?',
        answer: 'Esta ferramenta não mexe nas palavras visíveis.',
        next: { text: 'Para removê-las para sempre: {page}', tool: 'redact' },
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. Ele é lido no seu dispositivo, e o relatório também não sai dele.',
      },
    ],
    goodToKnow: [
      'O texto oculto pode ser branco, estar debaixo de uma forma, fora da página ou em uma camada oculta. Clique nas palavras do relatório para ver o lugar.',
      'As páginas ficam iguais, menos onde saíram comentários, respostas ou texto claro. Se outra coisa fosse mudar, o arquivo não é criado.',
      'Os marcadores e as tags para leitores de tela são mantidos. Eles podem repetir palavras das páginas.',
      'Links, respostas de formulários e o texto pesquisável de páginas escaneadas são mantidos se você não os marcar.',
      'A assinatura digital é sempre removida, porque a cópia já não é o arquivo assinado.',
    ],
  },
  name: 'Ver dados ocultos',
  summary: 'Encontre e remova os dados ocultos de um PDF.',
  keywords: [
    'ver metadados pdf',
    'metadados',
    'dados ocultos',
    'texto oculto',
    'camadas',
    'comentários',
    'anexos',
    'limpar pdf',
    'LGPD',
  ],
  labels: {
    start: 'Salvar cópia limpa',
    working: 'Removendo e conferindo…',
    done: 'Sua cópia está pronta',
    options: {
      'covered-text': { label: 'Texto debaixo de um retângulo ou imagem' },
      'hidden-text': { label: 'Texto oculto' },
      'scan-text': { label: 'Texto pesquisável de páginas escaneadas' },
      'hidden-layers': { label: 'Camadas ocultas' },
      comments: { label: 'Comentários' },
      properties: { label: 'Propriedades' },
      attachments: { label: 'Anexos' },
      scripts: { label: 'Scripts' },
      launch: { label: 'Abrir outros programas' },
      submit: { label: 'Enviar dados do formulário' },
      'web-links': { label: 'Links da web' },
      thumbnails: { label: 'Miniaturas' },
      'private-notes': { label: 'Dados deixados por programas' },
      answers: { label: 'Respostas em campos de formulário' },
      'faint-text': { label: 'Texto muito claro' },
      'tiny-text': { label: 'Texto muito pequeno' },
    },
  },
  variants: {},
};
