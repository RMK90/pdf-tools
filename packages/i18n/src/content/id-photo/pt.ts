import type { IdPhotoWords } from './types.ts';

export const pt: IdPhotoWords = {
  documents: {
    passport: 'Passaporte',
    'passport-online': 'Passaporte, pedido on-line',
    'id-card': 'Carteira de identidade (RG)',
    'id-card-online': 'Carteira de identidade, pedido on-line',
    visa: 'Visto',
    'visa-online': 'Visto, pedido on-line',
    'driving-licence': 'Carteira de motorista (CNH)',
    'driving-licence-online': 'Carteira de motorista, pedido on-line',
    'residence-permit': 'Autorização de residência',
    citizenship: 'Cidadania',
    'health-card': 'Cartão de saúde',
    'green-card': 'Green card',
    'dv-lottery': 'Loteria de vistos (DV)',
    'uscis-forms': 'Outros formulários do USCIS',
    'pr-card': 'Cartão de residente permanente',
    'pr-card-online': 'Residente permanente, on-line',
    'pan-photo': 'Foto PAN, com certificado digital',
    'pan-signature': 'Assinatura PAN, com certificado',
    'pan-card': 'Cartão PAN, formulário em papel',
    'police-clearance': 'Certidão policial, FRRO',
    'carte-vitale': 'Carte Vitale (cartão de saúde)',
    'transport-card': 'Cartão de transporte',
    'age-card': 'Cartão de comprovação de idade',
    'usual-photo': 'Foto 3x4 (fichas e carteirinhas)',
    'work-card': 'Carteira de trabalho',
    infantil: 'Foto “infantil”',
    credencial: 'Foto “credencial”',
    'military-card': 'Carteira militar',
    absher: 'Absher, pedido on-line',
    'work-permit': 'Autorização de trabalho',
    'emirates-id': 'Emirates ID',
    dni: 'DNI (identidade)',
    'nie-tie': 'NIE ou TIE',
  },
  notices: {
    'ca-passport':
      'O setor de passaportes do Canadá não recebe fotos feitas em casa: um fotógrafo precisa tirar. Sua foto ainda serve para outros cartões e formulários.',
    'de-documents':
      'Os órgãos alemães só recebem fotos digitais de um fotógrafo registrado ou do próprio terminal. Sua foto ainda serve para outros cartões e pedidos.',
    'fr-documents':
      'Os órgãos franceses só recebem fotos de um fotógrafo profissional ou de uma cabine autorizada. Sua foto ainda serve para outros cartões e pedidos.',
    'fr-licence':
      'O pedido on-line usa uma foto com código, de um fotógrafo ou de uma cabine autorizada. Sua foto ainda serve para outros cartões e pedidos.',
    'fr-vitale':
      'O seguro de saúde pede uma foto de um profissional ou de uma cabine autorizada. Sua foto ainda serve para outros cartões e pedidos.',
    'br-passport':
      'A Polícia Federal tira a foto do passaporte no atendimento. Só crianças menores de 5 anos levam uma, 5x7 com fundo branco.',
  },
  visas: { 'us-visa': 'Visto americano', schengen: 'Visto Schengen' },
  tool: {
    country: 'País',
    document: 'Documento',
    searched: 'Mais buscados',
    everyCountry: 'Todos os países e regiões',
    alternates: 'Cada órgão pode pedir um tamanho diferente: veja o seu formulário.',
    otherSize: 'Outro tamanho',
    sizes: 'Ou um tamanho',
    mm: '{size} mm',
    cm: '{size} cm',
    inch: '{size} pol.',
    pixels: '{pixels} pixels',
    atDpi: '{pixels} pixels a {dpi} dpi',
    asked: 'O tamanho que o órgão pede.',
    usual: 'O tamanho que costumam pedir. Confirme com o órgão.',
    hintLines: 'Mova a moldura até a cabeça ficar entre as linhas.',
    hintPlain: 'Mova a moldura até a parte que você quer manter.',
    top: 'Topo da cabeça',
    chin: 'Queixo',
    least: 'Arquivo a partir de (KB)',
    most: 'Arquivo até (KB)',
    form: 'Do meu formulário',
    formHint: 'Digite os números do seu formulário ou edital.',
    unit: 'Unidade',
    unitPixels: 'Pixels',
    unitCm: 'Centímetros',
    width: 'Largura',
    height: 'Altura',
    signature: 'É uma assinatura',
    within: 'O arquivo tem {size}, dentro dos seus limites.',
    tooSmall: 'O arquivo tem só {size}. Com {pixels} pixels, não dá para ficar maior.',
    tooLarge: 'O arquivo ainda tem {size}. Com {pixels} pixels, não dá para ficar menor.',
    sheet: 'Folha para imprimir',
    paper: 'Papel',
    paperInch: '4 × 6 polegadas',
    paperPhoto: '10 × 15 cm',
    paperA4: 'A4',
    fileType: 'Arquivo',
    sheetCount: 'Fotos na folha: {count}',
    sheetHint: 'Imprima em 100%, sem “ajustar à página”.',
    sheetSave: 'Baixar a folha',
  },
  tables: {
    byCountry: 'Tamanhos por país',
    other: 'Outros documentos',
    others: 'Outros países e regiões',
    newTab: 'abre em uma nova aba',
    marks: 'O que as marcas querem dizer',
    grades: {
      A: 'Sem marca: lemos o tamanho em uma página ou em um documento do próprio órgão.',
      B: '† Vem de um documento oficial que só vimos em resultados de busca ou que outra pessoa leu para nós.',
      C: '* É o tamanho que costumam pedir, segundo uma empresa que vende fotos. Confirme com o órgão antes de imprimir.',
    },
    caption:
      'Tamanhos da foto para passaporte, identidade e visto, largura por altura. Os pixels são a 300 dpi.',
    captionOther:
      'Tamanhos da foto para outros documentos, largura por altura. Os pixels são a 300 dpi.',
    source: 'Fonte, {date}',
    checked:
      'Conferimos a lista pela última vez em {date}. Os tamanhos sem * têm um link para a fonte, com o dia da leitura.',
    jump: 'Ir para um país',
    filter: {
      label: 'Procure um país ou documento',
      placeholder: 'Tente “Portugal” ou “visto”',
      found: 'Resultados: {count}',
      none: 'Nada encontrado. Tente o nome de um país.',
    },
    country: 'País',
    passport: 'Passaporte',
    idCard: 'Identidade',
    visa: 'Visto',
    document: 'Documento',
    size: 'Tamanho',
  },
  page: {
    title: 'Tamanho da foto para documentos por país - cm e pixels',
    description:
      'Tamanhos de foto para passaporte, identidade e visto por país, em mm, cm, polegadas e pixels, com a fonte oficial quando existe. Recorte grátis.',
    h1: 'Tamanho da foto de passaporte, identidade e visto por país',
    intro:
      'Na maioria dos países, a foto de passaporte mede 35 × 45 mm, ou 413 × 531 pixels a 300 dpi. No Brasil, a foto 3x4 dos documentos mede 354 × 472 pixels. O visto americano pede 2 × 2 polegadas, cerca de 5 × 5 cm, ou 600 × 600 pixels. Escolha um tamanho na tabela, e a ferramenta abre com ele.',
    howTo: [],
    faq: [
      {
        question: 'Qual é o tamanho da foto de passaporte em cm, polegadas e pixels?',
        answer:
          '35 × 45 mm são 3,5 × 4,5 cm, cerca de 1,4 × 1,8 polegadas, ou 413 × 531 pixels a 300 dpi. A foto 3x4 tem 354 × 472 pixels.',
      },
      {
        question: 'A mesma foto serve para o passaporte e o visto?',
        answer:
          'Só se os dois tamanhos forem iguais. O passaporte português costuma pedir 35 × 45 mm, como o visto Schengen. O visto americano pede 2 × 2 polegadas, então precisa de outra.',
      },
      {
        question: 'A foto do visto americano é 5x5 ou 5x7?',
        answer:
          'É 5x5: são 2 × 2 polegadas, ou uma imagem quadrada de 600 × 600 a 1200 × 1200 pixels para enviar. A 5x7 é a do passaporte brasileiro de crianças menores de 5 anos.',
      },
      {
        question: 'Qual é o tamanho da foto para o visto Schengen?',
        answer:
          '35 × 45 mm, ou 413 × 531 pixels a 300 dpi. Lemos esse tamanho na página do ministério tcheco. Veja também a página do consulado onde você vai pedir.',
      },
      {
        question: 'Quanto mede a foto tipo passe em Portugal?',
        answer:
          'Para o passaporte e a autorização de residência, o habitual é 35 × 45 mm. Para o cartão de cidadão, a tabela mostra outros tamanhos.',
      },
    ],
    goodToKnow: [],
  },
};
