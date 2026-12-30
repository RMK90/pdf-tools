import type { LocalContent } from '../types.ts';

export const addText: LocalContent = {
  page: {
    title: 'Escrever em PDF online grátis - adicionar texto',
    description:
      'Escreva em um PDF online para adicionar texto, marcas e datas a qualquer página. Escolha o tamanho e a cor. Grátis e sem enviar seu arquivo.',
    h1: 'Escrever em um PDF',
    intro:
      'Clique onde quer escrever, e adicione também marcas ou a data. O texto que já está no arquivo não pode ser editado.',
    howTo: [
      'Escolha texto, uma marca ou a data, e clique na página.',
      'Digite. Arraste para mover, e ajuste tamanho e cor.',
      'Clique em Salvar alterações e baixe.',
    ],
    faq: [
      {
        question: 'Posso editar o texto que já está no PDF?',
        answer:
          'Não, só adicionar. Para corrigir uma palavra, mude no documento original e exporte de novo para PDF.',
      },
      {
        question: 'O fundo branco remove o que está embaixo?',
        answer:
          'Não, só cobre. O texto de baixo pode ser copiado, então não use isso para dados privados. “Tarjar um PDF” remove de verdade.',
      },
      {
        question: 'Como preencho um PDF sem campos de formulário?',
        answer:
          'Clique em uma linha e digite sua resposta, e use o visto ou o X nos quadradinhos. Se ele tiver campos de verdade, “Preencher um formulário PDF” é mais rápido.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. Seu texto é adicionado no seu dispositivo. Ele some quando você fecha a página, então salve antes.',
      },
    ],
    goodToKnow: [
      'Há negrito, mas não itálico. Acentos e cedilha funcionam.',
      'O texto adicionado pode ser selecionado e pesquisado.',
      'Até 500 itens por arquivo e 1.000 caracteres por caixa de texto.',
    ],
  },
  name: 'Adicionar texto',
  summary: 'Adicione texto, marcas e datas a um PDF.',
  keywords: [
    'escrever em pdf',
    'adicionar texto',
    'inserir texto',
    'colocar texto',
    'digitar',
    'caixa de texto',
    'marca',
    'data',
  ],
  labels: {
    start: 'Salvar alterações',
    working: 'Salvando…',
    done: 'Seu PDF está pronto',
    options: {},
  },
  variants: {},
};
