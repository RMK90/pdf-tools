import type { LocalContent } from '../types.ts';

export const sign: LocalContent = {
  page: {
    title: 'Assinar PDF online grátis - sem cadastro',
    description:
      'Assine um PDF online: desenhe sua assinatura, digite seu nome ou use uma imagem dela, com data se precisar. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Assinar um PDF',
    intro:
      'Desenhe sua assinatura, digite seu nome ou adicione uma foto da sua assinatura. É uma assinatura visual, como tinta no papel, e não uma assinatura com certificado.',
    howTo: [
      'Desenhe ou digite sua assinatura, ou adicione uma imagem dela.',
      'Arraste para o lugar e ajuste o tamanho. Coloque a data, se precisar.',
      'Clique em Assinar PDF e baixe.',
    ],
    faq: [
      {
        question: 'É uma assinatura digital, como a do gov.br?',
        answer:
          'Não. É visual, sem certificado digital, e não substitui a do gov.br. Não prova quem assinou nem que o arquivo continua igual. Se basta, depende da lei e de quem recebe.',
      },
      {
        question: 'Posso assinar várias páginas?',
        answer:
          'Sim. Coloque a assinatura de novo em outra página, ou use “Em todas as páginas” para repetir no mesmo lugar em todas.',
      },
      {
        question: 'Como uso uma foto da minha assinatura?',
        answer:
          'Assine com caneta escura em papel branco e tire a foto com boa luz. Dá para remover o papel e deixar só a tinta.',
      },
      {
        question: 'Meu arquivo ou minha assinatura são enviados para algum servidor?',
        answer:
          'Não. Os dois ficam no seu dispositivo, e a assinatura some quando você fecha a página.',
      },
    ],
    goodToKnow: [
      'Seu nome pode ter acentos e cedilha. Há um só estilo de letra.',
      'A assinatura passa a fazer parte da página. Ela não se move como um comentário, mas um editor de PDF ainda poderia alterá-la.',
      'Uma assinatura com certificado que já exista deixa de ser válida. Coloque primeiro a visual e assine com certificado por último.',
      'Se pedirem um certificado digital, use um serviço que emita certificados.',
      'O documento é um formulário? Preencha primeiro e assine no final.',
    ],
  },
  name: 'Assinar PDF',
  summary: 'Desenhe ou digite sua assinatura em um PDF.',
  keywords: [
    'assinatura',
    'rubrica',
    'iniciais',
    'assinatura eletrônica',
    'fazer assinatura',
    'contrato',
  ],
  labels: {
    start: 'Assinar PDF',
    working: 'Assinando…',
    done: 'Seu PDF está pronto',
    options: {},
  },
  variants: {},
};
