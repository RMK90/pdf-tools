import type { LocalContent } from '../types.ts';

export const compare: LocalContent = {
  page: {
    title: 'Comparar PDF online grátis - encontrar as diferenças',
    description:
      'Compare dois PDFs lado a lado e veja as diferenças em palavras, desenhos e páginas. Grátis, sem cadastro, e os dois ficam no seu dispositivo.',
    h1: 'Comparar dois PDFs',
    intro:
      'Veja o que mudou entre duas versões de um contrato, um relatório ou uma planta. As mudanças são marcadas nas duas páginas, e uma lista leva você de uma a outra.',
    howTo: [
      'Adicione primeiro a versão anterior e depois a nova.',
      'Clique em Comparar PDF.',
      'Percorra as mudanças com as setas ou pela lista.',
    ],
    faq: [
      {
        question: 'O que conta como diferença?',
        answer:
          'Palavras alteradas, adicionadas ou removidas, páginas novas ou que faltam, outro tamanho de página e tudo o que pareça diferente. Uma palavra que só passou para a linha seguinte não conta.',
      },
      {
        question: 'Posso comparar PDFs escaneados?',
        answer:
          'Só pela aparência, porque uma página escaneada não contém palavras. Duas cópias escaneadas da mesma folha sempre variam um pouco, então aparecem muitas marcas falsas.',
      },
      {
        question: 'Por que há tantas marcas se o texto é igual?',
        answer:
          'Tabelas e imagens que desceram na página parecem diferentes naquele lugar. Procure na lista as entradas que citam palavras.',
      },
      {
        question: 'Meus arquivos são enviados para algum servidor?',
        answer: 'Não. Eles são comparados no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Use para saber o que ler, não para deixar de ler. Texto em imagens e notas ocultas não são comparados como palavras.',
      'Uma página que mudou de lugar aparece como removida em um e nova no outro, ou como alterada.',
      'Letras pouco comuns podem causar diferenças falsas.',
    ],
  },
  name: 'Comparar PDF',
  summary: 'Mostra o que mudou entre duas versões.',
  keywords: ['diferenças', 'versões', 'mudanças', 'conferir', 'lado a lado', 'dois pdfs'],
  labels: { start: 'Comparar PDF', working: 'Comparando…', done: 'Diferenças', options: {} },
  variants: {},
};
