import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Editar PDF online grátis - sem cadastro',
    description:
      'Edite um PDF online: adicione texto, assine, preencha formulários e mova, gire ou exclua páginas. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Editar um PDF',
    intro:
      'Mude ou adicione texto em um PDF, adicione páginas, desenhe, assine, preencha formulários e organize as páginas, e salve tudo em um só arquivo.',
    howTo: [
      'Clique na página, em uma linha ou campo e digite, ou desenhe em “Desenho”.',
      'Assine em “Assinatura”, e adicione, mova, gire ou exclua páginas em “Páginas”.',
      'Clique em Salvar alterações e baixe.',
    ],
    faq: [
      {
        question: 'Posso mudar ou esconder palavras que já estão no PDF?',
        answer:
          'Você pode mudar uma linha por vez, mas não digitalizações, imagens ou texto em árabe. O que você adiciona não esconde nada: as palavras de baixo podem ser copiadas. “Tarjar um PDF” remove para sempre.',
      },
      {
        question: 'O que acontece com o que adicionei se eu mover a página?',
        answer:
          'Vai junto com a página e fica no mesmo lugar. Se você girar a página, o texto gira também. O texto que você adicionar depois fica reto.',
      },
      {
        question: 'Posso desfazer um passo?',
        answer:
          'Sim. “Desfazer” anula a última coisa que você fez, e “Refazer” traz de volta. Dá para voltar até 100 passos.',
      },
      {
        question: 'É uma assinatura digital?',
        answer:
          'Não, é visual, como tinta no papel, sem certificado. Ela some quando você escolhe outro arquivo ou fecha a página.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. Tudo acontece no seu dispositivo. O que você adicionou some quando você fecha a página, então salve antes.',
      },
    ],
    goodToKnow: [
      'Ao adicionar, mover ou excluir uma página, ou salvar só algumas, perdem-se os anexos, o título, o autor e as tags para leitores de tela.',
      'Links, marcadores e campos continuam funcionando, também os de um PDF adicionado. Um campo com nome já usado ganha um número.',
      'Se o PDF precisa de senha, o arquivo novo abre com a mesma. A de um PDF adicionado não é mantida. Assinaturas digitais deixam de ser válidas.',
      'Se falta uma letra na fonte de uma linha alterada, a linha passa para uma fonte parecida. Se não houver, fica como estava. As de baixo não se movem. Campos de assinatura ficam vazios, e os totais não são calculados.',
      'Até 500 textos e marcas e 500 desenhos por arquivo, e 1.000 caracteres por caixa de texto ou nota.',
    ],
  },
  name: 'Editar PDF',
  summary: 'Adicione texto a um PDF, assine e organize as páginas.',
  keywords: [
    'editor de pdf',
    'editor pdf',
    'modificar pdf',
    'alterar pdf',
    'escrever em pdf',
    'mover páginas',
    'girar e excluir páginas',
    'assinar e editar',
    'editar pdf online',
    // Not "desenhar": it holds "senha", and a search for a password would find this tool.
    'desenho em pdf',
    'anotar pdf',
    'comentar',
    'destacar',
    'carimbo',
    'adicionar qr code',
    'adicionar imagem em pdf',
    'adicionar páginas',
    'inserir página',
  ],
  labels: {
    start: 'Salvar alterações',
    working: 'Salvando…',
    done: 'Seu PDF está pronto',
    options: {},
    says: {
      tabs: 'O que você quer fazer?',
      tabText: 'Texto',
      tabSign: 'Assinatura',
      pages: 'Páginas',
      only: 'Para mudar um texto que já está no arquivo, escolha a linha dele em “Texto”.',
      keys: 'As setas vão de página em página, e Enter abre uma. Alt com uma seta move a página, R gira para a direita, Shift+R para a esquerda, e Delete exclui.',
      needsOne: 'Primeiro mude alguma coisa.',
      tabForm: 'Formulário',
      formHow: 'Você também pode digitar em qualquer lugar fora dos campos.',
      formNone:
        'Este PDF não tem campos para preencher. Com “Texto” você pode digitar em qualquer lugar da página.',
      formKeys: 'Em um formulário, Tab vai para o próximo campo, e Espaço marca uma caixa.',
      permanent: 'Fixar as respostas',
      // In “Text”, where the line above the page says what to do.
      lineHow: 'Clique em uma linha para mudar o texto dela.',
      lineHowTap: 'Toque em uma linha para mudar o texto dela.',
      // Lines that are in the file already.
      lines: 'Linhas desta página',
      lineKeys:
        'As setas vão de linha em linha, e Enter abre uma. Depois, Enter mantém as palavras novas, e Escape, as antigas.',
      lineOther: 'Linha que não pode ser alterada',
      lineField: 'Texto novo para esta linha',
      lineDone: 'Pronto',
      lineKeep: 'Manter a linha antiga',
      lineUnfinished: 'Termine primeiro a linha aberta ou mantenha a antiga.',
      lineMissing:
        'A fonte desta linha não tem {letters}. Escreva de outro jeito ou mantenha a linha antiga.',
      ownFontShown:
        'A fonte desta linha não tem {letters}. A linha inteira passa para uma fonte parecida, como você vê ao lado.',
      ownFontEarly:
        'Nossas fontes ainda não tinham carregado quando você abriu o arquivo. Recarregue a página e talvez funcione.',
      lineLong: 'A parte sublinhada não cabe aqui. Encurte ou mantenha a linha antiga.',
      lineFont: 'Esta linha não pode ser alterada, porque não foi possível conferir o resultado.',
      lineScript: 'Só é possível mudar linhas em letras latinas, gregas ou cirílicas.',
      lineTurned: 'Texto inclinado ou espelhado não pode ser alterado.',
      lineScan:
        'Esta página é uma imagem, por isso as palavras dela não podem ser alteradas. “OCR PDF” permite pesquisar nelas.',
      lineSigned:
        'Este PDF tem uma assinatura digital. Depois de uma mudança, ela deixa de ser válida.',
      lineLeft: {
        one: '{words} ainda está na página {pages}.',
        many: '{words} ainda está nas páginas {pages}.',
        other: '{words} ainda está nas páginas {pages}.',
      },
      lineLeftUnseen:
        'O título, um marcador, um comentário ou um campo de formulário também tem {words}.',
      lineRedact: 'Para remover palavras do arquivo inteiro, use “Tarjar PDF”.',
      lineRefused:
        'As linhas novas não ficaram certas no arquivo final. Mude menos linhas ou mantenha as antigas.',
      // Drawing over the pages.
      tabDraw: 'Desenho',
      drawWith: 'Ferramenta',
      drawSelect: 'Selecionar',
      drawPen: 'Caneta',
      drawLine: 'Linha',
      drawArrow: 'Seta',
      drawBox: 'Retângulo',
      drawOval: 'Oval',
      drawNote: 'Nota',
      drawImage: 'Imagem',
      drawStamp: 'Carimbo',
      drawCode: 'QR code',
      drawWidth: 'Espessura',
      drawThin: 'Fina',
      drawMedium: 'Média',
      drawThick: 'Grossa',
      drawFill: 'Preenchimento',
      drawNoFill: 'Nenhum',
      drawYellow: 'Amarelo',
      drawGreen: 'Verde',
      drawBlue: 'Azul',
      drawPink: 'Rosa',
      drawPenHow: 'Desenhe na página com o mouse, uma caneta ou o dedo.',
      drawShapeHow: 'Arraste na página para desenhar.',
      drawNoteHow: 'Escolha um lugar na página e escreva sua nota.',
      drawAddHow: 'Escolha o que adicionar e arraste até o lugar certo.',
      drawCodeHow: 'Digite um endereço. O celular abre o endereço ao ler o código.',
      drawSelectHow: 'Selecione um desenho para mover, mudar ou remover.',
      drawHides:
        'Isto não esconde nada: as palavras de baixo ainda podem ser copiadas. “Tarjar um PDF” remove de verdade.',
      drawNoteText: 'Sua nota',
      drawNoteNamed: 'Nota: {text}',
      drawEmptyNote: 'Há uma nota vazia. Escreva algo nela ou remova.',
      drawApproved: 'Aprovado',
      drawPaid: 'Pago',
      drawDraft: 'Rascunho',
      drawToday: 'Data de hoje',
      drawOwnStamp: 'Imagem do seu carimbo',
      drawChooseImage: 'Escolha uma imagem',
      drawImageNumber: 'Imagem {number}',
      drawLink: 'Endereço de site ou e-mail',
      drawAddCode: 'Adicionar QR code',
      drawNoLink: 'Digite um endereço de site, como example.com, ou um e-mail.',
      drawLongLink:
        'Este endereço é longo demais para um QR code que o celular consiga ler. Use um mais curto.',
      drawTooMany: 'Um arquivo pode ter até {count} desenhos. Remova um para adicionar outro.',
      readerView: 'Exibição',
      readerSearch: 'Buscar',
      readerSearchFor: 'Buscar no PDF',
      readerPrevious: 'Resultado anterior',
      readerNext: 'Próximo resultado',
      readerFound: '{at} de {count}',
      readerSearching: 'Buscando…',
      readerNone: 'Não está no texto deste PDF',
      readerNoText: 'Este PDF não tem texto para buscar. Talvez seja uma digitalização.',
      readerContents: 'Sumário',
      readerNoContents: 'Este PDF não tem sumário.',
      readerGoTo: 'Ir para a página {page}',
      readerLink: 'Link',
      readerAddress: 'Link para {address}',
      readerAddressHow: 'Este link leva para fora do PDF. Copie e abra em uma nova aba.',
      readerCopy: 'Copiar link',
      readerHelp:
        'Arraste sobre as palavras para copiá-las. Ctrl+F busca, e Ctrl com mais, menos ou 0 muda o zoom. Page Up e Page Down rolam a página, e Home e End vão para a primeira e a última. Para imprimir, salve o arquivo e imprima a partir dele.',
      // Pages from elsewhere, and pages as a file of their own.
      addPages: 'Adicionar páginas',
      addWhere: 'Onde',
      addBefore: 'Antes da página {page}',
      addAfter: 'Depois da página {page}',
      addBlank: 'Página em branco',
      addFiles: 'PDF ou imagens',
      addOut: 'Não adicionar',
      addLocked: 'Digite a senha do PDF adicionado ou não o adicione.',
      addName: 'Página adicionada, na posição {position}',
      addDone: {
        one: '{count} página adicionada.',
        many: '{count} páginas adicionadas.',
        other: '{count} páginas adicionadas.',
      },
      addSave: 'Salvar algumas páginas',
      addSaveHow:
        'Marque as páginas pequenas ou digite os números delas. Elas viram um PDF novo, com tudo o que você adicionou.',
      addSaveNow: 'Salvar como PDF novo',
      addPick: 'Selecionar a página {page}',
    },
  },
  variants: {},
};
