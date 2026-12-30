import type { LocalContent } from '../types.ts';

export const extractPages: LocalContent = {
  page: {
    title: 'Extrair páginas de PDF online grátis',
    description:
      'Extraia páginas de um PDF e salve em um PDF novo, ou cada uma em um arquivo próprio. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Extrair páginas de um PDF',
    intro:
      'Salve as páginas de que precisa em um PDF novo, ou cada uma em um arquivo próprio. Seu original não muda.',
    howTo: [
      'Clique nas páginas que você quer, ou digite: 1-3, 5.',
      'Ative “Um arquivo por página” se quiser cada uma separada.',
      'Clique em Extrair páginas e baixe.',
    ],
    faq: [
      {
        question: 'Posso salvar cada página em um arquivo?',
        answer:
          'Sim. Selecione as páginas, ou Todas, e ative “Um arquivo por página”. Baixe uma a uma ou em um ZIP, com o número da página em cada nome.',
      },
      {
        question: 'As páginas perdem qualidade?',
        answer:
          'Não. Elas são copiadas como estão: o texto pode ser selecionado, e as imagens e o tamanho da página são os mesmos.',
      },
      {
        question: 'Como fico com tudo, menos algumas páginas?',
        answer:
          'Use “Excluir páginas de um PDF”. Ele salva o arquivo sem as páginas que você marcar.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. As páginas são copiadas no seu dispositivo, e funciona sem internet depois que o arquivo abre.',
      },
    ],
    goodToKnow: [
      'As páginas mantêm a ordem original. Para mudar, organize depois o arquivo novo.',
      'Os comentários, os campos e os links e marcadores entre as páginas extraídas são mantidos. O título e o autor, não.',
      'Se o PDF precisa de senha, o arquivo novo continua com ela. Os limites para imprimir ou copiar não são mantidos.',
      'Funciona bem até cerca de 200 MB e 4.000 páginas em um computador, ou 60 MB em um celular.',
    ],
  },
  name: 'Extrair páginas',
  summary: 'Salve as páginas que você escolher em um PDF novo.',
  keywords: [
    'tirar páginas',
    'separar páginas',
    'salvar páginas',
    'selecionar páginas',
    'copiar páginas',
  ],
  labels: {
    start: 'Extrair páginas',
    working: 'Extraindo…',
    done: 'Suas páginas estão prontas',
    options: { separate: { label: 'Um arquivo por página' } },
  },
  variants: {},
};
