import type { LocalContent } from '../types.ts';

export const editPdf: LocalContent = {
  page: {
    title: 'Editar PDF online grátis - sem cadastro',
    description:
      'Edite um PDF online: adicione texto, assine, preencha formulários e mova, gire ou exclua páginas. Grátis, sem cadastro e sem enviar seu arquivo.',
    h1: 'Editar um PDF',
    intro:
      'Adicione texto, assine, preencha formulários e organize as páginas de um PDF, e salve tudo em um só arquivo.',
    howTo: [
      'Clique na página ou em um campo e digite.',
      'Assine em “Assinatura”, e adicione, mova, gire ou exclua páginas em “Páginas”.',
      'Clique em Salvar alterações e baixe.',
    ],
    faq: [
      {
        question: 'Posso mudar o texto que já está no PDF?',
        answer:
          'Sim, uma linha por vez, se a fonte do arquivo tiver todas as letras digitadas e houver espaço. Digitalizações, imagens e texto em árabe não podem ser alterados.',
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
      'Os campos de assinatura ficam vazios, e os totais de um formulário não são calculados. Digite você mesmo.',
      'Até 500 textos e marcas por arquivo e 1.000 caracteres por caixa de texto.',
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
        other: '{words} ainda está nas páginas {pages}.',
      },
      lineLeftUnseen:
        'O título, um marcador, um comentário ou um campo de formulário também tem {words}.',
      lineRedact: 'Para remover palavras do arquivo inteiro, use “Tarjar PDF”.',
      lineRefused:
        'As linhas novas não ficaram certas no arquivo final. Mude menos linhas ou mantenha as antigas.',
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
