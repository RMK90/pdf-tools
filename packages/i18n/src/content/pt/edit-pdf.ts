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
      'Assine em “Assinatura”, e mova, gire ou exclua páginas em “Páginas”.',
      'Clique em Salvar alterações e baixe.',
    ],
    faq: [
      {
        question: 'Posso mudar o texto que já está no PDF?',
        answer:
          'Sim, uma linha por vez e com a fonte do arquivo. A fonte precisa ter todas as letras que você digitar, e a linha precisa de espaço. Digitalizações, imagens e texto em árabe não podem ser alterados.',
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
      'Ao mover ou excluir uma página, perdem-se os anexos, o título, o autor e as tags para leitores de tela. As outras mudanças mantêm tudo isso.',
      'Links, marcadores e campos continuam funcionando depois de mover páginas. Os de uma página excluída vão embora com ela.',
      'Se o PDF precisa de senha, o arquivo novo abre com a mesma. Uma assinatura digital que já esteja no arquivo deixa de ser válida.',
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
    },
  },
  variants: {},
};
