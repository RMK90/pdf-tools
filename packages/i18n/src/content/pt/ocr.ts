import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const ocr: LocalContent = {
  page: {
    title: 'OCR PDF grátis online - tornar PDF pesquisável',
    description:
      'Torne um PDF escaneado pesquisável para achar e copiar o texto, ou extraia o texto de uma imagem. Grátis, sem cadastro e sem envio.',
    h1: 'Tornar pesquisável um PDF digitalizado',
    intro:
      'Receba uma cópia do seu PDF com texto que você pode pesquisar, selecionar e copiar. A aparência das páginas não muda.',
    howTo: [
      'Escolha um PDF escaneado, ou imagens das páginas.',
      'A leitura começa automaticamente.',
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
          'Não. Cada página continua sendo uma imagem, com um texto invisível por cima para pesquisar e copiar. Para mudar as palavras, copie o texto para um editor.',
        next: { text: 'Para editar o texto no Word, use {page}.', tool: 'pdf-to-word/scan' },
      },
      {
        question: 'Quais idiomas ele lê?',
        answer:
          'Português, inglês, espanhol, francês, alemão, italiano e árabe. Se as suas páginas têm dois deles, escolha o segundo antes de escolher o arquivo.',
      },
      {
        question: 'Este OCR PDF gratuito tem limite de páginas?',
        answer:
          'Não, nem de arquivos por dia. Um arquivo pode ter até 500 MB. Arquivos longos demoram, principalmente no celular.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer:
          'Não. Ele é lido no seu dispositivo. Só os dados do idioma são baixados, antes de você escolher um arquivo.',
      },
    ],
    goodToKnow: [
      'As páginas que já têm texto não mudam.',
      'Várias imagens formam um só PDF, com uma página para cada uma.',
      'Uma página virada de lado não pode ser lida. Gire antes com “Girar páginas”.',
      'Você pode parar a qualquer momento e ficar com as páginas já lidas.',
      'A assinatura digital é removida, porque a cópia não é mais o arquivo assinado.',
    ],
  },
  name: 'OCR PDF',
  summary: 'Torne um PDF escaneado pesquisável.',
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
      failed: 'Falha ao baixar.',
      retry: 'Tentar de novo',
      second: 'Segundo idioma',
      none: 'Nenhum',
      choice: '{language} ({size})',
      hint: 'Só para páginas em dois idiomas. As outras são lidas um pouco pior com ele.',
      digits: 'Os algarismos ٠ a ٩ muitas vezes são lidos errado. Confira cada número.',
      waiting:
        'Os dados do idioma ainda estão sendo baixados. Seu arquivo será lido assim que chegarem.',
      lost: 'Os dados do idioma não foram baixados, então seu arquivo ainda não foi lido. Verifique sua conexão.',
      firstOnly:
        'Só o primeiro arquivo foi adicionado. Você pode escolher várias imagens juntas, mas só um PDF por vez.',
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
        'A página {pages} já tinha texto e não mudou.',
        'As páginas {pages} já tinham texto e não mudaram.',
      ),
      withoutWords: plural(
        'Nenhum texto foi encontrado na página {pages}.',
        'Nenhum texto foi encontrado nas páginas {pages}.',
      ),
      notReached: plural(
        'A página {pages} não foi lida, porque você parou.',
        'As páginas {pages} não foram lidas, porque você parou.',
      ),
      givenUp: plural(
        'Ler a página {pages} levaria tempo demais, por isso ela ficou como estava. Uma digitalização mais limpa pode ajudar.',
        'Ler as páginas {pages} levaria tempo demais, por isso elas ficaram como estavam. Uma digitalização mais limpa pode ajudar.',
      ),
      check: 'Confira o texto antes de usá-lo, principalmente nomes e números.',
      save: 'Salvar como TXT',
      hasTextTitle: 'Este arquivo já tem texto',
      hasText:
        'Você já pode pesquisar e copiar o texto de todas as páginas: não havia nada para ler.',
      noWordsTitle: 'Nenhum texto foi encontrado',
      noWords:
        'Não encontramos palavras legíveis. Não há cópia para baixar, porque ela não teria nada de novo.',
      otherLetters:
        'As páginas podem estar em outro idioma. Adicione-o como segundo idioma e escolha o arquivo de novo. Não há cópia para baixar, porque ela não teria nada de novo.',
      turned:
        'Parece que uma página está de lado ou de cabeça para baixo. Gire com “Girar páginas” e escolha o arquivo de novo. Não há cópia para baixar, porque ela não teria nada de novo.',
      addLanguage: 'Adicionar um idioma',
      refusedTitle: 'O PDF não passou na verificação',
      refused:
        'A cópia ficaria diferente do seu arquivo, então não pode ser baixada. O original não mudou. Você ainda pode copiar o texto.',
      refusedAt:
        'A cópia não passou na verificação na página {page}, então não pode ser baixada. O original não mudou. Você ainda pode copiar o texto.',
    },
  },
  variants: {},
};
