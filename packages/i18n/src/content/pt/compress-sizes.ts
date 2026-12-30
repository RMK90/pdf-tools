import { documentsAt, photoText } from '../measured/index.ts';
import type { Details, Question } from '../types.ts';

/** What a page for one size says besides its steps. */
export interface OwnText {
  /** For search engines. No two start alike: see page-heads.test.ts. */
  readonly description: string;
  readonly details: Details;
  readonly faq: readonly Question[];
  readonly goodToKnow: readonly string[];
}
type Items = readonly [typed: string, scans: string, photos: string];
type Asked = readonly [question: string, answer: string];

const scanDpi = documentsAt('pt', '2mb').dpi('scan', 1);

const textOf = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `O que cabe em ${size}`,
    note: `Medido com nossos arquivos de teste, com páginas escaneadas a ${scanDpi} dpi e fotos de ${photoText('pt').megapixels} megapixels. Os seus podem variar.`,
    items: [
      { name: 'Documentos de texto', text: typed },
      { name: 'Páginas escaneadas em cores', text: scans },
      { name: 'Fotos do celular, uma por página', text: photos },
    ],
    next,
  },
  faq: [
    ...questions.map(([question, answer]) => ({ question, answer })),
    {
      question: 'Meu arquivo é enviado para algum servidor?',
      answer: 'Não. Ele é comprimido no seu dispositivo.',
    },
  ],
  goodToKnow,
});

function at100kb(): OwnText {
  const at = documentsAt('pt', '100kb');
  return textOf(
    '100 KB',
    'Comprima PDF para 100 KB ou menos e atenda a um formulário rigoroso. Normalmente cabe uma página escaneada ou uma carta. Grátis e sem cadastro.',
    [
      `10 páginas de texto tinham ${at.fits('typed', 10)} e não precisaram de mudança. 50 páginas pararam em ${at.misses('typed', 50)} só de letras e fontes, que não encolhem.`,
      `Uma página cabe no limite: ${at.fits('scan', 1)} a ${at.dpi('scan', 1)} dpi, borrada mas legível. Duas páginas não baixaram de ${at.misses('scan', 2)}.`,
      `Uma foto cabe a ${at.dpi('photos', 1)} dpi, e duas, a ${at.dpi('photos', 2)}. Cinco não: pararam em ${at.misses('photos', 5)}.`,
    ],
    {
      text: 'Tem duas páginas escaneadas? Elas cabem no tamanho seguinte: {page}',
      variant: '200kb',
    },
    [
      [
        'Por que minhas duas páginas escaneadas não baixam de 100 KB?',
        `Uma página escaneada é uma única imagem grande, e a nossa precisou de uns ${at.leastPage('scan')} até na resolução mais baixa. Tire uma página ou escaneie em preto e branco.`,
      ],
      [
        'Dá para ler uma página escaneada tão pequena?',
        'Títulos e texto comum, sim. Notas de rodapé e carimbos podem se perder, então olhe a primeira página antes de mandar.',
      ],
    ],
    'O texto que não vem de uma página escaneada continua nítido em qualquer tamanho, porque não é uma imagem.',
    'Páginas escaneadas em preto e branco já nascem bem menores que as coloridas.',
  );
}

function at200kb(): OwnText {
  const at = documentsAt('pt', '200kb');
  return textOf(
    '200 KB',
    'Deixe um PDF com 200 KB ou menos, para anexar um certificado ou um documento de identidade. Uma página escaneada costuma ficar clara. Grátis.',
    [
      `Um relatório de 50 páginas tem ${at.fits('typed', 50)} com as fontes, então passa sem mudanças. 200 páginas são demais: ${at.misses('typed', 200)}.`,
      `Uma página mantém ${at.dpi('scan', 1)} dpi, clara na tela. Com duas, baixam para ${at.dpi('scan', 2)}. Cinco não passaram de ${at.misses('scan', 5)}.`,
      `Uma foto mantém ${at.dpi('photos', 1)} dpi, duas mantêm ${at.dpi('photos', 2)}, e cinco cabem por pouco a ${at.dpi('photos', 5)}. Dez pararam em ${at.misses('photos', 10)}.`,
    ],
    {
      text: 'Duas páginas escaneadas com letra pequena ficam melhores com mais espaço: {page}',
      variant: '300kb',
    },
    [
      [
        '200 KB bastam para um certificado ou um documento de identidade, como RG ou CNH?',
        `Sim, para uma página em cores: a nossa ficou com ${at.fits('scan', 1)}. Coloque a frente e o verso do documento na mesma folha antes de escanear.`,
      ],
      [
        'Tenho cinco páginas escaneadas. O que faço?',
        'Mande só as páginas pedidas, separe em dois arquivos ou escaneie de novo em preto e branco.',
      ],
    ],
    'Cada página a mais traz o papel dela para o arquivo, e o papel ocupa mais que as palavras.',
    `As imagens nunca ficam abaixo de ${at.dpi('scan', 2)} dpi, então um documento longo pode passar do limite.`,
  );
}

function at300kb(): OwnText {
  const at = documentsAt('pt', '300kb');
  return textOf(
    '300 KB',
    'Reduza um PDF a 300 KB ou menos, para um formulário com limite. Uma ou duas páginas escaneadas costumam ficar legíveis. Grátis e sem enviar nada.',
    [
      `Cartas, contratos e relatórios passam como estão: 50 páginas deram ${at.fits('typed', 50)}. 200 páginas pararam em ${at.misses('typed', 200)}.`,
      `Uma página a ${at.dpi('scan', 1)} dpi parece muito com o papel, e duas dividem o espaço a ${at.dpi('scan', 2)}. O limite fica em umas ${at.most('scan')} páginas.`,
      `Duas fotos mantêm ${at.dpi('photos', 2)} dpi, e cinco, ${at.dpi('photos', 5)}. Dez são demais: ${at.misses('photos', 10)}.`,
    ],
    { text: 'Cinco páginas escaneadas cabem no seguinte: {page}', variant: '500kb' },
    [
      [
        'Por que meu resultado ficou bem abaixo de 300 KB?',
        `A qualidade baixa em degraus fixos, e você recebe o melhor que cabe. Nossas cinco fotos ficaram com ${at.fits('photos', 5)}, porque o degrau anterior era grande demais.`,
      ],
      [
        'Mando duas páginas escaneadas em um só arquivo?',
        `Em dois arquivos elas ficam mais nítidas. Sozinha, nossa página manteve ${at.dpi('scan', 1)} dpi. Com outra ao lado, cada uma ficou com ${at.dpi('scan', 2)}.`,
      ],
    ],
    '300 KB é um máximo, não um tamanho que você precise preencher.',
    `Cinco páginas escaneadas não couberam, com ${at.misses('scan', 5)}, então tire as que não fazem falta.`,
  );
}

function at500kb(): OwnText {
  const at = documentsAt('pt', '500kb');
  return textOf(
    '500 KB',
    'Comprima seu PDF para 500 KB ou menos, para uma inscrição com poucas páginas escaneadas. Você recebe a melhor qualidade possível. Grátis.',
    [
      `Cabe um livro inteiro. Nossas 200 páginas eram ${at.fits('typed', 200)} com as fontes, e não precisaram de mudança.`,
      `Sozinha, uma página fica com ${at.dpi('scan', 1)} dpi. Duas ficam com ${at.dpi('scan', 2)}, e cinco entram justas a ${at.dpi('scan', 5)}. Dez ainda estavam em ${at.misses('scan', 10)}.`,
      `Cinco fotos enchem o espaço a ${at.dpi('photos', 5)} dpi. Dez entram a ${at.dpi('photos', 10)}, boas para olhar, mas não para imprimir.`,
    ],
    { text: 'Para dez páginas escaneadas, use este: {page}', variant: '1mb' },
    [
      [
        'Posso imprimir o documento escaneado depois?',
        `Uma página só, sim: a ${at.dpi('scan', 1)} dpi, as letras têm bordas limpas no papel. Cinco ficam borradas, então guarde o original.`,
      ],
      [
        'Quantas páginas de um contrato cabem em 500 KB?',
        `200 se ele foi salvo em um editor de texto, mas só umas ${at.most('scan')} se foi escaneado em cores.`,
      ],
    ],
    'Em um contrato assinado, use o documento de texto e junte só a página da assinatura escaneada. Isso economiza quase todo o espaço.',
    `Duas páginas escaneadas a ${at.dpi('scan', 2)} dpi são boas de ler na tela.`,
  );
}

function at1mb(): OwnText {
  const at = documentsAt('pt', '1mb');
  return textOf(
    '1 MB',
    'Diminua um PDF para 1 MB ou menos, para vários documentos em um só envio. Umas cinco páginas escaneadas costumam ficar claras. Grátis e sem cadastro.',
    [
      `Quase nunca há problema: 200 páginas usaram menos da metade. Só 1.000 páginas de puro texto passaram, com ${at.misses('typed', 1000)}.`,
      `Uma página mantém ${at.dpi('scan', 1)} dpi, cinco mantêm ${at.dpi('scan', 5)} e ficam claras na tela, e dez ficam borradas a ${at.dpi('scan', 10)}. Vinte pararam em ${at.misses('scan', 20)}.`,
      `Cinco fotos a ${at.dpi('photos', 5)} dpi, dez a ${at.dpi('photos', 10)} ou vinte a ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Mais de dez páginas escaneadas? No seguinte cabem vinte: {page}',
      variant: '2mb',
    },
    [
      [
        'Como um arquivo pode perder quase todo o tamanho?',
        `Os scanners guardam mais detalhe do que você vê. Nossas dez páginas foram de ${at.before('scan', 10)} para ${at.fits('scan', 10)} quando as imagens baixaram de ${scanDpi} para ${at.dpi('scan', 10)} dpi.`,
      ],
      [
        'Posso juntar vários documentos em um arquivo de 1 MB?',
        'Sim. Umas cinco páginas escaneadas entram bem. Perto de dez, a letra pequena sofre.',
      ],
    ],
    'Adicione os documentos de texto a partir do arquivo original, não impressos e escaneados. Eles quase não pesam e deixam mais espaço para o resto.',
  );
}

function at2mb(): OwnText {
  const at = documentsAt('pt', '2mb');
  return textOf(
    '2 MB',
    'Comprima qualquer PDF para 2 MB ou menos, para um portal com limite. Poucas páginas escaneadas costumam ficar boas para imprimir. Grátis.',
    [
      `Quase todos passam sem mudanças. 200 páginas deram ${at.fits('typed', 200)}, e só 1.000 páginas passaram um pouco, com ${at.misses('typed', 1000)}.`,
      `Uma página passa como foi escaneada. Cinco mantêm ${at.dpi('scan', 5)} dpi, dez mantêm ${at.dpi('scan', 10)}, e vinte, ${at.dpi('scan', 20)}.`,
      `Uma foto mantém ${at.dpi('photos', 1)} dpi, o bastante para uma boa impressão. Cinco mantêm ${at.dpi('photos', 5)}, dez ${at.dpi('photos', 10)} e vinte ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Se dez páginas escaneadas precisam ficar nítidas, dê um pouco mais: {page}',
      variant: '3mb',
    },
    [
      [
        'Minha página escaneada perde qualidade com 2 MB?',
        `Não, se já está abaixo disso: nossa página sozinha tinha ${at.before('scan', 1)} e voltou intacta. Cinco páginas baixam para ${at.dpi('scan', 5)} dpi, que ainda são bons para imprimir.`,
      ],
      [
        'Quantas páginas escaneadas cabem em 2 MB?',
        `Umas ${at.most('scan')} em cores, na resolução mais baixa. Quanto menos páginas, mais detalhe cada uma mantém.`,
      ],
    ],
    'Se o documento escaneado é longo, divida o PDF em dois e mande as duas partes. Assim cada página mantém mais detalhe.',
  );
}

function at3mb(): OwnText {
  const at = documentsAt('pt', '3mb');
  const less = documentsAt('pt', '2mb');
  return textOf(
    '3 MB',
    'Reduza seu PDF para 3 MB ou menos, um tamanho para umas dez páginas escaneadas. A letra pequena costuma continuar legível. Grátis e sem enviar nada.',
    [
      `Sem limite na prática: nem 1.000 páginas de texto, com ${at.fits('typed', 1000)}, precisaram de compressão.`,
      `Com dez páginas sobram ${at.dpi('scan', 10)} dpi, o bastante para a letra pequena. Com vinte, ${at.dpi('scan', 20)}. Com cinco, ${at.dpi('scan', 5)}.`,
      `Um álbum de cinco fotos fica a ${at.dpi('photos', 5)} dpi, e um de dez, a ${at.dpi('photos', 10)}, bom na tela e no papel. Vinte fotos descem a ${at.dpi('photos', 20)}.`,
    ],
    { text: 'Vinte páginas escaneadas mantêm muito mais detalhe aqui: {page}', variant: '5mb' },
    [
      [
        'Vale a pena usar 3 MB em vez de 2?',
        `Com dez páginas, sim: as escaneadas foram de ${less.dpi('scan', 10)} para ${at.dpi('scan', 10)} dpi, e as fotos, de ${less.dpi('photos', 10)} para ${at.dpi('photos', 10)}. Com cinco páginas escaneadas não houve diferença.`,
      ],
      [
        'Quantas folhas escaneadas cabem em 3 MB?',
        `Vinte em cores deram ${at.fits('scan', 20)}. O teto fica em umas ${at.most('scan')}, quando as letras perdem o contorno.`,
      ],
    ],
    'Escaneia frente e verso? Tire os versos vazios, porque cada um conta como uma página inteira.',
  );
}

function at5mb(): OwnText {
  const at = documentsAt('pt', '5mb');
  return textOf(
    '5 MB',
    'Leve um PDF a 5 MB ou menos, para mandar por e-mail ou a um portal. Dez páginas escaneadas costumam ficar quase iguais. Grátis e sem cadastro.',
    [
      'Nada a fazer: 1.000 páginas de texto encheram menos da metade. Se um documento de texto passa disso, é porque tem imagens.',
      `Até dez páginas, tudo é bom de ler e de imprimir: são ${at.dpi('scan', 5)} dpi com cinco e ${at.dpi('scan', 10)} com dez. Vinte descem a ${at.dpi('scan', 20)} e ainda são boas de ler.`,
      `Dez fotos a ${at.dpi('photos', 10)} dpi dão um bom álbum impresso. Vinte ficam a ${at.dpi('photos', 20)}.`,
    ],
    {
      text: 'Para uma pilha de páginas escaneadas ou um álbum grande, use mais espaço: {page}',
      variant: '10mb',
    },
    [
      [
        'Alguém vai notar que o arquivo foi comprimido?',
        `Quase não, até dez páginas escaneadas: ${at.dpi('scan', 10)} dpi é o que quase toda tela mostra. Em arquivos mais longos, amplie a menor letra para conferir.`,
      ],
      [
        'Meu arquivo continua acima de 5 MB. E agora?',
        `Talvez tenha mais de ${at.most('scan')} páginas escaneadas, ou muitos desenhos e fontes, que não encolhem. Nesse caso, divida o PDF por tamanho de arquivo.`,
      ],
    ],
    'Antes de baixar, você pode comparar a primeira página de antes e a de depois, lado a lado.',
  );
}

function at10mb(): OwnText {
  const at = documentsAt('pt', '10mb');
  const less = documentsAt('pt', '5mb');
  return textOf(
    '10 MB',
    'Baixe um PDF para 10 MB ou menos: documentos longos escaneados e álbuns de fotos que não dá para mandar. Você recebe a melhor qualidade possível. Grátis.',
    [
      'Só texto nunca chega a tanto. Um documento com mais de 10 MB está cheio de imagens, e essas encolhem.',
      `Dez páginas a ${at.dpi('scan', 10)} dpi quase não se distinguem do original, e trinta mantêm legíveis ${at.dpi('scan', 30)}. O limite fica perto de ${at.most('scan')} páginas.`,
      `Dez fotos mantêm ${at.dpi('photos', 10)} dpi. Trinta foram de ${at.before('photos', 30)} para menos de 10 MB, a ${at.dpi('photos', 30)} dpi.`,
    ],
    { text: 'Seu limite é maior? Digite qualquer tamanho na página principal: {page}' },
    [
      [
        'Por que recusam meu anexo, se ele tem menos de 10 MB?',
        'O e-mail aumenta os anexos no caminho, então um arquivo perto do limite pode passar dele. Mire em 5 MB para ficar tranquilo.',
      ],
      [
        'Uso os 10 MB inteiros, se puder?',
        `Sim, se a qualidade importa: dez páginas escaneadas mantiveram aqui ${at.dpi('scan', 10)} dpi, e ${less.dpi('scan', 10)} com 5 MB. No celular parecem iguais, e o arquivo menor chega antes.`,
      ],
    ],
    'Em um documento muito longo, dividir por tamanho mantém mais detalhe do que colocar tudo em um só arquivo.',
  );
}

/** By the id of the variant. */
export const compressSizes: Readonly<Record<string, OwnText>> = {
  '100kb': at100kb(),
  '200kb': at200kb(),
  '300kb': at300kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '3mb': at3mb(),
  '5mb': at5mb(),
  '10mb': at10mb(),
};
