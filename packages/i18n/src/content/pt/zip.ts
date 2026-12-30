import type { LocalContent } from '../types.ts';

const plural = (one: string, other: string) => ({ one, many: other, other });

export const zip: LocalContent = {
  page: {
    title: 'PDF para ZIP grátis - compactar arquivos online',
    description:
      'Passe de PDF para ZIP ou junte qualquer tipo de arquivo em um só. Coloque uma senha ou faça o ZIP caber em um e-mail. Grátis e sem enviar nada.',
    h1: 'PDF para ZIP',
    intro:
      'Junte PDFs, fotos e qualquer outro arquivo em um único ZIP. Coloque uma senha ou reduza os arquivos para caberem em um e-mail.',
    howTo: [
      'Adicione seus arquivos, de qualquer tipo.',
      'Escolha uma senha, se precisar.',
      'Clique em Criar ZIP e baixe.',
    ],
    faq: [
      {
        question: 'O que um ZIP não consegue fazer?',
        answer:
          'Ele quase não reduz PDFs e fotos, que já estão comprimidos. E a senha não oculta os nomes dos arquivos, a menos que você marque “Ocultar também os nomes dos arquivos”.',
      },
      {
        question: 'Quais programas abrem um ZIP com senha?',
        answer:
          'No Windows, um programa como o 7-Zip: o próprio Windows não consegue abrir. No celular, um aplicativo. No Mac, pode ser preciso um programa como o Keka.',
      },
      {
        question: 'Como compactar arquivos para enviar por email?',
        answer:
          'Em “Mais opções”, escolha o limite do seu e-mail. PDFs e fotos perdem qualidade de imagem até o ZIP caber. Se não for possível, nenhum arquivo é alterado, e você pode criar vários ZIPs.',
      },
      {
        question: 'Meus arquivos são enviados para algum servidor?',
        answer: 'Não. O ZIP é criado no seu dispositivo, e a senha não sai dele.',
      },
    ],
    goodToKnow: [
      'Os anexos podem ficar 37% maiores no envio. Por isso, para um limite de 25 MB, o ZIP tem no máximo 18,2 MB.',
      'A senha aceita até 99 letras inglesas, números e símbolos. Com outras letras, cada programa age de um jeito.',
      'Os dados ocultos são removidos de PDF, JPG, PNG e WebP. Arquivos do Word, vídeos e outros não são verificados.',
      'Nomes repetidos recebem um número, como report (2).pdf.',
      'Até 1.000 arquivos e 500 MB de uma vez. Adicione os arquivos, não as pastas.',
    ],
  },
  name: 'Criar ZIP',
  summary: 'Junte seus arquivos em um único ZIP.',
  keywords: [
    'compactar arquivos para enviar por email',
    'compactar arquivos',
    'criar zip',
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
        choices: { none: 'Sem senha', aes: 'Com senha' },
        hints: {
          none: 'Qualquer pessoa pode abrir.',
          aes: 'AES-256. Para abrir, é preciso um programa como o 7-Zip no Windows e um aplicativo no celular.',
        },
      },
      hideNames: { label: 'Ocultar também os nomes dos arquivos' },
      email: {
        label: 'Caber em um e-mail',
        choices: {
          off: 'Qualquer tamanho',
          mb10: '10 MB',
          mb20: '20 MB',
          mb25: '25 MB',
          other: 'Outro tamanho',
        },
      },
      megabytes: { label: 'Limite do e-mail em MB' },
      thinScans: {
        label:
          'Permitir menos de 120 pixels por polegada nas digitalizações: letras pequenas podem ficar difíceis de ler',
      },
      clean: { label: 'Remover os dados ocultos dos PDFs e os dados da câmera das fotos' },
    },
    says: {
      folder: 'É uma pasta ou não pode ser lido. Adicione os arquivos.',
      letters: 'Use só letras inglesas, números e símbolos, no máximo 99.',
      leftTitle: 'Alguns arquivos ainda têm dados ocultos',
      leftWhy:
        'Nenhum ZIP foi criado ainda. Não foi possível remover os dados ocultos destes arquivos:',
      'why-locked': 'Precisa de uma senha para abrir.',
      'why-signed': 'Tem uma assinatura digital, que seria perdida.',
      'why-kind': 'Este formato de imagem não é compatível.',
      'why-refused': 'Não foi possível criar uma cópia sem dados ocultos.',
      leaveOut: plural('Deixar este arquivo de fora', 'Deixar estes arquivos de fora'),
      asTheyAre: plural('Adicionar sem alterar', 'Adicionar sem alterar'),
      packed: plural('{count} arquivo, {size} no total', '{count} arquivos, {size} no total'),
      'opens-none': 'Windows, macOS, iPhone e Android abrem sem outro programa.',
      'opens-aes':
        'Tem senha (AES-256). Para abrir, é preciso um programa como o 7-Zip no Windows e um aplicativo no celular.',
      fits: 'Cabe em um e-mail de {limit}.',
      tooLarge:
        'Não cabe em um e-mail de {limit}. O ZIP tem {size} e pode ter no máximo {room}. Envie menos arquivos de cada vez.',
      smaller: plural('{count} arquivo foi reduzido', '{count} arquivos foram reduzidos'),
      change: 'De {before} para {after}, {saving} menor',
      nothingSmaller: 'Nenhum arquivo precisou ser reduzido.',
      noneSmaller: 'Nenhum arquivo foi reduzido.',
      cleaned: plural(
        '{count} PDF ou imagem foi verificado, e os dados ocultos encontrados foram removidos.',
        '{count} PDFs e imagens foram verificados, e os dados ocultos encontrados foram removidos.',
      ),
      others: plural(
        '{count} arquivo de outro tipo não foi verificado. Ele pode ter dados ocultos.',
        '{count} arquivos de outro tipo não foram verificados. Eles podem ter dados ocultos.',
      ),
      packedAsTheyWere: 'Adicionados com seus dados ocultos',
      wereLeftOut: 'Fora do ZIP',
      twoSteps:
        'Os nomes dos arquivos estão ocultos. Para abrir, extraia com a senha o ZIP que está dentro e depois abra esse.',
      sizeTitle: 'Não cabe em um único e-mail',
      sizeWhy:
        'Nenhum ZIP foi criado ainda, e nenhum arquivo foi alterado. Para um e-mail de {limit}, ele pode ter no máximo {room}. Mesmo com cada arquivo reduzido ao máximo, teria {least}.',
      tooLargeAlone: plural(
        'Este arquivo é grande demais para um e-mail, mesmo reduzido ao máximo. Criar vários ZIPs não resolve, então ele ficaria de fora:',
        'Estes arquivos são grandes demais para um e-mail, mesmo reduzidos ao máximo. Criar vários ZIPs não resolve, então eles ficariam de fora:',
      ),
      mustShrink: plural(
        'Para caber em um e-mail, este arquivo precisa ser reduzido:',
        'Para caber em um e-mail, estes arquivos precisam ser reduzidos:',
      ),
      scansKept:
        'As digitalizações mantêm pelo menos 120 pixels por polegada. Você pode mudar isso em “Mais opções”.',
      sendSeveral: plural(
        'Criar {count} ZIP para e-mail',
        'Criar {count} ZIPs, um para cada e-mail',
      ),
      sendOne: plural('Adicionar sem alterar, {size}', 'Criar um só ZIP mesmo assim, {size}'),
      severalDone: plural('Seu ZIP está pronto', 'Seus {count} ZIPs estão prontos'),
      eachFits: plural(
        'Cabe em um e-mail de {limit}.',
        'Cada ZIP cabe em um e-mail de {limit}. Envie um em cada e-mail.',
      ),
      stayedOut: plural(
        'Fora dos ZIPs, por ser grande demais para um e-mail',
        'Fora dos ZIPs, por serem grandes demais para um e-mail',
      ),
      changeScans:
        'De {before} para {after}, {saving} menor. As digitalizações dele têm agora {dpi} pixels por polegada.',
      saveAll: plural('Salvar o ZIP', 'Salvar os {count} ZIPs'),
      mayAsk: 'Seu navegador pode perguntar se você permite vários downloads.',
      oneOf: 'arquivos {number} de {total}.zip',
    },
  },
  variants: {},
};
