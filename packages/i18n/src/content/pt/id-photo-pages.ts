import type { PageContent } from '../types.ts';

/** See the English file, and "ID photos" in docs/KEYWORDS.md. */
export const idPhotoPages: Readonly<Record<string, PageContent>> = {
  'id-photo': {
    title: 'Foto 3x4 online grátis - recortar no tamanho certo',
    description:
      'Foto 3x4 feita em casa: recorte sua foto no tamanho certo, no celular ou no computador, e imprima várias na mesma folha. Grátis, sem enviar a foto.',
    h1: 'Fazer uma foto 3x4',
    summary: 'Para documentos, vistos e formulários, em milímetros ou pixels exatos.',
    intro:
      'Adicione uma foto, mova a moldura e salve sua foto 3x4 digital em 354 × 472 pixels. Também dá para recortar foto 5x7, 35 × 45 mm e os tamanhos de {countries} países e regiões.',
    howTo: [
      'Adicione uma foto. O tamanho 3 × 4 cm já está escolhido.',
      'Mova a moldura até a cabeça e os ombros.',
      'Clique em Recortar imagem e baixe.',
    ],
    keywords: [
      'recortar foto 3x4',
      'foto 3x4 no celular',
      'foto 3x4 tamanho',
      'foto 3x4 digital',
      'foto 5x7',
      'foto tipo passe',
    ],
    details: {
      heading: 'Qual tamanho para qual documento',
      note: 'O que vem de um órgão público foi lido em dezembro de 2026. Em “Tamanhos por país”, acima da ferramenta, estão os outros países e regiões.',
      items: [
        {
          name: 'Foto 3x4: tamanho e uso',
          text: '3 × 4 cm, ou 354 × 472 pixels a 300 dpi. É o costume para fichas, carteirinhas e currículos, não a regra de um só órgão. Confirme com quem pediu.',
        },
        {
          name: 'Foto 5x7 para passaporte',
          text: 'A Polícia Federal tira a foto no atendimento. Só crianças menores de 5 anos levam uma foto recente 5x7 com fundo branco.',
        },
        {
          name: 'Em Portugal',
          text: 'Lá o nome é fotos tipo passe. Escolha Portugal na lista de países para ver os tamanhos que costumam pedir.',
        },
      ],
      next: {
        text: 'Vai pedir um visto para os Estados Unidos? Use {page}.',
        variant: 'us-visa',
      },
    },
    faq: [
      {
        question: 'Posso usar a foto 3x4 no passaporte brasileiro?',
        answer:
          'Não. A Polícia Federal tira a foto na hora do atendimento. A 3x4 é para as muitas outras fichas e carteirinhas.',
      },
      {
        question: 'Como recortar foto 3x4 no celular?',
        answer:
          'Abra esta página no navegador do celular, adicione uma foto da galeria, mova a moldura e baixe. Não precisa de aplicativo.',
      },
      {
        question: 'A ferramenta deixa o fundo branco?',
        answer:
          'Não, o fundo continua como está. Fique na frente de uma parede lisa e clara, com a luz do dia de frente.',
      },
      {
        question: 'Como imprimo várias 3x4 na mesma folha?',
        answer:
          'Abra “Folha para imprimir” embaixo do resultado e escolha 10 × 15 cm ou A4. Imprima em 100%, senão as fotos saem menores.',
      },
      {
        question: 'Minha foto é enviada para algum servidor?',
        answer: 'Não. O navegador recorta a foto no seu aparelho, e ela não sai dele.',
      },
    ],
    goodToKnow: [
      'Em “Mais opções” você digita as medidas do seu formulário, limites em KB, ou recorta uma assinatura.',
      'Você recebe um JPG sem os dados de local e de câmera.',
      'Em papel fotográfico de 10 × 15 cm cabem 9 fotos 3x4.',
    ],
  },
  'us-visa': {
    title: 'Foto visto americano 5x5 cm - recortar grátis online',
    description:
      'Tamanho da foto do visto americano: 5x5 cm, ou 600 × 600 pixels no formulário. Recorte a sua com linhas para a cabeça e até 240 KB, grátis.',
    h1: 'Recortar uma foto para o visto americano',
    intro:
      'A foto do visto americano é quadrada: 2 × 2 polegadas, que todo mundo chama de 5x5. Adicione a sua, coloque a cabeça entre as linhas e salve para papel ou para o DS-160.',
    howTo: [
      'Adicione uma foto com fundo branco.',
      'Deixe a cabeça entre as duas linhas.',
      'Clique em Recortar imagem e salve o JPG.',
    ],
    keywords: [
      'tamanho foto visto americano',
      'foto visto americano bebê',
      'foto visto americano criança',
      'foto 5x7 visto americano',
      'ds-160',
    ],
    details: {
      heading: 'Os números da foto do visto',
      note: 'Das páginas de fotos do Departamento de Estado e das instruções do USCIS, dezembro de 2026.',
      items: [
        {
          name: 'Em papel',
          text: '51 × 51 mm, com 25 a 35 mm do queixo ao topo da cabeça. O fundo é branco ou quase branco.',
        },
        {
          name: 'No DS-160',
          text: 'Um JPG quadrado de 600 × 600 a 1200 × 1200 pixels e no máximo 240 KB. A cabeça ocupa de 50 a 69% da altura.',
        },
        {
          name: 'Foto do visto americano de bebê ou criança',
          text: 'O tamanho é o mesmo. Deite o bebê sobre um lençol branco e fotografe de cima, sem mãos nem brinquedos na foto.',
        },
      ],
      next: {
        text: 'Para outros documentos e países, veja {page}.',
        variant: 'photo-sizes',
      },
    },
    faq: [
      {
        question: 'O consulado recebe uma foto que eu mesmo tirei?',
        answer:
          'O consulado decide sobre cada foto. Esta página só acerta o tamanho, os pixels e o peso do arquivo. Ela não avalia o rosto nem o fundo.',
      },
      {
        question: 'A foto do visto americano é 5x7 ou 5x5?',
        answer:
          'É 5x5: 2 × 2 polegadas, ou 51 × 51 mm. A foto 5x7 para o visto americano não serve, porque ela não é quadrada.',
      },
      {
        question: 'E se o formulário recusar o arquivo?',
        answer:
          'Escolha “Visto, pedido on-line” na lista de documentos. A foto sai com 600 × 600 pixels e no máximo 240 KB.',
      },
      {
        question: 'A foto do visto é enviada para algum servidor?',
        answer: 'Não. Tudo acontece no seu navegador, e a foto fica com você.',
      },
    ],
    goodToKnow: [
      'Uma foto com menos de 600 pixels precisa ser ampliada e fica borrada. Use o arquivo original da câmera.',
      'Desligue o filtro de beleza do celular antes de tirar a foto.',
      'Para levar em papel, “Folha para imprimir” embaixo do resultado põe seis em uma foto de 4 × 6 polegadas. Imprima em 100% e sem bordas.',
    ],
  },
};
