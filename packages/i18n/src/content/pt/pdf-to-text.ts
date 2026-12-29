import type { LocalContent } from '../types.ts';

export const pdfToText: LocalContent = {
  page: {
    title: 'Converter PDF para texto grátis - extrair o texto',
    description:
      'Extraia o texto de um PDF para copiar ou salvar como arquivo TXT. Grátis, sem cadastro e sem enviar nada. Não lê texto de páginas escaneadas.',
    h1: 'Converter um PDF para texto',
    intro:
      'Para transcrever um PDF para texto, copie tudo com um clique ou baixe um arquivo .txt. Você recebe as palavras, sem o visual da página. Nada é enviado.',
    howTo: ['Clique em Extrair texto e confira o começo.', 'Copie tudo ou baixe o arquivo .txt.'],
    faq: [
      {
        question: 'Por que meu PDF escaneado não dá texto?',
        answer:
          'Uma página escaneada é uma foto: você vê letras, mas o arquivo não as tem. Aqui só sai o que já é texto selecionável, e você vê quais páginas não têm nenhum.',
        next: { text: 'Para ler o texto de uma página escaneada: {page}', tool: 'ocr' },
      },
      {
        question: 'Os acentos e a cedilha saem certos?',
        answer:
          'Normalmente sim. Alguns PDFs não dizem que letra é cada sinal. Então você vê um aviso, e um quadrado ou ponto de interrogação no lugar.',
      },
      {
        question: 'O que acontece com tabelas e colunas?',
        answer:
          'As colunas vêm uma depois da outra. Cada linha de uma tabela vira uma linha, com tabulações entre as células, então tabelas simples podem ser coladas em uma planilha.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. O texto é lido no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'Notas na margem e células mescladas podem sair erradas. Confira nomes, datas e valores.',
      'As linhas ficam como na página, com uma linha vazia entre as páginas.',
      'O arquivo é salvo em UTF-8. Se aparecerem sinais estranhos no lugar dos acentos, escolha UTF-8 ao abrir.',
      'Imagens, fontes e cores não cabem em um arquivo de texto. Guarde o PDF para ter o visual.',
    ],
  },
  name: 'PDF para texto',
  summary: 'Copia o texto de um PDF ou salva como TXT.',
  keywords: [
    'pdf para txt',
    'extrair texto',
    'copiar texto de pdf',
    'transcrever pdf',
    'texto selecionável',
    'palavras',
  ],
  labels: { start: 'Extrair texto', working: 'Extraindo…', done: 'Texto extraído', options: {} },
  variants: {},
};
