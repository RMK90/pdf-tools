import type { LocalContent } from '../types.ts';

export const watermark: LocalContent = {
  page: {
    title: "Inserir marca d'água em PDF grátis - texto ou imagem",
    description:
      "Insira uma marca d'água em um PDF, com texto ou imagem, e veja como fica antes de salvar. Ajuste tamanho, ângulo e opacidade. Grátis e sem cadastro.",
    h1: "Inserir marca d'água em um PDF",
    intro:
      'Coloque nas páginas uma palavra como “Rascunho” ou “Confidencial”, seu nome ou seu logo. Você vê o resultado enquanto ajusta a posição, o tamanho e a opacidade.',
    howTo: [
      'Digite seu texto ou escolha uma imagem.',
      'Ajuste posição, tamanho e opacidade. Selecione páginas para marcar só algumas.',
      "Clique em Inserir marca d'água e baixe.",
    ],
    faq: [
      {
        question: "Alguém pode tirar a marca d'água?",
        answer:
          'Sim, com um editor de PDF. É um aviso, não uma proteção. Guarde o original, porque aqui não dá para tirar depois.',
      },
      {
        question: 'Por que não vejo a marca que coloquei atrás da página?',
        answer:
          'Páginas escaneadas ou com fundo colorido cobrem a marca. Coloque na frente da página, com menos opacidade.',
      },
      {
        question: 'Que imagem é melhor para um logo?',
        answer:
          'Um PNG com fundo transparente. Se o logo está sobre papel branco, também dá para remover esse fundo.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. A marca é inserida no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'O texto pode ter acentos, cedilha e também letras árabes, gregas ou cirílicas.',
      'A marca é texto de verdade. Ela aparece nas buscas e pode aparecer quando alguém copia o texto.',
      'Para que ninguém abra o arquivo sem permissão, proteja também com uma senha.',
      'Coloque atrás da página para ler bem o texto, ou na frente para cobrir também as imagens.',
      'As páginas mantêm o texto, os links e a qualidade.',
    ],
  },
  name: "Inserir marca d'água",
  summary: 'Coloque um texto ou um logo sobre as páginas.',
  keywords: ["marca d'água", 'carimbo', 'logo', 'rascunho', 'confidencial', 'fundo', 'cópia'],
  labels: {
    start: "Inserir marca d'água",
    working: 'Inserindo a marca…',
    done: 'Seu PDF está pronto',
    options: {
      kind: { label: "Marca d'água", choices: { text: 'Texto', picture: 'Imagem' } },
      text: { label: 'Texto da marca', starts: ['Rascunho', 'Confidencial', 'Cópia'] },
      bold: { label: 'Negrito' },
      colour: { label: 'Cor' },
      position: {
        label: 'Posição',
        choices: {
          diagonal: 'Na diagonal',
          'top-left': 'Em cima à esquerda',
          'top-center': 'Em cima no centro',
          'top-right': 'Em cima à direita',
          'middle-left': 'No meio à esquerda',
          'middle-center': 'No centro',
          'middle-right': 'No meio à direita',
          'bottom-left': 'Embaixo à esquerda',
          'bottom-center': 'Embaixo no centro',
          'bottom-right': 'Embaixo à direita',
        },
      },
      rotation: { label: 'Giro em graus, para a direita' },
      size: { label: 'Largura em % da página' },
      opacity: { label: 'Opacidade em %' },
      layer: {
        label: 'Camada',
        choices: { above: 'Na frente da página', below: 'Atrás da página' },
      },
    },
  },
  variants: {},
};
