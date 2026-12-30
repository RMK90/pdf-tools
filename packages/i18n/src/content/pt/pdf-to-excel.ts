import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'PDF para Excel grátis - sem cadastro nem upload',
    description:
      'Passe as tabelas de um PDF para um arquivo do Excel com números para calcular, uma planilha por tabela. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Converter as tabelas de um PDF para Excel',
    intro:
      'Passe as tabelas de um PDF para Excel (.xlsx) e calcule com os números. Cada tabela tem sua planilha, com o número da página, ou ficam juntas em uma única planilha. Antes de começar, você vê em quais páginas há tabelas.',
    howTo: [
      'Escolha um PDF e veja onde estão as tabelas.',
      'Clique em Converter para Excel.',
      'Compare as páginas indicadas e baixe o arquivo.',
    ],
    faq: [
      {
        question: 'O que ele não consegue passar?',
        answer:
          'Uma tabela sem linhas entre as células muitas vezes não é reconhecida. Você vê em quais páginas algo parecia uma tabela, e pode passar páginas inteiras como linhas.',
      },
      {
        question: 'Posso calcular com os números?',
        answer:
          'Normalmente sim. Valores e porcentagens viram números. Códigos, telefones e o que começa com zero continuam como texto, para não perder nenhum dígito.',
      },
      {
        question: 'Por que alguns números e datas continuam como texto?',
        answer:
          '1.234 pode ser mil ou uma fração, e 03/04/2026, março ou abril. Se nem a tabela nem o arquivo esclarecem, a célula continua como texto.',
      },
      {
        question: 'Posso converter um PDF escaneado?',
        answer:
          'Não diretamente. Uma página escaneada é uma foto e não tem texto para passar. Você vê quais são assim antes de começar.',
        next: { text: 'Para tornar antes o PDF pesquisável, use {page}.', tool: 'ocr' },
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. Ele é convertido no seu dispositivo, e funciona sem internet depois que o arquivo está aberto.',
      },
    ],
    goodToKnow: [
      'Um PDF não guarda fórmulas. Um total passa como número, não como soma.',
      'Cores, fontes, imagens e gráficos ficam de fora. As linhas de título ficam em negrito e sempre à vista.',
      'Se o seu PDF abre com senha, o arquivo do Excel abre sem ela.',
      'Um gráfico com grade pode ser tomado por uma tabela. Apague a planilha dele.',
      'As células são comparadas com o PDF, mas confira você mesmo os números importantes.',
    ],
  },
  name: 'PDF para Excel',
  summary: 'Converte as tabelas de um PDF em um arquivo do Excel com números.',
  keywords: [
    'pdf para xlsx',
    'converter pdf em excel',
    'passar pdf para excel',
    'tabela de pdf para excel',
    'extrair tabela de pdf',
    'planilha',
    'xlsx',
  ],
  labels: {
    start: 'Converter para Excel',
    working: 'Convertendo página por página…',
    done: 'Seu arquivo do Excel está pronto',
    options: {
      what: {
        label: 'O que passar',
        choices: {
          tables: 'Tabelas',
          rows: 'Páginas inteiras',
        },
      },
      sheets: {
        label: 'Planilhas',
        choices: {
          each: 'Uma por tabela',
          one: 'Em uma única planilha',
        },
      },
    },
    says: {
      sheet: 'Página {page}',
      allTables: 'Tabelas',
      willTables: 'Cada tabela terá sua planilha.',
      willOne: 'As tabelas ficarão em uma única planilha, uma abaixo da outra.',
      willRows: 'Cada página terá uma planilha, com uma linha para cada linha de texto.',
      looking: 'Procurando tabelas',
      tables: 'Aqui foram encontradas tabelas.',
      found: 'Fora do arquivo do Excel',
      nothing:
        'Não foram encontradas páginas escaneadas, campos de formulário nem letras ilegíveis.',
      unsure: 'Isto parecia uma tabela, mas não foi possível ler como tabela.',
      scans: 'O texto dentro de imagens.',
      forms: 'Os campos de formulário e o que foi digitado neles.',
      unreadable: 'Letras que o PDF não identifica. No lugar delas saem outros sinais.',
      pages: {
        one: 'Página {pages}',
        many: 'Páginas {pages}',
        other: 'Páginas {pages}',
      },
      noTables:
        'Nenhuma tabela foi encontrada. Você pode passar páginas inteiras: cada linha de texto fica em uma linha, dividida em células nos espaços.',
      rowsToo:
        'Precisa do que está nessas páginas? Passe páginas inteiras: cada linha de texto fica em uma linha, dividida em células nos espaços.',
      asRows: 'Converter páginas inteiras',
      noTablesTitle: 'Nenhuma tabela foi encontrada',
      noTextTitle: 'Não há texto para passar',
      onlyScans: 'Estas páginas são imagens. Ainda não têm texto para passar.',
      empty: 'Não há texto nestas páginas.',
      flattenFirst: 'Para manter as respostas, torne-as antes parte da página:',
      sheets: {
        one: 'O arquivo tem {count} planilha.',
        many: 'O arquivo tem {count} planilhas.',
        other: 'O arquivo tem {count} planilhas.',
      },
      compared: 'As células foram comparadas com o PDF, página por página.',
      same: 'Nenhuma página está diferente.',
      differs: 'Algo nas tabelas está diferente do PDF ou falta. Compare estas páginas.',
      byFile:
        'Aqui 1.234 podia ser duas coisas, e o resto do arquivo decidiu. Compare estas páginas.',
      shown: 'A página que você vê aqui é do seu PDF.',
    },
    scans: {
      readFirst: 'Para tirar antes o texto das imagens, escolha lá o arquivo de novo:',
    },
  },
  variants: {},
};
