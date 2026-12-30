import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF grátis online - tornar PDF pesquisável',
    description:
      'Transforme um PDF escaneado em um PDF com texto que você pode pesquisar e copiar, ou tire o texto de imagens. Grátis e sem cadastro.',
    h1: 'Tornar pesquisável um PDF digitalizado',
    intro:
      'Com este OCR PDF gratuito, você recebe uma cópia do seu PDF escaneado com texto para pesquisar, selecionar e copiar. As páginas parecem as mesmas. Também dá para salvar só o texto, ou passar uma imagem para texto. Nada é enviado.',
    howTo: [
      'Escolha um PDF escaneado, ou imagens das páginas.',
      'Espere. A leitura começa sozinha.',
      'Baixe o PDF, ou copie o texto.',
    ],
    faq: [
      {
        question: 'O que não dá para ler?',
        answer:
          'Texto escrito à mão, impressos antigos e fotos ruins: escuras, borradas ou tortas. O árabe com todas as vogais é lido com mais erros, sobretudo nas vogais. Confira sempre nomes e números.',
      },
      {
        question: 'Posso editar o PDF depois?',
        answer:
          'Não. A página continua sendo uma imagem, com um texto invisível por cima para pesquisar e copiar. Para mudar as palavras, copie o texto para um editor.',
        next: { text: 'Para editar o texto no Word, use {page}.', tool: 'pdf-to-word/scan' },
      },
      {
        question: 'Quais idiomas ele lê?',
        answer:
          'Português, inglês, espanhol, francês, alemão, italiano e árabe. Se as suas páginas têm dois deles, escolha o segundo antes de escolher o arquivo.',
      },
      {
        question: 'Há limite de páginas?',
        answer:
          'Não, nem de arquivos por dia. Um arquivo pode ter até 500 MB. Arquivos longos demoram, principalmente no celular.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. Ele é lido no seu dispositivo. Só o idioma é carregado, antes de você escolher um arquivo.',
      },
    ],
    goodToKnow: [
      'As páginas que já têm texto ficam como estão.',
      'Várias imagens formam um só PDF, com uma página para cada uma.',
      'Uma página deitada não pode ser lida. Gire antes com “Girar páginas”.',
      'Você pode parar a qualquer momento e ficar com as páginas já lidas.',
      'A assinatura digital é removida, porque a cópia não é mais o arquivo assinado.',
    ],
  },
  name: 'PDF pesquisável',
  summary: 'Lê o texto de páginas escaneadas, para pesquisar e copiar.',
  keywords: [
    'ocr',
    'ocr pdf gratuito',
    'pdf escaneado para texto',
    'pdf digitalizado',
    'imagem para texto',
    'reconhecimento de texto',
    'scanner',
  ],
  labels: {
    start: 'Ler o texto',
    working: 'Lendo o texto…',
    done: 'Seu PDF pesquisável',
    options: {},
    says: {
      language: 'Idioma das páginas: {language} ({size})',
      languageWith:
        'Idioma das páginas: {language} ({size}), com {helper} ({helperSize}) para números e letras latinas',
      loading: 'Carregando…',
      ready: 'Pronto',
      failed: 'Não carregou.',
      retry: 'Tentar de novo',
      second: 'Segundo idioma',
      none: 'Nenhum',
      choice: '{language} ({size})',
      hint: 'Só para páginas em dois idiomas. As outras são lidas um pouco pior com ele.',
      digits: 'Os algarismos ٠ a ٩ muitas vezes são lidos errado. Confira cada número.',
      waiting: 'O idioma ainda está carregando. Seu arquivo será lido assim que ele chegar.',
      lost: 'O idioma não carregou, então seu arquivo ainda não foi lido. Verifique sua conexão.',
      firstOnly:
        'Só o primeiro arquivo foi aceito. Várias imagens podem ir juntas, mas os PDFs vão um por vez.',
      read: '{done} de {total} páginas lidas',
      stop: 'Parar e ficar com estas páginas',
      added: plural(
        'Agora você pode pesquisar e copiar o texto de {count} página.',
        'Agora você pode pesquisar e copiar o texto de {count} páginas.',
      ),
      unread: plural(
        'A página {pages} foi difícil de ler. Pode faltar muito texto.',
        'As páginas {pages} foram difíceis de ler. Pode faltar muito texto.',
      ),
      hadText: plural(
        'A página {pages} já tinha texto e ficou como estava.',
        'As páginas {pages} já tinham texto e ficaram como estavam.',
      ),
      withoutWords: plural(
        'Nenhum texto foi encontrado na página {pages}.',
        'Nenhum texto foi encontrado nas páginas {pages}.',
      ),
      notReached: plural(
        'A página {pages} não foi lida, porque você parou.',
        'As páginas {pages} não foram lidas, porque você parou.',
      ),
      check: 'Confira o texto antes de usá-lo, principalmente nomes e números.',
      save: 'Salvar como TXT',
      hasTextTitle: 'Este arquivo já tem texto',
      hasText:
        'Todas as páginas têm texto que você pode pesquisar e copiar: não havia nada para ler.',
      noWordsTitle: 'Nenhum texto foi encontrado',
      noWords:
        'Não encontramos palavras que dê para ler. Não há cópia, porque ela não teria nada de novo.',
      otherLetters:
        'As páginas podem estar em outro idioma. Adicione-o como segundo idioma e escolha o arquivo de novo. Não há cópia, porque ela não teria nada de novo.',
      turned:
        'Parece que uma página está deitada ou de cabeça para baixo. Gire com “Girar páginas” e escolha o arquivo de novo. Não há cópia, porque ela não teria nada de novo.',
      addLanguage: 'Adicionar um idioma',
      refusedTitle: 'O PDF não passou na verificação',
      refused:
        'A cópia não ficaria igual ao seu arquivo, então você não a recebe. O original não mudou. Você ainda pode levar o texto.',
      refusedAt:
        'A cópia falhou na página {page}, então você não a recebe. O original não mudou. Você ainda pode levar o texto.',
    },
  },
  variants: {},
};
