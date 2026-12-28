import type { LocalContent } from '../types.ts';

export const metadata: LocalContent = {
  page: {
    title: 'Remover ou editar metadados de PDF grátis',
    description:
      'Remova os metadados de um PDF antes de compartilhar, ou edite título, autor, assunto e palavras-chave. Grátis, sem cadastro e sem enviar nada.',
    h1: 'Editar ou remover os metadados de um PDF',
    intro:
      'Um PDF pode revelar quem o fez, quando e com qual programa. Aqui você pode ver os metadados do PDF, mudar ou limpar os metadados que quiser. Nada é enviado.',
    howTo: [
      'Edite título, autor, assunto ou palavras-chave, ou escolha “Remover tudo”.',
      'Clique em Salvar alterações e baixe.',
    ],
    faq: [
      {
        question: 'O que “Remover tudo” apaga?',
        answer:
          'Título, autor, assunto, palavras-chave, datas e o programa usado. Também os dados de câmera e de edição das páginas e imagens.',
      },
      {
        question: 'O que não é removido?',
        answer:
          'O que está nas páginas: nomes no texto, assinaturas, comentários com o autor, campos, marcadores e anexos. Confira tudo isso antes de compartilhar o arquivo.',
        next: {
          text: 'Para ver comentários, anexos e texto oculto, e removê-los: {page}',
          tool: 'inspect',
        },
      },
      {
        question: 'Por que outro programa mostrava outro título?',
        answer:
          'Alguns arquivos guardam o título em dois lugares, e cada programa olha um. Ao salvar aqui, só fica o que você vê.',
      },
      {
        question: 'Meu arquivo é enviado para algum servidor?',
        answer: 'Não. Ele é lido e alterado no seu dispositivo.',
      },
    ],
    goodToKnow: [
      'As páginas ficam exatamente iguais.',
      'O nome do arquivo não é limpo: ele pode conter um nome ou uma data, então mude se precisar.',
      'Uma assinatura digital deixa de ser válida, e um arquivo PDF/A perde a indicação PDF/A.',
      'Para ocultar nomes escritos nas páginas, use “Tarjar um PDF”.',
      'Deixe um campo vazio para remover só esse dado.',
    ],
  },
  name: 'Editar metadados',
  summary: 'Edita título e autor, ou remove todos os metadados.',
  keywords: [
    'ver metadados pdf',
    'limpar metadados pdf',
    'propriedades',
    'autor',
    'título',
    'privacidade',
    'informação oculta',
  ],
  labels: {
    start: 'Salvar alterações',
    working: 'Salvando…',
    done: 'Seu PDF está pronto',
    options: {
      what: {
        label: 'O que fazer',
        choices: { edit: 'Editar metadados', remove: 'Remover tudo' },
      },
    },
  },
  variants: {},
};
