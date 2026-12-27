import type { LegalText } from '../types.ts';

/** What the page says about ads, which is another thing once they are shown. */
const money = {
  without:
    'Os anúncios vão pagar este site. Ainda não há nenhum. Quando houver, o Google vai saber qual página você abriu, mas os anúncios não podem ler seu arquivo.',
  withAds:
    'Os anúncios pagam este site. O Google sabe qual página você abriu, mas os anúncios não podem ler seu arquivo.',
};

export const pt = (ads: keyof typeof money): LegalText => ({
  title: 'Sobre este site',
  description:
    'Ferramentas grátis para PDF e imagens que funcionam no seu navegador. Quem paga, onde está o código e como conferir que seus arquivos não saem daí.',
  h1: 'Sobre este site',
  intro:
    '{operator} é um conjunto de ferramentas grátis para PDFs e imagens. Elas funcionam no seu navegador, então seus arquivos não saem do seu dispositivo.',
  sections: [
    {
      id: 'tools',
      heading: 'O que você pode fazer aqui',
      body: [
        'Juntar, dividir, comprimir, converter, assinar e editar PDFs, ou redimensionar e converter imagens. Todas as ferramentas são grátis, em {languages}, e não precisa de cadastro.',
      ],
    },
    { id: 'money', heading: 'Quem paga', body: [money[ads]] },
    {
      id: 'code',
      heading: 'O código é aberto',
      body: [
        'Qualquer pessoa pode ler como as ferramentas funcionam. Esta página foi gerada a partir de {source}, sob a licença AGPL-3.0-or-later.',
      ],
    },
    {
      id: 'check',
      heading: 'Confira você a privacidade',
      body: [
        [
          'Abra uma ferramenta e adicione um arquivo.',
          'Fique sem internet: desligue o Wi-Fi ou tire o cabo.',
          'Use a ferramenta e salve o resultado.',
        ],
        'Continua funcionando, porque quem faz o trabalho é o seu próprio dispositivo. Para ver mais de perto, abra a aba de rede nas ferramentas de desenvolvedor do navegador: seu arquivo não está em nenhuma requisição.',
      ],
    },
    {
      id: 'contact',
      heading: 'Contato',
      body: [
        'Algo não funciona, ou falta uma ferramenta? Escreva para {email}. Por favor, não anexe arquivos privados.',
      ],
    },
  ],
});
