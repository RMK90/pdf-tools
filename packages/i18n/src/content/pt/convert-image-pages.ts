import { formatOf, photoText } from '../measured/index.ts';
import type { PageContent } from '../types.ts';

/** The pages for a pair of formats, by the id of the variant. */
type Pair = 'png-to-jpg' | 'jpg-to-png' | 'webp-to-jpg' | 'webp-to-png' | 'jfif-to-jpg';

const [jpg, png, webp] = (['jpg', 'png', 'webp'] as const).map(
  (format) => formatOf('pt', format).file,
) as [string, string, string];

const note = `Medido com uma foto de teste de ${photoText('pt').megapixels} megapixels, salva em cada formato.`;

const uploaded = {
  question: 'Minhas imagens são enviadas para algum servidor?',
  answer: 'Não. Elas são convertidas no seu dispositivo.',
} as const;

interface Own {
  readonly description: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly items: readonly (readonly [name: string, text: string])[];
  readonly next: { readonly text: string; readonly variant?: Pair };
  readonly faq: readonly (readonly [question: string, answer: string])[];
  readonly goodToKnow: readonly string[];
}

function pageOf(from: string, to: string, own: Own): PageContent {
  const { description, intro, howTo, items, next, faq, goodToKnow } = own;
  return {
    title: `${from} para ${to} online grátis - converter sem cadastro`,
    description,
    h1: `Converter ${from} para ${to}`,
    intro,
    howTo,
    details: {
      heading: `Diferenças entre ${from} e ${to}`,
      note,
      items: items.map(([name, text]) => ({ name, text })),
      next,
    },
    faq: [...faq.map(([question, answer]) => ({ question, answer })), uploaded],
    goodToKnow,
  };
}

export const convertImagePages: Readonly<Record<Pair, PageContent>> = {
  'png-to-jpg': pageOf('PNG', 'JPG', {
    description:
      'Passe imagens PNG para JPG, que em fotos é muito menor e abre em qualquer lugar. Várias de uma vez, grátis, sem cadastro e sem enviar nada.',
    intro:
      'Uma foto salva em PNG é muitas vezes maior do que precisa. Salve em JPG, uma imagem ou uma pasta inteira de uma vez.',
    howTo: [
      'Adicione suas imagens PNG.',
      'Clique em Converter imagens e baixe cada uma ou um ZIP.',
    ],
    items: [
      ['Tamanho do arquivo', `Nossa foto tinha ${png} em PNG e ${jpg} em JPG.`],
      [
        'Áreas transparentes',
        'Ficam brancas, então um logo sem fundo aparece dentro de um quadro branco.',
      ],
      [
        'Bordas nítidas',
        'Letras e linhas finas podem ter manchas leves. Deixe as capturas de tela em PNG.',
      ],
    ],
    next: { text: 'Precisa do contrário? {page}', variant: 'jpg-to-png' },
    faq: [
      [
        'Por que minha captura de tela quase não diminuiu?',
        'O PNG já é pequeno com áreas grandes de uma cor só. O JPG economiza nas fotos, em que cada pixel é um pouco diferente.',
      ],
      [
        'Posso colocar atrás do meu logo uma cor que não seja branco?',
        'Aqui não. Coloque antes o logo sobre o fundo que quiser em um programa de desenho e converta depois.',
      ],
    ],
    goodToKnow: [
      'O JPG é salvo com qualidade alta, e em uma foto não se nota diferença em tamanho normal.',
      'Quase todo formulário e toda gráfica aceitam JPG. PNG, nem tantos.',
      'Guarde o PNG se pensa em editar a imagem depois.',
    ],
  }),
  'jpg-to-png': pageOf('JPG', 'PNG', {
    description:
      'Salve fotos JPG em PNG para programas e formulários que não aceitam outra coisa. Muitas de uma vez, grátis, sem cadastro e sem enviar nada.',
    intro:
      'Alguns programas, impressoras e jogos pedem PNG. Converta seu JPG sem perder mais nada. O fundo não é removido.',
    howTo: ['Adicione suas fotos JPG.', 'Clique em Converter imagens e baixe cada uma ou um ZIP.'],
    items: [
      ['Tamanho do arquivo', `Aumenta: ${jpg} em JPG viraram ${png} em PNG.`],
      ['Qualidade', 'A mesma. O PNG mantém cada pixel do JPG, também as manchas que ele tivesse.'],
      ['Fundo', 'O mesmo. O PNG aceita áreas transparentes, mas converter não cria nenhuma.'],
    ],
    next: {
      text: 'Agora ficou grande demais? Volte com esta página: {page}',
      variant: 'png-to-jpg',
    },
    faq: [
      [
        'Um JPG fica melhor em PNG?',
        'Não. O que o JPG perdeu não volta. Mas nada mais se perde quando você edita o PNG e salva de novo.',
      ],
      [
        'Vou ter um fundo transparente?',
        'Não, o branco continua branco. Para isso você precisa de um programa que recorte a figura.',
      ],
    ],
    goodToKnow: [
      'O local e os dados da câmera são removidos.',
      'Fotos tiradas de lado saem na posição certa.',
      'Se um formulário só reclama do tamanho do arquivo, comprima o JPG. Passar para PNG não ajuda.',
    ],
  }),
  'webp-to-jpg': pageOf('WebP', 'JPG', {
    description:
      'Um WebP de um site que seu programa não abre? Converta aqui para JPG, um ou muitos. Grátis, sem cadastro, e os arquivos ficam com você.',
    intro:
      'Os sites gostam de WebP porque é leve, mas muitos programas antigos, impressoras e formulários recusam. Em JPG, a mesma imagem abre quase em qualquer lugar.',
    howTo: [
      'Adicione seus arquivos WebP.',
      'Clique em Converter imagens e baixe cada uma ou um ZIP.',
    ],
    items: [
      ['Tamanho do arquivo', `Nossa foto de teste foi de ${webp} em WebP para ${jpg} em JPG.`],
      ['Qualidade', 'É salva de novo com qualidade alta. Em uma foto você não deve notar nada.'],
      ['Animação', 'Um JPG não se move. Você recebe o primeiro quadro de um WebP animado.'],
    ],
    next: {
      text: 'Para um logo ou um desenho com áreas transparentes: {page}',
      variant: 'webp-to-png',
    },
    faq: [
      [
        'Por que as imagens que salvo de um site terminam em .webp?',
        'O site manda esse formato para as páginas carregarem antes, e seu navegador salva o que recebe. Não há nada de errado com a imagem.',
      ],
      [
        'Basta mudar o nome para .jpg?',
        'Não. Isso muda o nome, mas não o conteúdo, e alguns programas recusam do mesmo jeito.',
      ],
    ],
    goodToKnow: [
      'O que é transparente fica branco.',
      'O local e os dados da câmera, se houver, são removidos.',
      'Quer a imagem em um documento? Não precisa converter: um WebP pode ir direto para um PDF.',
    ],
  }),
  'webp-to-png': pageOf('WebP', 'PNG', {
    description:
      'Crie um PNG a partir de um WebP e mantenha as áreas transparentes, para logos, figurinhas e desenhos. Grátis, sem cadastro e sem enviar nada.',
    intro:
      'PNG é a opção segura para um logo, uma figurinha ou um desenho: o transparente continua transparente e as bordas ficam limpas. Não tira o fundo de uma foto.',
    howTo: [
      'Adicione suas imagens WebP.',
      'Clique em Converter imagens e baixe cada uma ou um ZIP.',
    ],
    items: [
      ['Áreas transparentes', 'Continuam transparentes. Um fundo colorido também continua.'],
      ['Qualidade', 'Cada pixel que você vê no WebP está no PNG.'],
      [
        'Tamanho do arquivo',
        `Pequeno com cores chapadas, grande com fotos: a nossa foi de ${webp} para ${png}.`,
      ],
    ],
    next: { text: 'Para fotos, este formato é muito menor: {page}', variant: 'webp-to-jpg' },
    faq: [
      [
        'Minha figurinha é animada. O que acontece com ela?',
        'O PNG mostra o primeiro quadro e não se move.',
      ],
      [
        'Posso editar o PNG depois?',
        'Sim, em quase qualquer programa de desenho, e salvar de novo não tira qualidade.',
      ],
    ],
    goodToKnow: [
      'Se o WebP já tinha manchas da compressão, elas também estão no PNG.',
      'Programas de escritório antigos abrem PNG, mas não WebP.',
      'Para um site, fique com o WebP. Ele carrega antes.',
      'O local e os dados da câmera, se houver, são removidos.',
    ],
  }),
  'jfif-to-jpg': pageOf('JFIF', 'JPG', {
    description:
      'Mude JFIF para JPG sem perder nada: é o mesmo tipo de imagem com outra extensão. Muitos arquivos de uma vez, grátis e sem enviar nenhum.',
    intro:
      'O Windows às vezes salva imagens da internet com a extensão .jfif, e os formulários recusam. Por dentro são JPG comuns. Dê a elas a extensão que todos conhecem.',
    howTo: [
      'Adicione os arquivos .jfif.',
      'Clique em Converter imagens. Não há nada para ajustar.',
    ],
    items: [
      ['O que muda', 'Só o final do nome.'],
      ['O que se perde', 'Nada. Nenhum pixel muda, e o arquivo tem exatamente o mesmo tamanho.'],
      [
        'O que continua dentro',
        'Tudo, também o local ou a data, se o arquivo tiver. Redimensione a imagem para tirá-los.',
      ],
    ],
    next: { text: 'Para outros formatos, use a página principal: {page}' },
    faq: [
      [
        'O que é um arquivo JFIF?',
        'JFIF é a forma padrão de guardar um JPG, e praticamente todo JPG a segue. A extensão só aparece por causa de uma configuração do Windows.',
      ],
      [
        'Eu poderia mudar o nome sozinho?',
        'Sim, o resultado é o mesmo. Isto poupa tempo com muitos arquivos, ou em um celular ou computador do trabalho que não deixa mudar a extensão.',
      ],
    ],
    goodToKnow: [
      'JPG, JPEG, JFIF e JPE são quatro extensões do mesmo formato.',
      'Como a imagem não é salva de novo, você pode fazer isso quantas vezes quiser.',
      'Para evitar .jfif ao salvar uma imagem, digite .jpg no final do nome.',
    ],
  }),
};
