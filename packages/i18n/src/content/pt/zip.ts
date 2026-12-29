import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const zip: LocalContent = {
  page: {
    title: 'PDF para ZIP grátis - compactar arquivos online',
    description:
      'Passe de PDF para ZIP ou junte qualquer tipo de arquivo em um só. Coloque uma senha ou faça o ZIP caber em um e-mail. Grátis e sem enviar nada.',
    h1: 'PDF para ZIP',
    intro:
      'Junte PDFs, fotos, documentos e qualquer outro arquivo em um único ZIP. Você pode colocar uma senha ou compactar arquivos para enviar por email.',
    howTo: [
      'Adicione seus arquivos, de qualquer tipo.',
      'Escolha uma senha, se precisar.',
      'Clique em Criar ZIP e baixe.',
    ],
    faq: [
      {
        question: 'O que um ZIP não consegue fazer?',
        answer:
          'Sozinho, ele quase não diminui PDFs e fotos, que já estão comprimidos. Também não esconde os nomes dos arquivos: qualquer pessoa os vê, mesmo com senha.',
      },
      {
        question: 'Qual senha devo escolher?',
        answer:
          'A forte (AES-256) para tudo o que é privado. O Windows não a abre sozinho: é preciso um programa como o 7-Zip. A fraca abre no Windows 10, mas pode ser quebrada.',
      },
      {
        question: 'Como faço o ZIP caber em um e-mail?',
        answer:
          'Em “Mais opções”, escolha o limite do seu e-mail. PDFs e fotos perdem qualidade de imagem até o ZIP caber. O resto não muda. Se não couber, você é avisado.',
      },
      {
        question: 'Meus arquivos são enviados para algum servidor?',
        answer: 'Não. O ZIP é criado no seu dispositivo, e a senha não sai dele.',
      },
    ],
    goodToKnow: [
      'O e-mail pode aumentar os anexos em 37% no caminho. Por isso, para um e-mail de 25 MB, o ZIP tem no máximo 18,2 MB.',
      'No celular, um ZIP com senha forte precisa de um aplicativo. No Mac, pode precisar de um programa como o Keka.',
      'Os dados ocultos são removidos de PDF, JPG, PNG e WebP. Arquivos do Word, vídeos e outros não são verificados.',
      'Arquivos com o mesmo nome recebem um número, como report (2).pdf.',
      'Até 1.000 arquivos e 500 MB de uma vez. Adicione os arquivos, não as pastas.',
    ],
  },
  name: 'Criar ZIP',
  summary: 'Junte arquivos em um ZIP, com senha se quiser.',
  keywords: [
    'compactar arquivos para enviar por email',
    'compactar arquivos',
    'criar zip',
    'zip com senha',
    'zipar',
    'anexo',
    'aes',
    '7-zip',
  ],
  labels: {
    start: 'Criar ZIP',
    working: 'Compactando e verificando…',
    done: 'Seu ZIP está pronto',
    options: {
      password: {
        label: 'Senha',
        choices: { none: 'Sem senha', strong: 'Senha forte', weak: 'Senha fraca' },
        hints: {
          none: 'Qualquer pessoa pode abrir.',
          strong: 'AES-256. O Windows não abre sozinho: é preciso um programa como o 7-Zip.',
          weak: 'Abre no Windows 10 sem outro programa, e o Windows 11 pode recusar. Pode ser quebrada: não serve para arquivos privados.',
        },
      },
      email: {
        label: 'Caber em um e-mail',
        choices: {
          off: 'Qualquer tamanho',
          '10': '10 MB',
          '20': '20 MB',
          '25': '25 MB',
          other: 'Outro tamanho',
        },
      },
      megabytes: { label: 'Tamanho do e-mail em MB' },
      clean: { label: 'Remover antes os dados ocultos dos PDFs e os dados da câmera das fotos' },
    },
    says: {
      folder: 'É uma pasta ou não pode ser lido. Adicione os arquivos.',
      letters: 'Use só letras inglesas, números e sinais, no máximo 99.',
      leftTitle: 'Alguns arquivos ainda têm dados ocultos',
      leftWhy:
        'Ainda não há nenhum ZIP. Não foi possível remover os dados ocultos destes arquivos:',
      'why-locked': 'Precisa de uma senha para abrir.',
      'why-signed': 'Tem uma assinatura digital, que uma cópia alterada perderia.',
      'why-kind': 'Com este tipo de imagem não é possível aqui.',
      'why-refused': 'Não foi possível criar uma cópia sem dados ocultos.',
      leaveOut: plural('Deixar este arquivo de fora', 'Deixar estes arquivos de fora'),
      asTheyAre: plural('Incluir como está', 'Incluir como estão'),
      packed: plural('{count} arquivo, {size} no total', '{count} arquivos, {size} no total'),
      'opens-none': 'Windows, macOS, iPhone e Android abrem sem outro programa.',
      'opens-strong':
        'Com senha forte. Para abrir, o Windows precisa de um programa como o 7-Zip, e o celular, de um aplicativo.',
      'opens-weak':
        'Com senha fraca. O Windows 10 e o macOS abrem sem outro programa. Ela pode ser quebrada, então não confie nela.',
      fits: 'Cabe em um e-mail de {limit}.',
      tooLarge:
        'Não cabe em um e-mail de {limit}. Para isso pode ter {room}, e tem {size}. Envie menos arquivos de cada vez.',
      smaller: plural('{count} arquivo ficou menor', '{count} arquivos ficaram menores'),
      change: 'De {before} para {after}, {saving} menor',
      nothingSmaller: 'Nenhum arquivo precisou ficar menor.',
      nothingToShrink: 'Nenhum dos arquivos pôde ficar menor.',
      cleaned: plural(
        '{count} PDF ou imagem foi verificado, e os dados ocultos encontrados foram removidos.',
        '{count} PDFs e imagens foram verificados, e os dados ocultos encontrados foram removidos.',
      ),
      others: plural(
        '{count} arquivo de outro tipo não foi verificado. Ele pode ter dados ocultos.',
        '{count} arquivos de outro tipo não foram verificados. Eles podem ter dados ocultos.',
      ),
      packedAsTheyWere: 'Incluídos com seus dados ocultos',
      wereLeftOut: 'Fora do ZIP',
    },
  },
  variants: {},
};
