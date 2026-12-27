import { languageChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const headerFooter: LocalContent = {
  page: {
    title: 'Inserir cabeçalho e rodapé em PDF grátis',
    description:
      'Insira cabeçalho e rodapé em um PDF, com número da página, data ou seu próprio texto. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Inserir cabeçalho e rodapé em um PDF',
    intro:
      'Digite um título, um nome ou uma nota na própria página, em seis lugares possíveis. O número da página e a data de hoje estão a um clique. Nada é enviado.',
    howTo: [
      'Clique em cima ou embaixo na página e digite.',
      'Adicione o número da página ou a data com os botões.',
      'Clique em Inserir cabeçalho e rodapé e baixe.',
    ],
    faq: [
      {
        question: 'Como coloco “Página 3 de 12”?',
        answer:
          'Clique em um lugar e depois em “Página X de Y”. Aparecem {page} e {pages}, que em cada página viram o número certo. Você pode mudar as palavras em volta.',
      },
      {
        question: 'Em que idioma sai a data?',
        answer:
          'Em português, ou no que você escolher em “Idioma da data e do total de páginas”. Você também pode digitar a data.',
      },
      {
        question: 'Posso colocar um cabeçalho em um PDF que já tem um?',
        answer:
          'Sim. O antigo continua lá e o seu entra por cima. Mude a distância até a borda se um cobrir o outro.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. O texto é inserido no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Um texto longo continua na mesma linha e pode bater no vizinho. A prévia mostra isso.',
      'Se o documento é lido da direita para a esquerda, os dois lados trocam de lugar.',
      'O texto vai em todas as páginas. Para deixar a capa de fora, separe-a antes e junte no final.',
    ],
  },
  name: 'Cabeçalho e rodapé',
  summary: 'Coloca um título, o número da página ou a data em cada página.',
  keywords: ['inserir cabeçalho', 'topo', 'pé de página', 'data', 'título', 'papel timbrado'],
  labels: {
    start: 'Inserir cabeçalho e rodapé',
    working: 'Inserindo cabeçalho e rodapé…',
    done: 'Seu PDF está pronto',
    options: {
      direction: {
        label: 'Sentido do documento',
        choices: { ltr: 'Da esquerda para a direita', rtl: 'Da direita para a esquerda' },
      },
      language: { label: 'Idioma da data e do total de páginas', choices: languageChoices },
      headerStart: { label: 'Cabeçalho, início' },
      headerCenter: { label: 'Cabeçalho, centro' },
      headerEnd: { label: 'Cabeçalho, fim' },
      footerStart: { label: 'Rodapé, início' },
      footerCenter: { label: 'Rodapé, centro' },
      footerEnd: { label: 'Rodapé, fim' },
      digits: { label: 'Algarismos', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distância até a borda em mm' },
      size: { label: 'Tamanho da letra em pontos' },
      bold: { label: 'Negrito' },
    },
  },
  variants: {},
};
