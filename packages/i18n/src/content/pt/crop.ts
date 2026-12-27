import type { LocalContent } from '../types.ts';

export const crop: LocalContent = {
  page: {
    title: 'Recortar PDF online grátis - cortar as margens',
    description:
      'Recorte as páginas de um PDF marcando uma área, com margens exatas ou pelo conteúdo. O que você recorta fica oculto, não é removido. Grátis.',
    h1: 'Recortar um PDF',
    intro:
      'Para cortar um PDF e deixar à vista só o que importa, marque uma área ou ajuste cada página ao conteúdo. O resto fica oculto, não sai do arquivo. Nada é enviado.',
    howTo: [
      'Marque uma área ou escolha “Ajustar ao conteúdo”.',
      'Dê a uma página uma área só dela com “Só esta página”.',
      'Clique em Recortar PDF e baixe.',
    ],
    faq: [
      {
        question: 'A parte recortada é removida?',
        answer:
          'Não, ela fica oculta e continua no arquivo. Quem tem um editor de PDF pode recuperá-la, então não recorte para esconder dados privados.',
      },
      {
        question: 'Como removo de vez a parte oculta?',
        answer:
          'Converta o PDF recortado para imagens e crie com elas um PDF novo. O texto não poderá mais ser selecionado.',
        next: {
          text: 'Para remover dados privados do próprio arquivo, use: {page}',
          tool: 'redact',
        },
      },
      {
        question: 'Por que minha página escaneada não se ajusta?',
        answer:
          'Bordas escuras e manchinhas contam como conteúdo. Marque uma área ou digite margens exatas.',
      },
      {
        question: 'Como tiro páginas de um PDF?',
        answer: 'Use “Extrair páginas de um PDF”. Recortar só muda quanto se vê de cada página.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. Ele é recortado no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'A área se adapta a cada página, então uma só serve para tamanhos diferentes. As margens exatas são iguais em todas.',
      'Ao ajustar ao conteúdo, cada página fica com um tamanho próprio. As vazias não mudam.',
    ],
  },
  name: 'Recortar páginas',
  summary: 'Corta margens ou ajusta as páginas ao conteúdo.',
  keywords: ['cortar pdf', 'tirar margens', 'bordas', 'espaço em branco', 'recorte', 'aparar'],
  labels: {
    start: 'Recortar PDF',
    working: 'Recortando…',
    done: 'Seu PDF está pronto. A parte recortada fica oculta, não é removida.',
    options: {
      top: { label: 'Em cima em mm' },
      right: { label: 'Direita em mm' },
      bottom: { label: 'Embaixo em mm' },
      left: { label: 'Esquerda em mm' },
      space: { label: 'Espaço em volta do conteúdo em mm' },
    },
  },
  variants: {},
};
