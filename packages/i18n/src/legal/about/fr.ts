import { typeset } from '../../typeset-french.ts';
import type { LegalText } from '../types.ts';

/** What the page says about ads, which is another thing once they are shown. */
const money = {
  without:
    "Des annonces financeront ce site. Il n'y en a pas encore. Quand il y en aura, Google saura quelle page vous avez ouverte, mais les annonces ne peuvent pas lire votre fichier.",
  withAds:
    'Des annonces financent ce site. Google sait quelle page vous avez ouverte, mais les annonces ne peuvent pas lire votre fichier.',
};

export const fr = (ads: keyof typeof money): LegalText =>
  typeset({
    title: 'À propos de ce site',
    description:
      "Des outils gratuits pour PDF et images, qui fonctionnent dans votre navigateur. Qui les finance, où est le code, et comment vérifier que rien n'est envoyé.",
    h1: 'À propos de ce site',
    intro:
      "{operator} est un ensemble d'outils gratuits pour les PDF et les images. Ils fonctionnent dans votre navigateur : vos fichiers ne quittent pas votre appareil.",
    sections: [
      {
        id: 'tools',
        heading: 'Ce que vous pouvez faire ici',
        body: [
          'Fusionner, diviser, compresser, convertir, signer et modifier des PDF, ou redimensionner et convertir des images. Tous les outils sont gratuits, en {languages}, et sans inscription.',
        ],
      },
      { id: 'money', heading: 'Qui paie', body: [money[ads]] },
      {
        id: 'code',
        heading: 'Le code est ouvert',
        body: [
          'Tout le monde peut lire comment fonctionnent les outils. Cette page a été créée à partir de {source}, sous licence AGPL-3.0-or-later.',
        ],
      },
      {
        id: 'check',
        heading: 'Vérifiez vous-même la confidentialité',
        body: [
          [
            'Ouvrez un outil et ajoutez un fichier.',
            'Coupez la connexion : désactivez le Wi-Fi ou débranchez le câble.',
            "Utilisez l'outil et enregistrez le résultat.",
          ],
          "Tout continue de fonctionner, car c'est votre propre appareil qui fait le travail. Pour regarder de plus près, ouvrez l'onglet réseau des outils de développement de votre navigateur : votre fichier n'est dans aucune requête.",
        ],
      },
      {
        id: 'contact',
        heading: 'Contact',
        body: [
          'Quelque chose ne marche pas, ou il vous manque un outil ? Écrivez à {email}. Merci de ne pas joindre de fichiers privés.',
        ],
      },
    ],
  });
