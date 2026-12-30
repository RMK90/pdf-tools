import type { LocalContent } from '../types.ts';

export const unlock: LocalContent = {
  page: {
    title: 'Remover senha de PDF grátis - desbloquear PDF',
    description:
      'Remova a senha de um PDF e também os limites para imprimir, copiar e editar. Grátis, sem cadastro e sem enviar seu arquivo a lugar nenhum.',
    h1: 'Remover a senha de um PDF',
    intro:
      'Salve uma cópia que abre sem senha. Os limites para imprimir, copiar e editar também são removidos.',
    howTo: ['Digite a senha, se o arquivo pedir.', 'Clique em Desbloquear PDF e baixe.'],
    faq: [
      {
        question: 'Posso remover a senha sem saber qual é?',
        answer:
          'Não. Aqui nenhuma senha é adivinhada, e não dá para descobrir uma que foi esquecida. Se o arquivo abre sem senha, os limites para imprimir, copiar e editar são removidos.',
      },
      {
        question: 'Como desbloqueio um PDF para editar ou imprimir?',
        answer:
          'Clique em Desbloquear PDF. Se o arquivo abre sem senha, não há nada para digitar. Sua cópia fica sem limites.',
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
      'Esqueceu a senha? Peça a quem enviou o arquivo.',
    ],
  },
  name: 'Desbloquear PDF',
  summary: 'Remova a senha de um PDF.',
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
