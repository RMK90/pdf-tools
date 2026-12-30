import type { OwnText } from './compress-sizes.ts';
import { formatOf, pagePicture, photoText } from '../measured/index.ts';

const names = {
  size: 'Tamanho do arquivo',
  quality: 'Qualidade',
  clear: 'Áreas transparentes',
  when: 'Para que serve',
} as const;

const own = (
  description: string,
  heading: string,
  note: string,
  [size, quality, clear, when]: readonly [string, string, string, string],
  next: OwnText['details']['next'],
  faq: OwnText['faq'],
  goodToKnow: OwnText['goodToKnow'],
): OwnText => ({
  description,
  details: {
    heading,
    note,
    items: [
      { name: names.size, text: size },
      { name: names.quality, text: quality },
      { name: names.clear, text: clear },
      { name: names.when, text: when },
    ],
    next,
  },
  faq,
  goodToKnow,
});

const photoNote = `Medido com uma foto de teste de ${photoText('pt').megapixels} megapixels, salva em cada formato.`;
const pageNote = 'Medido com duas páginas A4 de teste, uma de texto e outra escaneada em cores.';
const imagesUploaded = {
  question: 'Minhas imagens são enviadas para algum servidor?',
  answer: 'Não. O PDF é criado no seu dispositivo.',
} as const;
const fileUploaded = {
  question: 'Meu arquivo é enviado para algum servidor?',
  answer: 'Não. As imagens são criadas no seu dispositivo.',
} as const;

const photo = {
  jpg: formatOf('pt', 'jpg'),
  png: formatOf('pt', 'png'),
  webp: formatOf('pt', 'webp'),
};
const page = (kind: 'typed' | 'scan', format: 'jpg' | 'png', dpi: 72 | 150 | 300) =>
  pagePicture('pt', kind, format, dpi);

/** Pictures into a PDF, by the id of the variant. */
export const picturesToPdfFacts: Readonly<Record<'jpg' | 'png' | 'webp', OwnText>> = {
  jpg: own(
    'Converta JPG para PDF sem perder qualidade. Reúna várias fotos em um só arquivo, na ordem que você quiser. Grátis, sem cadastro e sem enviar nada.',
    'JPG dentro de um PDF',
    photoNote,
    [
      `O PDF tem o tamanho das imagens: um JPG de ${photo.jpg.file} deu um PDF de ${photo.jpg.pdf}.`,
      'Nada se perde. Um PDF pode levar um JPG exatamente como a câmera o salvou.',
      'JPG não tem. Elas ficaram brancas ou pretas quando a imagem foi salva em JPG.',
      'Fotos, e papéis que você fotografou com o celular.',
    ],
    {
      text: 'Capturas de tela e desenhos têm bordas mais limpas neste formato: {page}',
      variant: 'png',
    },
    [
      {
        question: 'Como faço um PDF pequeno com muitos JPG?',
        answer:
          'Crie primeiro o PDF com toda a qualidade e depois comprima para o tamanho que escolher. Assim todas as imagens diminuem juntas e ficam parecidas.',
      },
      {
        question: 'JPEG e JPG são a mesma coisa?',
        answer:
          'Sim. Sistemas antigos só aceitavam três letras no final do nome, e por isso ficaram as duas formas.',
      },
      imagesUploaded,
    ],
    [
      'As fotos ficam na posição certa, não importa como você segurou o celular.',
      'O local, a data e os dados da câmera não são salvos no PDF.',
      'No mesmo PDF podem ir JPG, PNG e outros formatos.',
    ],
  ),
  png: own(
    'Converta PNG para PDF com todos os pixels e áreas transparentes, várias imagens em um arquivo e na sua ordem. Grátis e sem enviar nada.',
    'PNG dentro de um PDF',
    photoNote,
    [
      `Grande com fotos: a nossa tinha ${photo.png.file} em PNG e ${photo.png.pdf} no PDF, mas ${photo.jpg.file} em JPG. Capturas de tela e desenhos simples são leves.`,
      'Cada pixel é mantido, então linhas finas e letras ficam limpas.',
      'Continuam transparentes. Em uma página vazia, você vê branco ali.',
      'Capturas de tela, diagramas, logos e assinaturas com fundo transparente.',
    ],
    { text: 'Para fotos, este formato é muito menor: {page}', variant: 'jpg' },
    [
      {
        question: 'Meu PDF com imagens PNG ficou enorme. O que faço?',
        answer: `Salve as fotos em JPG e comece de novo: a nossa precisou de ${photo.jpg.file} em vez de ${photo.png.file}. Ou comprima o PDF, que faz isso por você.`,
      },
      {
        question: 'Dá para ler bem as capturas de tela no PDF?',
        answer:
          'Sim, como na sua tela. Nas longas, deixe o tamanho da página em “Como a imagem”, porque um A4 as encolhe.',
      },
      imagesUploaded,
    ],
    [
      'O que é transparente em um logo ou uma assinatura continua transparente dentro do PDF.',
      'Você pode misturar PNG com JPG, WebP, GIF e BMP em um PDF.',
    ],
  ),
  webp: own(
    'Converta WebP para PDF, para que imagens salvas de um site abram em qualquer lugar. Várias em um arquivo. Grátis, sem cadastro e sem enviar nada.',
    'WebP dentro de um PDF',
    photoNote,
    [
      `O PDF é maior que a imagem: um WebP de ${photo.webp.file} virou um PDF de ${photo.webp.pdf}, porque um PDF não pode levar WebP.`,
      'As fotos são salvas de novo como JPG de qualidade alta, e você não deve notar. Um WebP sem perdas mantém cada pixel.',
      'Continuam transparentes.',
      'Imagens de um site, para alguém que precisa de um arquivo que abra em qualquer lugar.',
    ],
    {
      text: 'Tem a mesma imagem neste formato? Use-a, porque entra sem mudanças: {page}',
      variant: 'jpg',
    },
    [
      {
        question: 'Por que minha imagem é um WebP?',
        answer:
          'Os sites usam WebP para as páginas carregarem antes. Ao salvar uma imagem, você recebe o arquivo que a página usava, e muitos programas não conseguem abrir.',
      },
      {
        question: 'Posso misturar WebP com outras imagens em um PDF?',
        answer:
          'Sim. Adicione juntos WebP, JPG, PNG, GIF e BMP. Cada imagem vai em uma página própria.',
      },
      imagesUploaded,
    ],
    [
      'De um WebP animado só se usa o primeiro quadro.',
      'Fotos WebP muito grandes podem perder um pouco de resolução em um celular.',
      'Para imprimir um WebP, converta antes para PDF. Quase toda gráfica aceita um PDF.',
    ],
  ),
};

/** Pages of a PDF as pictures, by the id of the variant. */
export const pdfToPicturesFacts: Readonly<Record<'jpg' | 'png', OwnText>> = {
  jpg: own(
    'Converta PDF para JPG em alta qualidade: uma imagem de cada página ou só das que você escolher. Grátis, sem cadastro e sem enviar seu arquivo.',
    'Suas páginas em JPG',
    pageNote,
    [
      `Uma página escaneada a 150 dpi deu ${page('scan', 'jpg', 150).size}, contra ${page('scan', 'png', 150).size} em PNG. Uma de texto, ${page('typed', 'jpg', 150).size}, contra ${page('typed', 'png', 150).size}.`,
      'Alta, mas não exata. Ampliando muito, você vê marcas leves em volta das letras.',
      'Nenhuma. As páginas têm fundo branco.',
      'Páginas com fotos, páginas escaneadas, e qualquer chat ou site que não aceite PDF.',
    ],
    { text: 'Para páginas de texto e desenhos, compare o outro formato: {page}', variant: 'png' },
    [
      {
        question: 'Que tamanho tem uma página em JPG?',
        answer: `Nossa página escaneada, ${page('scan', 'jpg', 72).size} a 72 dpi, ${page('scan', 'jpg', 150).size} a 150 e ${page('scan', 'jpg', 300).size} a 300. A 150 dpi, um A4 tem ${page('scan', 'jpg', 150).pixels} pixels.`,
      },
      {
        question: 'Posso fazer um PDF de novo com os JPG?',
        answer:
          'Sim, com “Converter imagens para PDF”. As páginas parecem iguais, mas o texto não pode mais ser selecionado nem pesquisado, então guarde o original.',
      },
      fileUploaded,
    ],
    [
      'Uma página dá um JPG. Várias vêm em um ZIP, numeradas em ordem.',
      'Links, campos e texto pesquisável não fazem parte de uma imagem.',
    ],
  ),
  png: own(
    'Salve as páginas de um PDF em PNG, com letras e linhas exatas: todas ou só as que você escolher. Grátis, sem cadastro e sem enviar seu arquivo.',
    'Suas páginas em PNG',
    pageNote,
    [
      `Pequeno com texto, grande com páginas escaneadas. A 300 dpi, nossa página de texto deu ${page('typed', 'png', 300).size}, e a escaneada, ${page('scan', 'png', 300).size}.`,
      'Exata. Salvar a imagem de novo não muda nada.',
      'Nenhuma. As páginas são desenhadas sobre branco, então parecem papel em qualquer fundo.',
      'Texto, tabelas, gráficos e plantas, e imagens que você queira continuar editando.',
    ],
    { text: 'Para páginas escaneadas e fotos, este é muito menor: {page}', variant: 'jpg' },
    [
      {
        question: 'Que resolução escolho para PNG?',
        answer: `150 dpi para apresentações e sites (${page('typed', 'png', 150).pixels} pixels em um A4), e 300 dpi para imprimir ou recortar detalhes (${page('typed', 'png', 300).pixels} pixels).`,
      },
      {
        question: 'PNG é bom para uma página escaneada?',
        answer: `Só se você for editar ou passar um reconhecimento de texto. Parece igual a um JPG, mas uma página a 150 dpi tem ${page('scan', 'png', 150).size} em vez de ${page('scan', 'jpg', 150).size}.`,
      },
      fileUploaded,
    ],
    [
      'As letras são desenhadas de novo na resolução que você escolhe, então ficam nítidas em qualquer uma.',
      'Uma página dá um PNG. Várias vêm em um ZIP.',
    ],
  ),
};
