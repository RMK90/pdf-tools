import type { LocalContent } from '../types.ts';

export const flatten: LocalContent = {
  page: {
    title: 'Achatar PDF online grátis - fixar campos de formulário',
    description:
      'Achate um PDF para que os campos de formulário e os comentários fiquem fixos na página. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Achatar um PDF',
    intro:
      'Fixe na página os campos de formulário, os comentários e os desenhos. O PDF aparece e é impresso igual em qualquer lugar.',
    howTo: [
      'Escolha campos de formulário, comentários ou os dois.',
      'Clique em Achatar PDF e baixe.',
    ],
    faq: [
      {
        question: 'O que significa achatar um PDF e para que serve?',
        answer:
          'Campos, comentários e carimbos ficam por cima da página. Achatar desenha tudo isso na própria página: a aparência é a mesma, mas ninguém mais preenche, move ou apaga com um clique.',
      },
      {
        question: 'Dá para desfazer?',
        answer:
          'Não. Guarde o original para o caso de querer mudar o formulário ou os comentários depois.',
      },
      {
        question: 'Isso impede que alguém edite o PDF?',
        answer:
          'Na verdade, não. Evita mudanças por descuido, mas um editor de PDF ainda pode alterar a página.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. Ele é achatado no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'O texto das notas fechadas se perde e só fica o ícone. Destaques, desenhos, carimbos e caixas de texto ficam como você vê.',
      'Os links, os marcadores e o texto selecionável continuam. As páginas não viram imagens.',
      'Algumas impressoras e leitores antigos omitem as respostas de um formulário. Achatar evita isso.',
      'Uma assinatura digital deixa de ser válida, porque o arquivo muda. Achate primeiro e assine depois.',
      'Para remover informações para sempre, use “Tarjar um PDF”. Achatar não remove o que está embaixo.',
    ],
  },
  name: 'Achatar PDF',
  summary: 'Fixe na página os campos de formulário e os comentários.',
  keywords: [
    'fixar campos',
    'nivelar',
    'comentários',
    'anotações',
    'imprimir',
    'o que significa achatar pdf',
    'para que serve',
  ],
  labels: {
    start: 'Achatar PDF',
    working: 'Achatando…',
    done: 'Seu PDF está pronto',
    options: {
      what: {
        label: 'O que achatar',
        choices: {
          both: 'Campos e comentários',
          forms: 'Só campos de formulário',
          comments: 'Só comentários e desenhos',
        },
      },
    },
  },
  variants: {},
};
