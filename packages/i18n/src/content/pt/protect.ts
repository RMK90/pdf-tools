import type { LocalContent } from '../types.ts';

export const protect: LocalContent = {
  page: {
    title: 'Proteger PDF com senha grátis - colocar senha em PDF',
    description:
      'Proteja um PDF com senha e criptografia AES-256, para que ele só abra com ela. Grátis, sem cadastro e sem enviar seu arquivo a lugar nenhum.',
    h1: 'Proteger um PDF com senha',
    intro:
      'Coloque uma senha em um PDF para que ninguém abra sem ela. Você também pode limitar a impressão, a cópia e a edição. Nada é enviado.',
    howTo: [
      'Digite uma senha duas vezes.',
      'Escolha o que quer limitar, se precisar.',
      'Clique em Proteger PDF e baixe.',
    ],
    faq: [
      {
        question: 'A proteção é segura?',
        answer:
          'Sim. O arquivo é criptografado com AES-256, o máximo que um PDF permite. Ela vale tanto quanto sua senha, então use uma longa e difícil de adivinhar.',
      },
      {
        question: 'E se eu esquecer a senha?',
        answer:
          'Ninguém vai conseguir abrir o arquivo, nem nós. A senha não fica guardada em lugar nenhum, então mantenha o original em um lugar seguro.',
      },
      {
        question: 'Os limites para imprimir e copiar funcionam?',
        answer:
          'Só nos programas que os respeitam. Quem tem a senha pode achar um que não respeite, então confie na senha, e não nos limites.',
      },
      {
        question: 'Meu arquivo ou minha senha são enviados para algum servidor?',
        answer: 'Não. O arquivo é criptografado no seu dispositivo, e a senha não sai dele.',
      },
    ],
    goodToKnow: [
      'Para trocar a senha de um PDF protegido, abra o arquivo aqui com a atual e defina uma nova.',
      'Uma assinatura digital deixa de ser válida. Proteja o arquivo primeiro e assine depois.',
      'A senha aceita até 127 letras e números. Alguns programas têm problemas com emojis, acentos e cedilha.',
      'Mande a senha por outro caminho que não o do arquivo, como uma ligação ou uma mensagem.',
      'Juntar ou converter o arquivo depois pode tirar a senha, então proteja por último.',
    ],
  },
  name: 'Proteger PDF',
  summary: 'Coloca uma senha em um PDF.',
  keywords: [
    'colocar senha em pdf',
    'criptografar',
    'bloquear',
    'trancar',
    'segurança',
    'AES',
    'cadeado',
  ],
  labels: {
    start: 'Proteger PDF',
    working: 'Criptografando…',
    done: 'Seu PDF está pronto',
    options: {
      noPrinting: { label: 'Não permitir imprimir' },
      noCopying: { label: 'Não permitir copiar texto nem imagens' },
      noEditing: { label: 'Não permitir editar, comentar nem preencher formulários' },
    },
  },
  variants: {},
};
