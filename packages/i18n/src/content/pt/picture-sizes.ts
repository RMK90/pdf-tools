import type { OwnText } from './compress-sizes.ts';
import { photoText, picturesAt, wideShape } from '../measured/index.ts';
import type { Details } from '../types.ts';

type Items = readonly [busy: string, calm: string, use: string];
type Asked = readonly [question: string, answer: string];

const photo = photoText('pt');
const note = `Medido com duas fotos de teste de ${photo.megapixels} megapixels (${photo.pixels}). A qualidade de um JPG vai de 1 a 100.`;

const uploaded = {
  question: 'Minha imagem é enviada para algum servidor?',
  answer: 'Não. Ela é redimensionada no seu dispositivo.',
};

const textOf = (
  size: string,
  description: string,
  [busy, calm, use]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `O que sobra de uma foto do celular em ${size}`,
    note,
    items: [
      { name: 'Uma foto com muito detalhe', text: busy },
      { name: 'Uma calma, como um retrato', text: calm },
      { name: 'Para que serve', text: use },
    ],
    next,
  },
  faq: [...questions.map(([question, answer]) => ({ question, answer })), uploaded],
  goodToKnow,
});

function at20kb(): OwnText {
  const at = picturesAt('pt', '20kb');
  return textOf(
    '20 KB',
    'Comprima imagens para 20 KB ou menos, para uma assinatura ou uma foto pequena em um formulário. Você recebe a melhor qualidade que cabe. Grátis.',
    [
      `Encolheu para ${at.pixels('busy')} pixels com qualidade ${at.quality('busy')}. Folhas e cabelo se misturam.`,
      `Um fundo liso deixou espaço para ${at.pixels('calm')} pixels com qualidade ${at.quality('calm')}.`,
      'Uma foto pequena ao lado de um nome, ou uma assinatura. Dá para reconhecer rostos, mas não para ler o que está escrito na foto.',
    ],
    { text: 'Se o formulário permitir, use mais que o dobro: {page}', variant: '50kb' },
    [
      [
        'Por que minha imagem fica quadriculada com 20 KB?',
        'Pouquíssimos bytes precisam cobrir a imagem toda. Recorte antes o rosto ou a assinatura, e todos vão para a parte que importa.',
      ],
      [
        'Posso mandar a foto de um documento em 20 KB?',
        'Uma que dê para ler, não. Uma linha só funciona, como uma assinatura ou um número, se você recortar bem justo.',
      ],
    ],
    'Uma parede lisa atrás da pessoa ajuda: ocupa pouco e deixa mais para o rosto.',
    'Fotografe a assinatura com boa luz, em tinta escura sobre papel branco.',
    'Em um monitor grande, uma imagem assim só enche um canto.',
  );
}

function at50kb(): OwnText {
  const at = picturesAt('pt', '50kb');
  return textOf(
    '50 KB',
    'Reduza uma foto a 50 KB ou menos, para o retrato de um formulário ou de um perfil. A imagem é comprimida só o necessário. Grátis e sem enviar nada.',
    [
      `Manteve ${at.pixels('busy')} pixels com qualidade ${at.quality('busy')}: dá para reconhecer, mas sem textura fina.`,
      `Manteve ${at.pixels('calm')} pixels com qualidade ${at.quality('calm')}, e o rosto é a parte mais clara.`,
      'Um retrato em um formulário ou perfil, mais ou menos do tamanho de um selo ou de um cartão. Ampliado, fica borrado.',
    ],
    {
      text: 'Para uma foto que alguém vai abrir e olhar, suba para este: {page}',
      variant: '100kb',
    },
    [
      [
        'Pediram 50 KB e também pixels exatos. Coloco os dois?',
        `Sim. Com menos pixels que ${at.pixels('busy')} fica até melhor, porque sobram mais bytes para cada um. Se pedir muitos mais, você pode receber menos do que digitou.`,
      ],
      [
        'JPG ou PNG para 50 KB?',
        'JPG para qualquer foto. Um PNG só encolhe perdendo pixels, e sobrariam pouquíssimos. Use PNG para um logo simples.',
      ],
    ],
    'Letras pequenas, como o nome em um crachá, se perdem neste tamanho.',
    'Recorte antes a foto até cabeça e ombros, e o rosto mantém mais detalhe.',
  );
}

/** For Portuguese alone, see "only" in the registry. */
function at70kb(): OwnText {
  const at = picturesAt('pt', '70kb');
  const less = picturesAt('pt', '50kb');
  return textOf(
    '70 KB',
    'Leve uma imagem a 70 KB ou menos, quando um cadastro ou uma inscrição pede esse limite para a foto. Grátis, sem cadastro aqui e sem enviar nada.',
    [
      `Ficou com ${at.pixels('busy')} pixels e qualidade ${at.quality('busy')}. Cabelo, grama e tecido viram manchas quando você amplia.`,
      `Ficou com ${at.pixels('calm')} pixels e qualidade ${at.quality('calm')}. Olhos e boca têm contorno limpo.`,
      'A foto de rosto de uma inscrição, um currículo ou uma carteirinha. Não serve para a foto de um documento que alguém precise ler.',
    ],
    {
      text: 'Se o limite for um pouco maior, aproveite: {page}',
      variant: '100kb',
    },
    [
      [
        'O site pede 70k. É o mesmo que 70 KB?',
        'É. Aqui 70 KB são 70 mil bytes, um pouco menos do que em sites que contam de outro jeito, então o arquivo é aceito nos dois casos.',
      ],
      [
        'Minha foto já tem 50 KB. Preciso chegar a 70?',
        `Não, 70 KB é o máximo. Uma foto já reduzida não recupera detalhe. Parta da original: nela, 70 KB deram ${at.pixels('busy')} pixels, e 50 KB, ${less.pixels('busy')}.`,
      ],
    ],
    'Uma foto recebida por aplicativo de mensagem já perdeu qualidade. Peça a original como arquivo.',
    'Fundo claro e luz de frente gastam menos bytes que sombras e estampas.',
  );
}

function at100kb(): OwnText {
  const at = picturesAt('pt', '100kb');
  return textOf(
    '100 KB',
    'Comprima uma imagem para 100 KB ou menos, para uma inscrição ou uma mensagem. Os rostos costumam ficar claros, e você compara antes de salvar. Grátis.',
    [
      `Baixou para ${at.pixels('busy')} pixels com qualidade ${at.quality('busy')}. De perto, galhos e tijolos se confundem.`,
      `Baixou para ${at.pixels('calm')} pixels com qualidade ${at.quality('calm')}, maior e mais limpa.`,
      'Retratos para inscrições, imagens em uma mensagem ou pequenas em um site. Dá para ler um cartaz de letras grandes, mas não uma página de texto.',
    ],
    {
      text: 'Para ler uma página fotografada, use o tamanho seguinte: {page}',
      variant: '200kb',
    },
    [
      [
        'Por que duas fotos terminam com pixels diferentes?',
        `O detalhe ocupa espaço. Uma árvore muda de um pixel para o outro, e uma parede não. Por isso a foto calma manteve ${at.pixels('calm')} pixels, e a outra, ${at.pixels('busy')}.`,
      ],
      [
        'É melhor uma imagem pequena e nítida ou grande e borrada?',
        'Para rostos, normalmente a pequena. Digite uma medida menor em pixels junto com o limite de 100 KB, e a imagem sai mais nítida.',
      ],
    ],
    'Primeiro a qualidade baixa. Os pixels só diminuem quando isso não basta.',
    'Um fundo desfocado, como no modo retrato, deixa mais espaço para o rosto.',
  );
}

function at200kb(): OwnText {
  const at = picturesAt('pt', '200kb');
  const more = picturesAt('pt', '500kb');
  return textOf(
    '200 KB',
    'Diminua uma imagem para 200 KB ou menos, para um site ou a foto de uma página de documento. Você recebe a melhor qualidade que cabe. Grátis.',
    [
      `Sobraram ${at.pixels('busy')} pixels com qualidade ${at.quality('busy')}. No celular, parece muito com a original.`,
      `Sobraram ${at.pixels('calm')} pixels com qualidade ${at.quality('calm')}, mais do que muitas telas mostram.`,
      'Imagens para um site ou um anúncio, e a foto de uma página que enche o quadro. Assim dá para ler a letra comum.',
    ],
    { text: 'Se você pode mandar mais, a imagem ganha muito: {page}', variant: '500kb' },
    [
      [
        'Como fotografo um documento para que 200 KB bastem?',
        'Segure o celular reto sobre a página, encha o quadro com ela e use luz do dia. A mesa e as sombras gastam o espaço de que as letras precisam.',
      ],
      [
        'Meu limite é 500 KB. É mais seguro usar 200 KB?',
        `Não, você só perde detalhe: a mesma foto manteve ${more.pixels('busy')} pixels com 500 KB e ${at.pixels('busy')} aqui. O resultado nunca passa do limite.`,
      ],
    ],
    'Se são várias páginas, faça um PDF em vez de mandar várias fotos.',
    'Um site carrega antes com imagens deste tamanho do que com fotos inteiras do celular.',
  );
}

function at500kb(): OwnText {
  const at = picturesAt('pt', '500kb');
  return textOf(
    '500 KB',
    'Comprima uma foto para 500 KB ou menos, um tamanho pensado para ver em tela cheia. Você recebe a melhor qualidade que cabe. Grátis e sem cadastro.',
    [
      `O resultado tem ${at.pixels('busy')} pixels com qualidade ${at.quality('busy')}. É preciso olhar a grama ou o tecido de perto para notar algo.`,
      `O resultado tem ${at.pixels('calm')} pixels com qualidade ${at.quality('calm')}, três quartos da largura original.`,
      'Ver em tela cheia, fotos de documentos com letra pequena e cópias pequenas em papel.',
    ],
    {
      text: 'Para que uma foto calma mantenha todos os pixels, dobre o limite: {page}',
      variant: '1mb',
    },
    [
      [
        'Por que recebo menos pixels, e não só menos qualidade?',
        `Abaixo de uma qualidade de ${at.quality('busy')}, mais ou menos, qualquer pessoa vê quadradinhos e bordas coloridas. Alguns pixels a menos não aparecem até você ampliar.`,
      ],
      [
        'Recorto antes ou depois?',
        'Antes. Recorte a original e depois baixe o resultado para 500 KB. Assim o limite todo vai para a parte que você quer mostrar.',
      ],
    ],
    'Depois você ainda pode recortar metade da largura e ter o bastante para um site.',
    'Muitos aplicativos de mensagem reduzem as fotos no envio. Mande a sua como arquivo para que chegue igual.',
  );
}

function at1mb(): OwnText {
  const at = picturesAt('pt', '1mb');
  // The words below say that this photograph keeps all of its pixels.
  if (!at.keepsPixels('calm') || at.keepsPixels('busy')) throw new Error('Rewrite the 1 MB page');
  return textOf(
    '1 MB',
    'Deixe uma foto com 1 MB ou menos. Normalmente ela mantém quase todos os pixels, o bastante para cópias comuns em papel. Grátis e sem enviar nada.',
    [
      `Perdeu cerca de um décimo da largura e da altura, até ${at.pixels('busy')} pixels com qualidade ${at.quality('busy')}.`,
      `Manteve seus ${at.pixels('calm')} pixels. Só a qualidade baixou, para ${at.quality('calm')}.`,
      'Cópias em papel de tamanhos comuns, apresentações, e para arquivar quando a original está guardada em outro lugar.',
    ],
    {
      text: 'Para não perder nenhum pixel de uma foto com muito detalhe: {page}',
      variant: '2mb',
    },
    [
      [
        'Uma foto de 1 MB serve para imprimir?',
        `Sim, para um álbum ou um porta-retratos: até a foto com muito detalhe manteve ${at.pixels('busy')} pixels. Para um pôster, mande a original.`,
      ],
      [
        'Importa com qual celular foi feita?',
        'Só um pouco. Mais megapixels significa mais para tirar, então os resultados se parecem. Importa mais o que aparece na foto.',
      ],
    ],
    'Uma cena calma, como a neve, mantém mais pixels que uma feira cheia.',
    'Vai mandar várias fotos por e-mail? Dez como estas somam uns 10 MB.',
  );
}

function at2mb(): OwnText {
  const at = picturesAt('pt', '2mb');
  if (!at.keepsPixels('calm') || !at.keepsPixels('busy')) throw new Error('Rewrite the 2 MB page');
  return textOf(
    '2 MB',
    'Baixe uma imagem para 2 MB ou menos. Em tamanho normal não se costuma notar a diferença, e fotos do celular costumam manter os pixels. Grátis.',
    [
      `Manteve todos os pixels. O arquivo foi de ${at.before('busy')} para ${at.size('busy')} só pela qualidade, agora de ${at.quality('busy')}.`,
      `Também manteve todos, com qualidade ${at.quality('calm')}. A original tinha ${at.before('calm')}.`,
      'Quase tudo o que você faria com a original: cópias grandes, recortar mais tarde ou entregar a um designer.',
    ],
    { text: 'Para qualquer outro limite, digite na página principal: {page}' },
    [
      [
        'Dá para distinguir uma foto de 2 MB da original?',
        `Lado a lado e ampliadas, talvez, em estampas finas. Em tamanho normal, não: com qualidade ${at.quality('busy')} as mudanças são pequenas demais.`,
      ],
      [
        'Minha imagem já tem menos de 2 MB. Preciso disto?',
        'Não, mande como está. Salvar de novo em JPG pode até aumentar o arquivo, embora nunca acima de 2 MB.',
      ],
    ],
    'Quer tirar o local e a data? Eles também saem aqui, seja qual for o tamanho da imagem.',
    'Escolha JPG para fotos. Em PNG, uma foto do celular teria que perder pixels para caber.',
  );
}

/** The page for an exact size in pixels. */
function at480x640(): OwnText {
  const at = picturesAt('pt', '480x640');
  const [height, width] = [String(wideShape.shownHeight), String(wideShape.keptWidth)];
  return {
    description:
      'Redimensione sua imagem para 480 x 640 pixels, e mostre a foto inteira ou preencha a medida toda. Grátis, sem cadastro, e nada sai do seu dispositivo.',
    details: {
      heading: 'O que acontece com sua foto em 480 x 640',
      note,
      items: [
        {
          name: 'Uma foto vertical do celular',
          text: 'Quase todo celular tira fotos nesta forma, então nada é cortado nem adicionado.',
        },
        {
          name: 'Uma foto horizontal',
          text: `“Mostrar a imagem inteira” deixa a foto com ${height} pixels de altura, e branco em cima e embaixo. “Preencher a medida” mantém os ${width}% centrais da largura.`,
        },
        {
          name: 'O tamanho do arquivo',
          text: `Nossas fotos ficaram com ${at.size('busy')} e ${at.size('calm')} com qualidade ${at.quality('busy')}.`,
        },
      ],
      next: { text: 'Para outra largura e outra altura, digite na página principal: {page}' },
    },
    faq: [
      {
        question: '480 x 640 é vertical ou horizontal?',
        answer:
          'Vertical: 480 pixels de largura e 640 de altura. Se pedirem horizontal, troque os dois números de lugar.',
      },
      {
        question: 'Também há um limite em KB. Como coloco os dois?',
        answer:
          'Digite o limite em “Tamanho máximo (KB)”. A imagem mantém 480 por 640 pixels, a não ser que o limite seja muito baixo. O resultado mostra a medida.',
      },
      {
        question: 'Minha imagem é menor. Vai ficar mais nítida?',
        answer:
          'Não. Ela é esticada, e isso adiciona pixels, mas não detalhe. Procure uma versão maior.',
      },
      uploaded,
    ],
    goodToKnow: [
      'As regras para fotos de documentos oficiais variam, então veja o que pedem além da medida.',
      'Escolha PNG se o espaço em volta precisa ser transparente em vez de branco.',
      'O local, a data e os dados da câmera são removidos.',
    ],
  };
}

/** By the id of the variant. */
export const pictureSizes: Readonly<Record<string, OwnText>> = {
  '20kb': at20kb(),
  '50kb': at50kb(),
  '70kb': at70kb(),
  '100kb': at100kb(),
  '200kb': at200kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '480x640': at480x640(),
};
