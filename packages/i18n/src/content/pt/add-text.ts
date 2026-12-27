import type { LocalContent } from '../types.ts';

export const addText: LocalContent = {
  page: {
    title: 'Escrever em PDF online grátis - adicionar texto',
    description:
      'Escreva em um PDF online: clique onde quiser e digite. Adicione também marcas e datas. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Escrever em um PDF',
    intro:
      'Clique na página para adicionar texto, marcar quadradinhos ou colocar a data. Serve também para formulários sem campos. O texto que já está no arquivo não pode ser editado.',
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
        question: 'Como preencho um formulário que não tem campos?',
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
  summary: 'Escreve texto, marcas e datas em qualquer parte de um PDF.',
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
