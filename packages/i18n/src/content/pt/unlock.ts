import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Remover senha de PDF grátis - desbloquear PDF',
    description:
      'Remova a senha de um PDF, se você souber qual é, e também os limites para imprimir, copiar e editar. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Remover a senha de um PDF',
    intro:
      'Digite a senha uma última vez e receba uma cópia que abre sem ela. Desbloquear um PDF também permite editar, imprimir e copiar o texto. Nada é enviado.',
    howTo: ['Digite a senha, se o arquivo pedir.', 'Clique em Desbloquear PDF e baixe.'],
    faq: [
      {
        question: 'Posso remover a senha sem saber qual é?',
        answer:
          'Não. Aqui nenhuma senha é adivinhada nem quebrada. Se o arquivo abre sem senha, dá para tirar os limites de imprimir, copiar e editar.',
      },
      {
        question: 'Meu PDF abre, mas não deixa imprimir nem copiar. Isso ajuda?',
        answer:
          'Sim. O arquivo tem limites, mas não uma senha para abrir, então não há nada para digitar. Sua cópia fica sem limites.',
      },
      {
        question: 'É legal desbloquear um PDF?',
        answer:
          'Sim, se ele for seu ou se você tiver permissão. A lei e o que você combinou sobre o documento continuam valendo.',
      },
      {
        question: 'Meu arquivo ou minha senha são enviados para algum servidor?',
        answer: 'Não. O arquivo é desbloqueado no seu dispositivo, e a senha não sai dele.',
      },
    ],
    goodToKnow: [
      'Páginas, texto, marcadores, links, comentários e campos continuam como estão.',
      'Uma assinatura digital deixa de ser válida na cópia desbloqueada.',
      'Se o arquivo não tinha senha nem limites, você o recebe sem mudanças.',
      'Esqueceu a senha? Peça a quem enviou o arquivo. Não dá para descobri-la a partir do PDF.',
    ],
  },
  name: 'Desbloquear PDF',
  summary: 'Remove uma senha que você sabe e os limites para imprimir.',
  keywords: [
    'desbloquear pdf',
    'remover senha',
    'tirar senha',
    'desproteger',
    'descriptografar',
    'destravar',
    'abrir pdf protegido',
    'restrições',
  ],
  labels: {
    start: 'Desbloquear PDF',
    working: 'Desbloqueando…',
    done: 'Seu PDF está pronto',
    options: {},
  },
  variants: {},
};
