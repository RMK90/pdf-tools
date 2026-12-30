import type { LocalContent, Question } from '../types.ts';

/** Answers that are true with the layout and without it. */
const scanned: Question = {
  question: 'Posso converter um PDF escaneado?',
  answer:
    'Não diretamente. Uma página escaneada é uma foto e não tem texto para editar. Você vê quais são assim antes de começar.',
  next: { text: 'Se o seu PDF é digitalizado, use {page}.', tool: 'pdf-to-word/scan' },
};
const further: Question = {
  question: 'Preciso instalar algo para passar PDF para Word online?',
  answer:
    'Não. Funciona no navegador, sem conta. Para abrir o resultado, você precisa de um programa que leia arquivos .docx.',
};
const last: Question = {
  question: 'Meu arquivo é enviado para algum servidor?',
  answer:
    'Não. Ele é convertido no seu dispositivo, e funciona sem internet depois que o arquivo está aberto.',
};
const limits = [
  'Links e comentários não são incluídos, mas o texto dos links é mantido.',
  'Gráficos desenhados com linhas não são incluídos. Só o texto deles é mantido.',
  'Se o seu PDF abre com senha, o arquivo do Word abre sem ela.',
  'O texto é comparado com o PDF, mas não a ordem dele. Confira você mesmo nomes, números e tabelas.',
];

export const pdfToWord: LocalContent = {
  page: {
    title: 'PDF para Word grátis - editável, sem cadastro nem upload',
    description:
      'Converta um PDF em um arquivo do Word que você pode editar, com títulos, listas, tabelas e imagens. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Converter um PDF para Word editável',
    intro:
      'Receba um arquivo .docx com o texto, os títulos, as listas, as tabelas e as imagens do seu PDF. Antes de começar, você vê o que não pode ser convertido.',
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
      scanned,
      {
        question: 'O que acontece com as tabelas?',
        answer:
          'Uma tabela com linhas em volta das células vira uma tabela do Word. Outras muitas vezes viram linhas com tabulações, e você vê em quais páginas.',
      },
      further,
      last,
    ],
    goodToKnow: [
      'Cabeçalhos, rodapés e números de página não são incluídos. Você pode colocá-los de novo no Word.',
      ...limits,
    ],
  },
  name: 'PDF para Word',
  summary: 'Converta um PDF em um arquivo do Word.',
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
      looking: 'Procurando o que não pode ser convertido',
      found: 'Não está no arquivo do Word',
      nothing:
        'Não foram encontradas páginas escaneadas, campos de formulário nem caracteres ilegíveis.',
      scans: 'O texto dentro de imagens. Continua sendo imagem.',
      forms: 'Os campos de formulário e o que foi digitado neles.',
      unreadable: 'Caracteres que o PDF não identifica. No lugar deles aparecem outros símbolos.',
      pages: { one: 'Página {pages}', many: 'Páginas {pages}', other: 'Páginas {pages}' },
      onlyScans: 'Estas páginas são imagens. Ainda não têm texto para editar.',
      empty: 'Não há texto nestas páginas.',
      flattenFirst: 'Para manter as respostas, fixe-as antes na página:',
      compared: 'O texto do arquivo do Word foi comparado com o PDF, página por página.',
      same: 'Nenhuma página tem diferenças.',
      sameBut: 'Nenhuma página tem diferenças, fora o que aparece abaixo.',
      headers:
        'Linhas que se repetem no alto ou no pé das páginas, como cabeçalhos e números de página.',
      margins: "Texto inclinado ou na vertical, como uma marca d'água ou uma nota na margem.",
      differs: 'O texto está diferente do PDF. Compare estas páginas.',
      tables: 'Tabelas que viraram linhas com tabulações.',
      shown: 'A página que você vê aqui é do seu PDF.',
    },
    more: {
      option: 'result',
      options: {
        result: {
          label: 'No arquivo do Word',
          choices: { layout: 'Manter o layout', text: 'Só o texto' },
          hints: {
            layout:
              'Fontes, tabelas, imagens, cabeçalhos e rodapés ficam no lugar, e você pode editar tudo.',
            text: 'Texto corrido com títulos, listas e tabelas, para reescrever. As linhas e páginas quebram em outros lugares.',
          },
        },
      },
      says: {
        layout:
          'As fontes que seu computador não tem são substituídas, e edições longas empurram para baixo o que vem depois.',
      },
      page: {
        description:
          'Converta um PDF em um arquivo do Word que você pode editar e mantenha o layout: tabelas, imagens, cabeçalhos e rodapés. Grátis e sem enviar nada.',
        intro:
          'Passe um PDF para Word (.docx) e edite. Mantenha o layout, com tabelas, imagens, cabeçalhos e rodapés, ou leve só o texto. Antes de começar, você vê o que o Word não recebe.',
        howTo: [
          'Escolha um PDF e veja o que vai ficar de fora.',
          'Mantenha o layout ou só o texto e clique em Converter para Word.',
          'Compare as páginas indicadas e baixe o arquivo.',
        ],
        faq: [
          {
            question: 'O arquivo fica com a cara do meu PDF?',
            answer:
              'Em cartas e relatórios, fica bem parecido. Formulários, revistas e páginas cheias mudam mais e podem precisar de ajustes. As fontes que seu computador não tem são substituídas.',
          },
          {
            question: 'Quando escolher “Só o texto”?',
            answer:
              'Quando você quer reescrever o texto ou levá-lo para outro lugar. Vêm títulos, listas, tabelas e imagens, mas as linhas e páginas quebram em outros lugares.',
          },
          scanned,
          further,
          last,
        ],
        goodToKnow: [
          '“Só o texto” deixa de fora cabeçalhos, rodapés e números de página, e diz em quais páginas.',
          ...limits,
        ],
      },
    },
    scans: {
      pages: 'Para páginas digitalizadas',
      choice: 'Meu PDF é digitalizado',
      choiceHint: 'Marque antes de escolher o arquivo, para ler o texto das imagens.',
      text: 'As palavras são lidas das imagens, e as próprias imagens ficam de fora.',
      willRead: 'Imagens. O texto delas será lido.',
      tickFirst:
        'Para obter o texto delas, marque “Meu PDF é digitalizado” e escolha o arquivo de novo.',
      again: 'Escolher o arquivo de novo',
      ifStopped: 'Se você parar, as páginas que não foram lidas continuam sendo imagens.',
      read: 'Lidas de imagens. Confira todos os nomes e números.',
      unread: 'Difíceis de ler. Pode faltar boa parte do texto.',
      notReached: 'Não foram lidas, porque você parou. Continuam sendo imagens.',
      withoutWords: 'Nenhuma palavra foi encontrada aqui. Uma imagem continua sendo imagem.',
      compared:
        'O texto do arquivo do Word foi comparado com seu PDF e com o que foi lido das imagens.',
      noWords: 'Nenhuma palavra foi encontrada nas imagens, então não há nada para editar.',
    },
  },
  variants: {
    scan: {
      title: 'PDF digitalizado para Word editável grátis - com OCR',
      description:
        'Edite no Word o texto de um PDF digitalizado, com títulos e listas. As palavras são lidas das imagens, em sete idiomas. Grátis e sem envio.',
      h1: 'Passar um PDF digitalizado para Word',
      intro:
        'Receba um arquivo do Word (.docx) a partir de um PDF digitalizado. O OCR lê as palavras das imagens, e elas viram texto editável em parágrafos, títulos e listas. Você não precisa de outra ferramenta antes.',
      howTo: [
        'Espere o idioma ficar pronto e escolha seu PDF.',
        'Clique em Converter para Word.',
        'Confira nomes e números e baixe o arquivo.',
      ],
      faq: [
        {
          question: 'O que se perde de uma página digitalizada?',
          answer:
            'Fotos, logotipos, carimbos, assinaturas e o que foi escrito à mão: só as palavras impressas vão junto. Letra antiga ou borrada é lida errado, então confira nomes e números.',
        },
        {
          question: 'As tabelas continuam sendo tabelas?',
          answer:
            'Às vezes. Uma tabela com colunas claras pode virar uma tabela do Word. Outras viram linhas com tabulações, e você vê em quais páginas.',
        },
        {
          question: 'E se só algumas páginas forem digitalizadas?',
          answer:
            'Só essas são lidas. As outras ficam com o texto e as imagens que têm, e o resultado diz quais foram lidas.',
        },
        {
          question: 'Dá para ler dois idiomas no mesmo documento?',
          answer:
            'Sim. Escolha o segundo antes de escolher o arquivo. Há português, inglês, espanhol, árabe, francês, alemão e italiano.',
        },
        {
          question: 'Meu PDF é enviado para algum servidor?',
          answer:
            'Não. Ele é lido e convertido no seu dispositivo. Só o idioma é carregado, antes de você escolher o arquivo.',
        },
      ],
      goodToKnow: [
        'As páginas difíceis de ler são indicadas, para você saber onde olhar primeiro.',
        'Se você parar no meio, as páginas já lidas ficam como texto no Word e as outras como imagens.',
        'Uma página deitada não pode ser lida. Gire antes com “Girar páginas”.',
        'Os sinais de vogais do árabe não são lidos.',
        'Cabeçalhos, rodapés e números de página ficam de fora. Você pode colocá-los de novo no Word.',
      ],
      details: {
        heading: 'O que acontece com uma página digitalizada',
        note: 'Testado com páginas de documentos públicos que transformamos em imagens, em inglês, espanhol e árabe.',
        items: [
          {
            name: 'Cartas e relatórios',
            text: 'As linhas voltam a formar parágrafos. Só as de letra claramente maior viram títulos e, em digitalizações ruins, muitas ficam como texto. Negrito e itálico se perdem.',
          },
          {
            name: 'Duas colunas',
            text: 'Cada coluna é lida de cima para baixo, e em árabe a da direita vem primeiro. O arquivo do Word também tem duas colunas.',
          },
          {
            name: 'Listas',
            text: 'Números e pontos antes das linhas formam uma lista no Word. Se um número foi lido errado, a linha fica como parágrafo comum.',
          },
        ],
        next: {
          text: 'Você consegue selecionar as palavras do seu PDF? Então não há nada para ler, e {page} é mais rápido.',
        },
      },
      keywords: [
        'pdf digitalizado para word',
        'pdf escaneado para word',
        'ocr pdf para word',
        'converter pdf imagem em word',
        'digitalização para docx',
      ],
    },
  },
};
