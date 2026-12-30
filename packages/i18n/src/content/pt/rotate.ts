import type { LocalContent } from '../types.ts';

export const rotate: LocalContent = {
  page: {
    title: 'Girar PDF online grátis e salvar - rodar páginas',
    description:
      'Gire um PDF em 90, 180 ou 270 graus, uma página ou o arquivo inteiro, e salve já girado. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Girar as páginas de um PDF',
    intro:
      'Coloque uma página ou o arquivo inteiro na posição certa e salve. A qualidade não muda.',
    howTo: [
      'Gire uma página com o botão dela. Para girar várias, selecione antes.',
      'Clique em Salvar alterações e baixe.',
    ],
    faq: [
      {
        question: 'O giro fica salvo no arquivo?',
        answer:
          'Sim. O PDF que você baixa abre na posição certa em qualquer lugar. Girar em um leitor de PDF muitas vezes só muda o que você vê.',
      },
      {
        question: 'Girar tira qualidade?',
        answer:
          'Não. Só a orientação da página muda, então o texto e as imagens continuam como estavam.',
      },
      {
        question: 'Dá para endireitar uma página escaneada torta?',
        answer:
          'Não. O giro é sempre de 90 em 90 graus, então uma página torta por poucos graus continua torta.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. As páginas são giradas no seu dispositivo, e funciona sem internet depois que o arquivo abre.',
      },
    ],
    goodToKnow: [
      'Para girar um PDF página por página, use o botão de cada uma. Sem seleção, “Girar para a esquerda” e “Girar para a direita” giram tudo.',
      'Se o PDF precisa de senha, o arquivo novo continua com ela. Os limites para imprimir ou copiar não são mantidos.',
      'Funciona bem até cerca de 200 MB e 4.000 páginas em um computador, ou 60 MB em um celular.',
      'As páginas mantêm o tamanho, então um PDF girado é impresso no mesmo papel.',
    ],
  },
  name: 'Girar páginas',
  summary: 'Gire páginas e salve o PDF.',
  keywords: [
    'rodar pdf',
    'virar',
    'rotacionar',
    'página por página',
    'de cabeça para baixo',
    'orientação',
    'horizontal',
    'vertical',
    '90 graus',
  ],
  labels: {
    start: 'Salvar alterações',
    working: 'Salvando…',
    done: 'Seu PDF está pronto',
    options: {},
  },
  variants: {},
};
