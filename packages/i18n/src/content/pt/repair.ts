import type { LocalContent } from '../types.ts';

export const repair: LocalContent = {
  page: {
    title: 'Reparar PDF corrompido ou danificado online grátis',
    description:
      'Repare um PDF danificado ou que não abre, e veja quais páginas foram recuperadas. Grátis, sem cadastro e no seu navegador, sem enviar o arquivo.',
    h1: 'Reparar um PDF',
    intro:
      'Quando um PDF não abre, muitas vezes parte dele continua lá. Aqui as páginas são procuradas e passadas para um arquivo novo, e você vê o que falta. Nada é enviado.',
    howTo: [
      'Clique em Reparar PDF.',
      'Veja quais páginas voltaram e se alguma está vazia.',
      'Baixe o arquivo novo e guarde o danificado por enquanto.',
    ],
    faq: [
      {
        question: 'Que danos dá para consertar?',
        answer:
          'Os de estrutura: falta o índice de páginas, o começo se perdeu ou há dados sobrando na frente. Para reparar um PDF danificado assim, ele é refeito com as páginas encontradas.',
      },
      {
        question: 'Por que nada foi recuperado?',
        answer:
          'Talvez o download tenha sido interrompido. Muitos PDFs guardam a lista de páginas no final, e sem ela nenhum programa pode ajudar. Baixe o arquivo de novo.',
      },
      {
        question: 'Meu PDF não abre. Ele está corrompido?',
        answer:
          'Nem sempre. Ele pode pedir uma senha ou ser outro tipo de arquivo com nome .pdf. Aqui você vê qual é o caso. Se não houver danos, tente outro programa.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. Ele é reparado no seu dispositivo, e o original não muda.',
      },
    ],
    goodToKnow: [
      'As páginas vazias e as que têm imagens ilegíveis são indicadas pelo número.',
      'Nem todo dano é detectado, como uma linha que falta ou uma cor trocada. Confira as páginas antes de confiar no arquivo.',
      'Um arquivo reparado continua com a senha. Se os dados da criptografia se perderam, nem a senha certa funciona.',
    ],
  },
  name: 'Reparar PDF',
  summary: 'Recupera páginas de um PDF danificado.',
  keywords: [
    'consertar',
    'corrompido',
    'reparar pdf danificado',
    'quebrado',
    'não abre',
    'recuperar',
    'erro',
  ],
  labels: {
    start: 'Reparar PDF',
    working: 'Reparando…',
    done: 'Seu PDF foi verificado',
    options: {},
  },
  variants: {},
};
