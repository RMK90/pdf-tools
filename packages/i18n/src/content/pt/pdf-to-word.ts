import type { LocalContent } from '../types.ts';

export const pdfToWord: LocalContent = {
  page: {
    title: 'PDF para Word grátis - editável, sem cadastro nem upload',
    description:
      'Converta um PDF em um arquivo do Word que você pode editar, com títulos, listas, tabelas e imagens. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Converter um PDF para Word editável',
    intro:
      'Passe um PDF para Word (.docx) e edite o texto. Títulos, listas, tabelas e imagens vão junto. Antes de começar, você vê quais páginas têm algo que o Word não recebe.',
    howTo: [
      'Escolha um PDF e veja o que vai ficar de fora.',
      'Clique em Converter para Word.',
      'Compare as páginas indicadas e baixe o arquivo.',
    ],
    faq: [
      {
        question: 'O arquivo fica com a cara do meu PDF?',
        answer:
          'Não totalmente. Você recebe texto para editar: as fontes mudam, e as linhas e páginas quebram em outros lugares. Guarde o PDF se o visual importa.',
      },
      {
        question: 'Posso converter um PDF escaneado?',
        answer:
          'Não diretamente. Uma página escaneada é uma foto e não tem texto para editar. Você vê quais são assim antes de começar.',
      },
      {
        question: 'O que acontece com as tabelas?',
        answer:
          'Uma tabela com linhas em volta das células vira uma tabela do Word. Outras muitas vezes viram linhas com tabulações, e você vê em quais páginas.',
      },
      {
        question: 'Preciso instalar algo para passar PDF para Word online?',
        answer:
          'Não. Funciona no navegador, sem conta. Para abrir o resultado, você precisa de um programa que leia arquivos .docx.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. Ele é convertido no seu dispositivo, e funciona sem internet depois que o arquivo está aberto.',
      },
    ],
    goodToKnow: [
      'Cabeçalhos, rodapés e números de página ficam de fora. Você pode colocá-los de novo no Word.',
      'Links e comentários ficam de fora. As palavras do link continuam.',
      'Gráficos desenhados com linhas ficam de fora. Só as palavras deles vão junto.',
      'Se o seu PDF abre com senha, o arquivo do Word abre sem ela.',
      'O texto é comparado com o PDF, mas não a ordem dele. Confira você mesmo nomes, números e tabelas.',
    ],
  },
  name: 'PDF para Word',
  summary: 'Converte um PDF em um arquivo do Word com texto editável.',
  keywords: [
    'pdf para docx',
    'converter pdf em word',
    'pdf para word online',
    'passar pdf para word',
    'editar pdf no word',
    'docx',
  ],
  labels: {
    start: 'Converter para Word',
    working: 'Convertendo página por página…',
    done: 'Seu arquivo do Word está pronto',
    options: {},
    says: {
      text: 'Você recebe texto para editar. As fontes mudam, e as linhas e páginas quebram em outros lugares.',
      looking: 'Procurando o que o Word não recebe',
      found: 'Fora do arquivo do Word',
      nothing:
        'Não foram encontradas páginas escaneadas, campos de formulário nem letras ilegíveis.',
      scans: 'O texto dentro de imagens. Continua sendo imagem.',
      forms: 'Os campos de formulário e o que foi digitado neles.',
      unreadable: 'Letras que o PDF não identifica. No lugar delas saem outros sinais.',
      pages: { one: 'Página {pages}', many: 'Páginas {pages}', other: 'Páginas {pages}' },
      onlyScans: 'Estas páginas são imagens. Ainda não têm texto para editar.',
      empty: 'Não há texto nestas páginas.',
      readFirst: 'Para tirar antes o texto das imagens, escolha lá o arquivo de novo:',
      flattenFirst: 'Para manter as respostas, torne-as antes parte da página:',
      compared: 'O texto do arquivo do Word foi comparado com o PDF, página por página.',
      same: 'Nenhuma página está diferente.',
      differs: 'O texto está diferente do PDF. Compare estas páginas.',
      tables: 'Tabelas que viraram linhas com tabulações.',
      shown: 'A página que você vê aqui é do seu PDF.',
    },
  },
  variants: {},
};
