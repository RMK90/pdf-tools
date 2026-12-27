import type { LocalContent } from '../types.ts';

export const fillForm: LocalContent = {
  page: {
    title: 'Preencher PDF online grátis - formulários sem cadastro',
    description:
      'Preencha os campos de um formulário PDF na própria página, com acentos e cedilha. Grátis, sem cadastro, e o que você digita não sai do dispositivo.',
    h1: 'Preencher um formulário PDF',
    intro:
      'Você pode preencher um PDF pelo celular ou pelo computador, direto na página. Deixe os campos editáveis ou fixe as respostas para que ninguém mude. Nada é enviado.',
    howTo: [
      'Preencha os campos. Tab passa para o próximo.',
      'Escolha se as respostas ainda poderão ser alteradas.',
      'Clique em Salvar alterações e baixe.',
    ],
    faq: [
      {
        question: 'Por que meu formulário não tem campos?',
        answer:
          'Ele só parece um formulário: as linhas e os quadradinhos são desenhos. Use “Escrever em um PDF” para colocar texto por cima.',
      },
      {
        question: 'Por que alguns formulários oficiais não funcionam aqui?',
        answer:
          'Eles usam o formato XFA, e muitas vezes só mostram “Please wait”. Poucos programas conseguem abrir. Peça um formulário PDF comum a quem enviou.',
      },
      {
        question: 'Os totais são calculados?',
        answer:
          'Não. Para sua segurança, os scripts de um documento nunca são executados aqui. Digite os totais e confira as respostas, porque o formulário não vai fazer isso.',
      },
      {
        question: 'O que eu digito é enviado para algum servidor?',
        answer:
          'Não. O formulário é preenchido e salvo no seu dispositivo, e suas respostas não são armazenadas.',
      },
    ],
    goodToKnow: [
      'Respostas fixadas viram texto comum. Ninguém muda com um clique.',
      'Se você editar o campo em outro programa, ele pode usar outra fonte.',
      'Os campos de assinatura ficam vazios. Para preencher e assinar, use depois “Assinar um PDF”.',
      'Os campos que um script calcularia mantêm o valor que tinham.',
    ],
  },
  name: 'Preencher formulário',
  summary: 'Preenche os campos de um formulário PDF.',
  keywords: [
    'preencher pdf pelo celular',
    'campos',
    'ficha',
    'requerimento',
    'completar',
    'preencher e assinar',
    'formulários',
  ],
  labels: {
    start: 'Salvar alterações',
    working: 'Salvando…',
    done: 'Seu PDF está pronto',
    options: { flatten: { label: 'Fixar as respostas, para que não possam ser editadas' } },
  },
  variants: {},
};
