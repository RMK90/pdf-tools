# Page names in five languages

Titles, headings and addresses for the 30 tools in Spanish, Portuguese (Brazil), French, German and Italian. Researched by the planning chat on 2026-12-27, with the method of `docs/KEYWORDS.md`. Meant to be merged into `docs/KEYWORDS.md` as one block of columns for each language.

## Method and limits

- **Source 1:** Google autocomplete (`client=firefox`), about 200 seed phrases: `hl=es gl=es`, `hl=pt-BR gl=br`, `hl=fr gl=fr`, `hl=de gl=de`, `hl=it gl=it`, and eight Spanish phrases again with `hl=es-419 gl=mx`.
- **Source 2:** the tool names on ilovepdf.com in the five languages, read the same day.
- **No search volumes.** Autocomplete says that a phrase is typed, not how often. One country stands for each language. Spanish was checked for Spain, and for Mexico only in eight phrases.
- **Basis column:** A = Google marks the phrase as a popular search. B = Google suggests it with the usual additions (free, online). C = weak or no suggestions: the name follows the competitor or a plain translation, and is the first to check in Search Console later.
- **Review:** compare with real queries in Search Console four to six weeks after each language goes public. After that a changed address needs a redirect.

## Rules for all five

- Addresses are lower case, ASCII only, words joined by hyphens: no accents (`paginas`, `contrasena`, `metadonnees`), German `ä ö ü ß` as `ae oe ue ss`.
- The title is the page part, at most 60 characters, unique in its language. All 150 below were counted and are within 60.
- "Also cover" phrases go into the intro or a question where they read naturally, as in English and Arabic.
- French writes sizes as `Ko` and `Mo`, in titles, texts and the interface. The other four keep `KB` and `MB`.
- Never promise what the suggestions ask for but the tool does not do:
  - unlock: "sin saberla", "sem saber a senha", "sans mot de passe", "ohne Passwort", "senza conoscerla". The page says plainly that the password is needed.
  - pdf-to-text: "editable", "editável", OCR, Word.
  - sign: "gov.br", "certificado digital", "firma digitale". One honest question on the Portuguese and the Italian page says what this signature is and is not.
  - watermark: removing a watermark. French "filigrane pdf gouv" is a government service; do not allude to it.
  - German "PDF reduzieren" means compressing to searchers. Do not use it for flatten.
- Spanish: neutral wording that reads well in Spain and Latin America. "Rellenar" holds in Mexico too. `redact` also covers "testar pdf", the Mexican legal word.

## Pages for an exact need

The patterns below follow what Google suggests. Titles are written as for English, with the phrase first.

| Kind | es | pt | fr | de | it |
| --- | --- | --- | --- | --- | --- |
| PDF to a size | `comprimir-pdf-a-1mb`, "Comprimir PDF a 1 MB" | `comprimir-pdf-para-1mb`, "Comprimir PDF para 1 MB" | `compresser-pdf-1-mo`, "Compresser PDF à 1 Mo" | `pdf-komprimieren-auf-1-mb`, "PDF auf 1 MB komprimieren" | `comprimere-pdf-a-1-mb`, "Comprimere PDF a 1 MB" |
| Image to a size | `comprimir-imagen-a-100kb`, "Comprimir imagen a 100 KB" | `comprimir-imagem-para-100kb`, "Comprimir imagem para 100 KB" | `compresser-image-100-ko`, "Compresser image à 100 Ko" | `bild-komprimieren-auf-100-kb`, "Bild auf 100 KB komprimieren" | `comprimere-immagine-a-100-kb` (weak evidence) |
| Image format to PDF | `jpg-a-pdf` | `jpg-para-pdf` | `jpg-en-pdf` | `jpg-in-pdf` | `jpg-in-pdf` |
| PDF to image format | `pdf-a-jpg` | `pdf-para-jpg` | `pdf-en-jpg` | `pdf-in-jpg` | `pdf-in-jpg` |
| Format to format | `png-a-jpg` | `png-para-jpg` | `png-en-jpg` | `png-in-jpg` | `png-in-jpg` |

Brazil asks for "comprimir imagem para 70k" and "70kb" several times. A 70 KB page for Portuguese alone would answer a need the other languages do not show; decide with the owner.

# Names

## Spanish (es)

| Tool | Address | Title (page part) | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- |
| `merge` | `unir-pdf` | Unir PDF online gratis - juntar archivos PDF en uno | Unir archivos PDF | juntar pdf en uno solo; combinar pdf en un solo archivo | A |
| `split` | `dividir-pdf` | Dividir PDF online gratis - separar páginas en archivos | Dividir un PDF | separar pdf por páginas; separar pdf en dos | A |
| `extract-pages` | `extraer-paginas-pdf` | Extraer páginas de un PDF online gratis | Extraer páginas de un PDF | - | B |
| `delete-pages` | `eliminar-paginas-pdf` | Eliminar páginas de un PDF online gratis y sin registro | Eliminar páginas de un PDF | - | B |
| `reorder` | `ordenar-paginas-pdf` | Ordenar páginas de un PDF online gratis | Ordenar las páginas de un PDF | organizar pdf | B |
| `rotate` | `girar-pdf` | Girar PDF online gratis y guardarlo - rotar páginas | Girar las páginas de un PDF | rotar pdf; girar pdf 90 grados | A |
| `compress` | `comprimir-pdf` | Comprimir PDF online gratis - reducir el tamaño del PDF | Comprimir un PDF | reducir tamaño pdf sin perder calidad; comprimir pdf al máximo | A |
| `compress-to-size` | `comprimir-pdf-a-un-tamano` | Comprimir PDF a un tamaño concreto - de 100 KB a 10 MB | Comprimir un PDF a un tamaño concreto | comprimir pdf a 2mb | B |
| `images-to-pdf` | `imagen-a-pdf` | Convertir imagen a PDF gratis - JPG, PNG y WebP a PDF | Convertir imágenes a PDF | - | A |
| `pdf-to-images` | `pdf-a-imagen` | Convertir PDF a imagen gratis - PDF a JPG o PNG | Convertir un PDF a imágenes | pdf a imagen sin perder calidad; pdf a imagen alta calidad | A |
| `resize-image` | `redimensionar-imagen` | Redimensionar imagen online gratis - en píxeles o en KB | Redimensionar una imagen | cambiar tamaño de imagen | A |
| `protect` | `proteger-pdf-con-contrasena` | Proteger PDF con contraseña gratis - poner clave a un PDF | Proteger un PDF con contraseña | poner contraseña a un pdf | B |
| `unlock` | `quitar-contrasena-pdf` | Quitar contraseña de un PDF gratis - desbloquear PDF | Quitar la contraseña de un PDF | desbloquear pdf | A |
| `sign` | `firmar-pdf` | Firmar PDF online gratis - sin registro, dibuja o escribe | Firmar un PDF | - | C |
| `add-text` | `escribir-en-pdf` | Escribir en un PDF online gratis - añadir texto | Escribir en un PDF | añadir texto a pdf | B |
| `fill-form` | `rellenar-pdf` | Rellenar PDF online gratis - formularios sin registro | Rellenar un formulario PDF | rellenar pdf y firmar | B |
| `flatten` | `aplanar-pdf` | Aplanar PDF online gratis - fijar los campos del formulario | Aplanar un PDF | qué significa aplanar un pdf; para qué sirve aplanar pdf | B |
| `watermark` | `marca-de-agua-pdf` | Añadir marca de agua a un PDF gratis - texto o imagen | Añadir una marca de agua a un PDF | - | B |
| `compare` | `comparar-pdf` | Comparar PDF online gratis - encontrar las diferencias | Comparar dos PDF | - | B |
| `redact` | `censurar-pdf` | Censurar PDF online gratis - tachar texto para siempre | Censurar un PDF | tachar pdf en negro; ocultar texto pdf; testar pdf | B |
| `page-numbers` | `numerar-paginas-pdf` | Numerar páginas de un PDF online gratis | Numerar las páginas de un PDF | - | B |
| `bates` | `numeracion-bates-pdf` | Numeración Bates para PDF online gratis | Añadir numeración Bates a varios PDF | - | C |
| `header-footer` | `encabezado-y-pie-de-pagina-pdf` | Añadir encabezado y pie de página a un PDF gratis | Añadir encabezado y pie de página a un PDF | poner encabezado pdf | C |
| `crop` | `recortar-pdf` | Recortar PDF online gratis - quitar márgenes de página | Recortar un PDF | - | A |
| `metadata` | `metadatos-pdf` | Eliminar o editar metadatos de un PDF gratis | Editar o eliminar los metadatos de un PDF | ver metadatos pdf; borrar metadatos pdf | B |
| `repair` | `reparar-pdf` | Reparar PDF dañado online gratis - PDF corrupto | Reparar un PDF | reparar pdf corrupto | B |
| `convert-image` | `convertir-imagen` | Convertidor de imágenes gratis - JPG, PNG, WebP y más | Convertir una imagen | convertir imagen a jpg; convertir imagen a png | B |
| `compress-image` | `comprimir-imagen` | Comprimir imágenes online gratis - reducir JPG y PNG | Comprimir una imagen | comprimir imagen sin perder calidad | A |
| `pdf-to-text` | `pdf-a-texto` | Convertir PDF a texto gratis - extraer el texto de un PDF | Convertir un PDF a texto | pdf a texto plano; pdf a texto seleccionable | B |
| `crop-image` | `recortar-imagen` | Recortar imagen online gratis - a medida o en círculo | Recortar una imagen | recortar imagen en círculo | A |

## Portuguese, Brazil (pt)

| Tool | Address | Title (page part) | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- |
| `merge` | `juntar-pdf` | Juntar PDF online grátis - unir PDFs em um só arquivo | Juntar arquivos PDF | unir pdf; mesclar pdf | A |
| `split` | `dividir-pdf` | Dividir PDF online grátis - separar páginas em arquivos | Dividir um PDF | separar pdf por páginas; dividir pdf por tamanho; dividir pdf em dois | A |
| `extract-pages` | `extrair-paginas-pdf` | Extrair páginas de PDF online grátis | Extrair páginas de um PDF | - | B |
| `delete-pages` | `excluir-paginas-pdf` | Excluir páginas de PDF online grátis - remover páginas | Excluir páginas de um PDF | remover páginas pdf | B |
| `reorder` | `organizar-pdf` | Organizar PDF online grátis - reordenar as páginas | Organizar as páginas de um PDF | organizar pdf páginas | A |
| `rotate` | `girar-pdf` | Girar PDF online grátis e salvar - rodar páginas | Girar as páginas de um PDF | rodar pdf; girar pdf página por página | A |
| `compress` | `comprimir-pdf` | Comprimir PDF grátis - compactar e reduzir o tamanho | Comprimir um PDF | compactar pdf; reduzir tamanho pdf sem perder qualidade | A |
| `compress-to-size` | `comprimir-pdf-para-um-tamanho` | Comprimir PDF para um tamanho exato - de 100 KB a 10 MB | Comprimir um PDF para um tamanho exato | comprimir pdf para 1mb | B |
| `images-to-pdf` | `imagem-para-pdf` | Converter imagem para PDF grátis - JPG, PNG e WebP | Converter imagens para PDF | - | A |
| `pdf-to-images` | `pdf-para-imagem` | Converter PDF para imagem grátis - PDF para JPG ou PNG | Converter um PDF para imagens | pdf para imagem alta qualidade | A |
| `resize-image` | `redimensionar-imagem` | Redimensionar imagem online grátis - em pixels ou KB | Redimensionar uma imagem | redimensionar imagem sem perder qualidade | A |
| `protect` | `proteger-pdf-com-senha` | Proteger PDF com senha grátis - colocar senha em PDF | Proteger um PDF com senha | - | B |
| `unlock` | `remover-senha-pdf` | Remover senha de PDF grátis - desbloquear PDF | Remover a senha de um PDF | desbloquear pdf | A |
| `sign` | `assinar-pdf` | Assinar PDF online grátis - sem cadastro | Assinar um PDF | - | B |
| `add-text` | `escrever-em-pdf` | Escrever em PDF online grátis - adicionar texto | Escrever em um PDF | - | B |
| `fill-form` | `preencher-pdf` | Preencher PDF online grátis - formulários sem cadastro | Preencher um formulário PDF | preencher pdf pelo celular | B |
| `flatten` | `achatar-pdf` | Achatar PDF online grátis - fixar campos de formulário | Achatar um PDF | achatar pdf para que serve; o que significa achatar pdf | B |
| `watermark` | `marca-dagua-pdf` | Inserir marca d'água em PDF grátis - texto ou imagem | Inserir marca d'água em um PDF | - | B |
| `compare` | `comparar-pdf` | Comparar PDF online grátis - encontrar as diferenças | Comparar dois PDFs | - | B |
| `redact` | `tarjar-pdf` | Tarjar PDF online grátis - ocultar texto para sempre | Tarjar um PDF | tarjar documento pdf; ocultar texto pdf | B |
| `page-numbers` | `numerar-paginas-pdf` | Numerar páginas de PDF online grátis | Numerar as páginas de um PDF | - | B |
| `bates` | `numeracao-bates-pdf` | Numeração Bates para PDF online grátis | Adicionar numeração Bates a vários PDFs | - | C |
| `header-footer` | `cabecalho-e-rodape-pdf` | Inserir cabeçalho e rodapé em PDF grátis | Inserir cabeçalho e rodapé em um PDF | - | C |
| `crop` | `recortar-pdf` | Recortar PDF online grátis - cortar as margens | Recortar um PDF | cortar pdf | A |
| `metadata` | `metadados-pdf` | Remover ou editar metadados de PDF grátis | Editar ou remover os metadados de um PDF | ver metadados pdf; limpar metadados pdf | B |
| `repair` | `reparar-pdf` | Reparar PDF corrompido ou danificado online grátis | Reparar um PDF | reparar pdf danificado | B |
| `convert-image` | `converter-imagem` | Conversor de imagens grátis - JPG, PNG, WebP e mais | Converter uma imagem | converter imagem em jpg; converter imagem para png | B |
| `compress-image` | `comprimir-imagem` | Comprimir imagem online grátis - reduzir JPG e PNG | Comprimir uma imagem | comprimir imagem sem perder qualidade | A |
| `pdf-to-text` | `pdf-para-texto` | Converter PDF para texto grátis - extrair o texto | Converter um PDF para texto | transcrever pdf para texto | B |
| `crop-image` | `recortar-imagem` | Recortar imagem online grátis - sob medida ou em círculo | Recortar uma imagem | recortar imagem redonda | A |

## French (fr)

| Tool | Address | Title (page part) | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- |
| `merge` | `fusionner-pdf` | Fusionner PDF gratuit en ligne - combiner en un seul | Fusionner des fichiers PDF | combiner pdf en un seul; assembler pdf | A |
| `split` | `diviser-pdf` | Diviser PDF gratuit en ligne - séparer les pages | Diviser un PDF | séparer pdf en plusieurs; diviser pdf en 2 | A |
| `extract-pages` | `extraire-pages-pdf` | Extraire des pages d'un PDF gratuit en ligne | Extraire des pages d'un PDF | - | B |
| `delete-pages` | `supprimer-pages-pdf` | Supprimer des pages d'un PDF gratuit en ligne | Supprimer des pages d'un PDF | - | B |
| `reorder` | `reorganiser-pages-pdf` | Réorganiser les pages d'un PDF gratuit en ligne | Réorganiser les pages d'un PDF | organiser pages pdf | B |
| `rotate` | `pivoter-pdf` | Pivoter PDF gratuit en ligne - tourner et enregistrer | Faire pivoter les pages d'un PDF | tourner pdf; pivoter pdf page par page | B |
| `compress` | `compresser-pdf` | Compresser PDF gratuit en ligne - réduire la taille | Compresser un PDF | réduire taille pdf; compresser pdf sans inscription | A |
| `compress-to-size` | `compresser-pdf-a-une-taille` | Compresser PDF à une taille précise - de 100 Ko à 10 Mo | Compresser un PDF à une taille précise | compresser pdf 1 mo | B |
| `images-to-pdf` | `image-en-pdf` | Convertir image en PDF gratuit - JPG, PNG et WebP | Convertir des images en PDF | convertisseur image en pdf | A |
| `pdf-to-images` | `pdf-en-image` | Convertir PDF en image gratuit - PDF en JPG ou PNG | Convertir un PDF en images | pdf en image haute qualité | B |
| `resize-image` | `redimensionner-image` | Redimensionner image en ligne gratuit - pixels ou Ko | Redimensionner une image | redimensionner image pixel | A |
| `protect` | `proteger-pdf-mot-de-passe` | Protéger PDF par mot de passe gratuit en ligne | Protéger un PDF par mot de passe | protéger pdf avec mot de passe | B |
| `unlock` | `deverrouiller-pdf` | Déverrouiller PDF gratuit - enlever le mot de passe | Enlever le mot de passe d'un PDF | enlever mot de passe pdf; supprimer mot de passe pdf | B |
| `sign` | `signer-pdf` | Signer PDF en ligne gratuit - sans inscription | Signer un PDF | - | A |
| `add-text` | `ecrire-sur-pdf` | Écrire sur un PDF gratuit en ligne - ajouter du texte | Écrire sur un PDF | ajouter texte pdf | B |
| `fill-form` | `remplir-pdf` | Remplir PDF en ligne gratuit - sans inscription | Remplir un formulaire PDF | - | B |
| `flatten` | `aplatir-pdf` | Aplatir PDF gratuit en ligne - figer les champs | Aplatir un PDF | - | B |
| `watermark` | `filigrane-pdf` | Ajouter un filigrane à un PDF gratuit - texte ou image | Ajouter un filigrane à un PDF | ajouter filigrane pdf | B |
| `compare` | `comparer-pdf` | Comparer PDF en ligne gratuit - trouver les différences | Comparer deux PDF | - | B |
| `redact` | `caviarder-pdf` | Caviarder PDF gratuit en ligne - masquer du texte | Caviarder un PDF | masquer texte pdf; censurer pdf | B |
| `page-numbers` | `numeroter-pages-pdf` | Numéroter les pages d'un PDF gratuit en ligne | Numéroter les pages d'un PDF | - | B |
| `bates` | `numerotation-bates-pdf` | Numérotation Bates pour PDF gratuit en ligne | Ajouter une numérotation Bates à des PDF | - | C |
| `header-footer` | `en-tete-et-pied-de-page-pdf` | Ajouter en-tête et pied de page à un PDF gratuit | Ajouter un en-tête et un pied de page à un PDF | - | C |
| `crop` | `rogner-pdf` | Rogner PDF gratuit en ligne - couper les marges | Rogner un PDF | - | B |
| `metadata` | `metadonnees-pdf` | Supprimer ou modifier les métadonnées d'un PDF | Modifier ou supprimer les métadonnées d'un PDF | lire métadonnées pdf; effacer métadonnées pdf | B |
| `repair` | `reparer-pdf` | Réparer PDF en ligne gratuit - corrompu ou endommagé | Réparer un PDF | réparer pdf corrompu | B |
| `convert-image` | `convertir-image` | Convertisseur d'images gratuit - JPG, PNG, WebP et plus | Convertir une image | convertir image en jpg; convertir image en png | B |
| `compress-image` | `compresser-image` | Compresser image gratuit en ligne - réduire JPG et PNG | Compresser une image | - | A |
| `pdf-to-text` | `pdf-en-texte` | Convertir PDF en texte gratuit - extraire le texte | Convertir un PDF en texte | extraire pdf en texte | B |
| `crop-image` | `rogner-image` | Rogner image en ligne gratuit - sur mesure ou en rond | Rogner une image | rogner image rond | B |

## German (de)

| Tool | Address | Title (page part) | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- |
| `merge` | `pdf-zusammenfuegen` | PDF zusammenfügen kostenlos online - ohne Anmeldung | PDF-Dateien zusammenfügen | pdf verbinden | A |
| `split` | `pdf-teilen` | PDF teilen kostenlos online - Seiten trennen | PDF teilen | pdf trennen | A |
| `extract-pages` | `pdf-seiten-extrahieren` | PDF-Seiten extrahieren kostenlos online | Seiten aus einer PDF extrahieren | - | B |
| `delete-pages` | `pdf-seiten-loeschen` | PDF-Seiten löschen kostenlos online | Seiten aus einer PDF löschen | - | A |
| `reorder` | `pdf-seiten-sortieren` | PDF-Seiten sortieren kostenlos online - neu anordnen | PDF-Seiten sortieren | pdf seiten neu anordnen | B |
| `rotate` | `pdf-drehen` | PDF drehen und speichern - kostenlos online | PDF-Seiten drehen | - | B |
| `compress` | `pdf-komprimieren` | PDF komprimieren kostenlos online - PDF verkleinern | PDF komprimieren | pdf verkleinern; pdf komprimieren ohne anmeldung | A |
| `compress-to-size` | `pdf-komprimieren-auf-groesse` | PDF auf bestimmte Größe komprimieren - 100 KB bis 10 MB | PDF auf eine bestimmte Größe komprimieren | pdf komprimieren auf 5 mb | B |
| `images-to-pdf` | `bild-in-pdf` | Bild in PDF umwandeln kostenlos - JPG, PNG und WebP | Bilder in PDF umwandeln | - | B |
| `pdf-to-images` | `pdf-in-bild` | PDF in Bild umwandeln kostenlos - PDF in JPG oder PNG | PDF in Bilder umwandeln | pdf in bild umwandeln hohe auflösung | B |
| `resize-image` | `bild-verkleinern` | Bild verkleinern online kostenlos - Pixel oder KB | Bildgröße ändern | bildgröße ändern; bild verkleinern ohne qualitätsverlust | B |
| `protect` | `pdf-mit-passwort-schuetzen` | PDF mit Passwort schützen - kostenlos online | PDF mit Passwort schützen | - | B |
| `unlock` | `pdf-passwort-entfernen` | PDF-Passwort entfernen kostenlos - PDF entsperren | Passwort aus einer PDF entfernen | pdf entsperren | B |
| `sign` | `pdf-unterschreiben` | PDF unterschreiben online kostenlos - ohne Anmeldung | PDF unterschreiben | - | B |
| `add-text` | `text-in-pdf-einfuegen` | Text in PDF einfügen kostenlos online | Text in eine PDF einfügen | pdf text hinzufügen | B |
| `fill-form` | `pdf-formular-ausfuellen` | PDF-Formular ausfüllen kostenlos online | PDF-Formular ausfüllen | - | B |
| `flatten` | `pdf-glaetten` | PDF glätten online - Formular nicht mehr bearbeitbar machen | PDF glätten | was bedeutet pdf glätten; pdf glätten für druck; pdf formular nicht mehr bearbeitbar machen | B |
| `watermark` | `pdf-wasserzeichen-einfuegen` | PDF-Wasserzeichen einfügen kostenlos - Text oder Bild | Wasserzeichen in eine PDF einfügen | - | B |
| `compare` | `pdf-vergleichen` | PDF vergleichen online kostenlos - Unterschiede finden | Zwei PDFs vergleichen | - | B |
| `redact` | `pdf-schwaerzen` | PDF schwärzen kostenlos online - ohne Anmeldung | PDF schwärzen | - | B |
| `page-numbers` | `pdf-seitenzahlen-einfuegen` | PDF-Seitenzahlen einfügen kostenlos online | Seitenzahlen in eine PDF einfügen | pdf seitenzahlen einfügen ab seite 3 | B |
| `bates` | `bates-nummerierung-pdf` | Bates-Nummerierung für PDF kostenlos online | Bates-Nummern in PDFs einfügen | - | C |
| `header-footer` | `pdf-kopf-und-fusszeile-einfuegen` | Kopf- und Fußzeile in PDF einfügen - kostenlos | Kopf- und Fußzeile in eine PDF einfügen | pdf kopfzeile einfügen | C |
| `crop` | `pdf-zuschneiden` | PDF zuschneiden kostenlos online - Ränder entfernen | PDF zuschneiden | - | B |
| `metadata` | `pdf-metadaten` | PDF-Metadaten ändern oder entfernen - kostenlos | PDF-Metadaten ändern oder entfernen | pdf metadaten auslesen; pdf metadaten anzeigen | B |
| `repair` | `pdf-reparieren` | PDF reparieren online kostenlos - beschädigte PDF | PDF reparieren | - | B |
| `convert-image` | `bild-umwandeln` | Bild umwandeln kostenlos - JPG, PNG, WebP und mehr | Bild umwandeln | bild umwandeln in jpg; bild umwandeln in png | B |
| `compress-image` | `bild-komprimieren` | Bild komprimieren kostenlos online - JPG und PNG | Bild komprimieren | - | B |
| `pdf-to-text` | `pdf-in-text` | PDF in Text umwandeln kostenlos online | PDF in Text umwandeln | pdf in textdatei umwandeln | B |
| `crop-image` | `bild-zuschneiden` | Bild zuschneiden online kostenlos - Maß oder Kreis | Bild zuschneiden | - | B |

## Italian (it)

| Tool | Address | Title (page part) | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- |
| `merge` | `unire-pdf` | Unire PDF online gratis - in un unico file | Unire file PDF | unire pdf senza registrazione | A |
| `split` | `dividere-pdf` | Dividere PDF online gratis - separare le pagine | Dividere un PDF | separare pdf; dividere pdf in pagine singole | B |
| `extract-pages` | `estrarre-pagine-pdf` | Estrarre pagine da PDF online gratis | Estrarre pagine da un PDF | - | B |
| `delete-pages` | `eliminare-pagine-pdf` | Eliminare pagine da PDF online gratis | Eliminare pagine da un PDF | - | B |
| `reorder` | `ordinare-pagine-pdf` | Ordinare pagine PDF online gratis - riordinare | Ordinare le pagine di un PDF | riordinare pagine pdf | B |
| `rotate` | `ruotare-pdf` | Ruotare PDF online gratis e salvarlo | Ruotare le pagine di un PDF | ruotare pdf da orizzontale a verticale | B |
| `compress` | `comprimere-pdf` | Comprimere PDF online gratis - ridurre la dimensione | Comprimere un PDF | ridurre dimensione pdf | A |
| `compress-to-size` | `comprimere-pdf-a-una-dimensione` | Comprimere PDF a una dimensione precisa - 100 KB-10 MB | Comprimere un PDF a una dimensione precisa | comprimere pdf a 1 mb | B |
| `images-to-pdf` | `immagine-in-pdf` | Convertire immagine in PDF gratis - JPG, PNG e WebP | Convertire immagini in PDF | - | B |
| `pdf-to-images` | `pdf-in-immagine` | Convertire PDF in immagine gratis - PDF in JPG o PNG | Convertire un PDF in immagini | trasforma pdf in immagine jpg | B |
| `resize-image` | `ridimensionare-immagine` | Ridimensionare immagine online gratis - pixel o KB | Ridimensionare un'immagine | ridimensionare immagine mantenendo proporzioni | B |
| `protect` | `proteggere-pdf-con-password` | Proteggere PDF con password gratis online | Proteggere un PDF con password | - | B |
| `unlock` | `rimuovere-password-pdf` | Rimuovere password da PDF gratis - sbloccare PDF | Rimuovere la password da un PDF | sbloccare pdf protetto | B |
| `sign` | `firmare-pdf` | Firmare PDF online gratis - senza registrazione | Firmare un PDF | - | B |
| `add-text` | `scrivere-su-pdf` | Scrivere su PDF online gratis - aggiungere testo | Scrivere su un PDF | - | B |
| `fill-form` | `compilare-pdf` | Compilare PDF online gratis - senza registrazione | Compilare un modulo PDF | - | B |
| `flatten` | `appiattire-pdf` | Appiattire PDF online gratis - bloccare i campi modulo | Appiattire un PDF | appiattire pdf significato | B |
| `watermark` | `filigrana-pdf` | Aggiungere filigrana a PDF gratis - testo o immagine | Aggiungere una filigrana a un PDF | - | B |
| `compare` | `confrontare-pdf` | Confrontare due PDF online gratis - trovare le differenze | Confrontare due PDF | - | B |
| `redact` | `oscurare-pdf` | Oscurare PDF online gratis - nascondere testo e dati | Oscurare un PDF | oscurare dati sensibili pdf; censurare pdf | B |
| `page-numbers` | `numerare-pagine-pdf` | Numerare pagine PDF online gratis | Numerare le pagine di un PDF | - | B |
| `bates` | `numerazione-bates-pdf` | Numerazione Bates per PDF online gratis | Aggiungere la numerazione Bates ai PDF | - | C |
| `header-footer` | `intestazione-e-pie-di-pagina-pdf` | Aggiungere intestazione e piè di pagina a PDF gratis | Aggiungere intestazione e piè di pagina a un PDF | - | C |
| `crop` | `ritagliare-pdf` | Ritagliare PDF online gratis - tagliare i margini | Ritagliare un PDF | - | B |
| `metadata` | `metadati-pdf` | Rimuovere o modificare metadati PDF gratis | Modificare o rimuovere i metadati di un PDF | visualizzare metadati pdf | B |
| `repair` | `riparare-pdf` | Riparare PDF danneggiato online gratis | Riparare un PDF | riparare pdf che non si apre; riparare file pdf corrotto | B |
| `convert-image` | `convertire-immagine` | Convertitore di immagini gratis - JPG, PNG, WebP e altro | Convertire un'immagine | convertire immagine in jpg; convertire immagine in png | B |
| `compress-image` | `comprimere-immagine` | Comprimere immagine online gratis - ridurre JPG e PNG | Comprimere un'immagine | - | B |
| `pdf-to-text` | `pdf-in-testo` | Convertire PDF in testo gratis - estrarre il testo | Convertire un PDF in testo | trasforma pdf in testo | C |
| `crop-image` | `ritagliare-immagine` | Ritagliare immagine online gratis - su misura o rotonda | Ritagliare un'immagine | ritagliare immagine rotonda | B |

# Evidence

What was seen, by language. `*` marks a phrase Google flags as popular.

Competitor (iLovePDF) names:
ES: Unir PDF, Dividir PDF, Comprimir PDF, PDF a JPG, JPG a PDF, Firmar PDF, Marca de agua, Rotar PDF, Desbloquear PDF, Proteger PDF, Ordenar PDF, Reparar PDF, Números de página, Comparar PDF, Censurar PDF, Recortar PDF, Formularios PDF, Eliminar páginas, Extraer páginas
PT: Juntar PDF, Dividir PDF, Comprimir PDF, PDF para JPG, JPG para PDF, Assinar PDF, Marca d'água, Rodar PDF, Desbloquear PDF, Proteger PDF, Organizar PDF, Reparar PDF, Números de página, Comparar PDF, Ocultar PDF, Recortar PDF, Formulários PDF, Remover páginas, Extrair páginas
FR: Fusionner PDF, Diviser PDF, Compresser PDF, PDF en JPG, JPG en PDF, Signer PDF, Filigrane, Faire pivoter PDF, Déverrouiller PDF, Protéger PDF, Organiser PDF, Réparer PDF, Numéros de pages, Comparer PDF, Censurer PDF, Rogner PDF, Formulaires PDF, Supprimer des pages, Extraire des pages
DE: PDFs zusammenfügen, PDF teilen, PDF verkleinern (/pdf_komprimieren), PDF in JPG, JPG in PDF, PDF unterschreiben, Wasserzeichen, PDF drehen, PDF entsperren, PDF mit Passwort schützen, PDF organisieren, PDF reparieren, Seitenzahlen, PDF vergleichen, PDF schwärzen, PDF zuschneiden, PDF-Formulare
IT: Unisci PDF, Dividere PDF, Comprimi PDF, PDF in JPG, JPG in PDF, Firma PDF, Filigrana, Ruotare PDF, Sbloccare PDF, Proteggi PDF, Organizza PDF, Ripara PDF, Numero di pagine, Confronta PDF, Censura PDF, Ritaglia PDF, Moduli PDF, Rimuovi pagine, Estrai pagine

## ES autocomplete (hl=es gl=es); * = marked popular (subtype 433)
merge: unir pdf* (online, gratis, en uno); juntar pdf* (gratis, en uno, en uno solo); combinar pdf* (gratis, online, sin registro, en un solo archivo)
split: separar pdf* (en paginas, por paginas, en varios pdfs, en dos)
extract: extraer páginas pdf (gratis, online, a jpg)
delete: eliminar páginas pdf (gratis, online, sin registro)
reorder: ordenar páginas pdf (gratis, online)
rotate: girar pdf* (online, gratis, 90 grados, y guardar, a horizontal); rotar pdf (online, gratis, pagina por pagina, 180 grados, y guardar)
compress: reducir tamaño pdf* (gratis, online, sin perder calidad); comprimir pdf al máximo; comprimir pdf a 2mb / 5mb / 10 mb / 1mb
images-to-pdf: imagen a pdf* (gratis, online); pdf-to-images: pdf a imagen* (imagenes, sin perder calidad, jpg, png, alta calidad)
resize: redimensionar imagen* (online, gratis, sin perder calidad, en cm); cambiar tamaño imagen (online gratis, en cm, jpg, png)
protect: poner contraseña pdf (gratis, online); unlock: quitar contraseña pdf* (gratis, online, sin saberla, sabiendola)
add-text: escribir en pdf (gratis, online); añadir texto pdf (gratis)
fill-form: rellenar pdf (online, gratis, sin registro, y firmar)
flatten: aplanar pdf (online, gratis, para que sirve, que significa)
watermark: marca de agua pdf (online, gratis, quitar)
redact: tachar pdf (en negro, gratis, online), tachar texto pdf, tachar datos pdf; ocultar texto pdf (gratis)
page-numbers: numerar páginas pdf (online, gratis)
header: encabezado pdf (weak: quitar/editar/poner encabezado pdf)
metadata: metadatos pdf (online, ver, eliminar, cambiar, editar, borrar)
convert-image: convertir imagen a jpg / a png (gratis); compress-image: comprimir imagenes* (jpg, gratis, online, png, sin perder calidad)
pdf-to-text: pdf a texto (editable, gratis, seleccionable, plano, ocr, online)
crop-image: recortar imagen* (online, en circulo, forma libre, gratis); compare: comparar pdf (online, gratis)

## PT-BR autocomplete (hl=pt-BR gl=br)
merge: juntar pdf* (pdfs*, gratis*, online*, em um só); unir pdf* (pdfs*, gratis, em um só); mesclar pdf* (gratis, online gratuito, de graça)
split: dividir pdf* (por tamanho, em partes, em 2, por paginas, em dois); separar pdf* (por paginas, em imagens, em dois arquivos)
extract: extrair paginas pdf (gratis, online); delete: excluir paginas pdf (gratis, online); remover paginas pdf (online, gratis)
reorder: organizar pdf* (gratis, online, paginas)
rotate: girar pdf* (online, gratis, e salvar, pagina por pagina); rodar pdf (online, pagina por pagina)
compress: compactar pdf* (gratuito, online, para 10mb, sem perder qualidade); comprimir pdf* (grátis*, gratuito, para 10mb / 1mb / 5mb grátis); reduzir tamanho pdf* (gratuito, online, sem perder qualidade)
images: imagem para pdf* (gratuito, online); pdf para imagem* (jpg, png, alta qualidade)
resize: redimensionar imagem* (online, grátis, sem perder qualidade, em cm)
protect: proteger pdf com senha (gratuito, online)
unlock: remover senha pdf* (online, gratis, sem saber a senha); desbloquear pdf* (com senha, grátis, para impressão, para edição)
sign: assinar pdf (gov, com certificado digital, gratuito, online grátis, digitalmente)
add-text: escrever em pdf (online, gratis, de graça, no celular); fill-form: preencher pdf (online, gratis, pelo celular)
watermark: marca d'água pdf (gratis, online; remover/inserir marca d água pdf)
redact: tarjar pdf (gratuito, online; tarjar documento pdf)
page-numbers: numerar paginas pdf (online, grátis); header: cabeçalho pdf weak (adicionar/remover/editar cabeçalho pdf)
crop: cortar pdf* (online, gratuito, no meio, paginas, em 4 partes)  [iLovePDF: Recortar PDF]
metadata: metadados pdf (online, remover, ver, editar, alterar; limpar/apagar metadados pdf)
convert-image: converter imagem em jpg / para png / em png; compress-image: comprimir imagem* (jpg, gratis, para 70k, png, sem perder qualidade, para 1mb)
pdf-to-text: pdf para texto (editavel, word, online; transcrever pdf para texto)
crop-image: recortar imagem* (online, redonda, em circulo, online grátis); compare: comparar pdf (pdfs, online, grátis)

## FR autocomplete (hl=fr gl=fr)
merge: fusionner pdf* (gratuit*, en ligne, sans inscription); combiner pdf* (gratuit, en ligne, en un seul); assembler pdf* (gratuit, en ligne, en un seul)
split: diviser pdf* (gratuit, en ligne, en 2, en plusieurs pdf, page par page); séparer pdf (gratuit, en plusieurs, en 2, en deux, pages)
extract: extraire pages pdf (en ligne, gratuit); delete: supprimer pages pdf (gratuit, en ligne)
reorder: réorganiser pages pdf (gratuit, en ligne); organiser pages pdf (gratuit, en ligne)
rotate: pivoter pdf (gratuitement, en ligne, page par page)
rotate: tourner pdf (gratuit, en ligne; pdf tourner page, tourner un pdf et enregistrer)
compress: compresser pdf* (gratuit*, en ligne, sans inscription, 1 mo gratuit, au maximum); réduire taille pdf (gratuitement, en ligne, mac)
images: image en pdf* (gratuit, en ligne, convertir, convertisseur); pdf en image (gratuit, jpg, haute qualité, png, hd)
resize: redimensionner image* (en ligne, en cm, gratuit, pixel, sans perdre qualité)
protect: protéger pdf mot de passe (gratuit, en ligne; protéger pdf avec mot de passe); unlock: enlever mot de passe pdf (gratuit, en ligne; supprimer mot de passe pdf); déverrouiller pdf (en ligne, gratuit, sans mot de passe, mot de passe oublié)
sign: signer pdf* (en ligne, gratuitement, sans inscription)
add-text: ecrire sur pdf (gratuitement, en ligne); ajouter texte pdf (gratuit, en ligne); fill-form: remplir pdf en ligne (gratuitement, sans inscription)
flatten: aplatir pdf (gratuit, en ligne gratuit, acrobat)
watermark: filigrane pdf (gouv, gratuit, en ligne; ajouter filigrane pdf, supprimer filigrane pdf)
redact: caviarder pdf (gratuit, en ligne); masquer texte pdf (gratuit en ligne)
page-numbers: numéroter pages pdf (gratuit, en ligne); header: "en-tete pdf" nothing
crop: rogner pdf (en ligne, gratuit, en a4); metadata: métadonnées pdf (en ligne; supprimer / modifier / effacer / lire métadonnées pdf)
convert-image: convertir image en jpg / heic en jpg / en png / webp en jpg; compress-image: compresser image* (gratuit, jpeg, jpg, png, en ligne, 50 ko)
pdf-to-text: pdf en texte (gratuit, word, convertir; extraire pdf en texte); crop-image: rogner image (en ligne, gratuit, rond)
compare: comparer pdf (en ligne; comparaison pdf)

## DE autocomplete (hl=de gl=de)
merge: pdf zusammenfügen* (kostenlos*, online, ohne anmeldung); "pdf zusammenführen" is corrected to zusammenfügen; pdf verbinden (kostenlos, online)
split: pdf teilen (kostenlos, online, und zusammenfügen); pdf trennen* (kostenlos, online, ohne anmeldung)
extract: pdf seiten extrahieren (kostenlos, online); delete: pdf seiten löschen* (online, kostenlos); reorder: pdf seiten sortieren (kostenlos, und löschen, online)
rotate: pdf drehen (und speichern, online, kostenlos)
compress: pdf komprimieren* (kostenlos*, online, ohne anmeldung); pdf verkleinern* (kostenlos*, online)
images: bild in pdf umwandeln (kostenlos, online; bild in pdf einfügen is another need); pdf in bild umwandeln (kostenlos, ohne anmeldung, hohe auflösung)
resize: bild verkleinern (online, kostenlos, größe, pixel, ohne qualitätsverlust); bildgröße ändern (online, cm, kostenlos, pixel)
protect: pdf passwort schützen (kostenlos, online); unlock: pdf passwort entfernen (ohne passwort.., online, kostenlos); pdf entsperren (kostenlos, online)
sign: pdf unterschreiben (online, kostenlos, ohne anmeldung, handy, digital)
add-text: text in pdf einfügen (kostenlos, online); fill-form: pdf formular ausfüllen (kostenlos, am pc, und unveränderbar speichern)
watermark: pdf wasserzeichen einfügen (kostenlos, online; entfernen is another need); redact: pdf schwärzen (kostenlos, online, ohne anmeldung, tool)
page-numbers: pdf seitenzahlen einfügen (kostenlos, ab seite 3, online)
header: pdf kopfzeile einfügen (weak; entfernen); crop: pdf zuschneiden (kostenlos, online, ohne anmeldung)
metadata: pdf metadaten ändern / entfernen / auslesen / anzeigen (editor, online)
convert-image: bild umwandeln in jpg / in png (in pdf = other tool); compress-image: bild komprimieren (kostenlos, online, jpg, png, ohne anmeldung)
pdf-to-text: pdf in text umwandeln (kostenlos, online; pdf in textdatei umwandeln); crop-image: bild zuschneiden (online, freihandform, kostenlos)
compare: pdf vergleichen (online, kostenlos, tool, offline); repair: pdf reparieren (online, kostenlos, offline, tool)
flatten: pdf glätten (bedeutung, online, für druck, pdf24, oder nicht, adobe, canva, kostenlos, mac); pdf formular schreibgeschützt speichern; "pdf reduzieren" means compress (größe, ohne qualitätsverlust) - do not use; pdf formular nicht mehr bearbeitbar machen / nicht bearbeitbar speichern (weak); fill-form list has "pdf formular ausfüllen und unveränderbar speichern"

## IT autocomplete (hl=it gl=it)
merge: unire pdf* (online*, gratis, in un unico file, senza registrazione)
split: dividere pdf (online, gratis, in pagine singole, in due parti, in più pagine); separare pdf (online, gratis, in pagine singole)
extract: estrarre pagine pdf (gratis, online; estrarre pagine da pdf); delete: eliminare pagine pdf (gratis, online)
reorder: riordinare pagine pdf (gratis) weak
rotate: ruotare pdf (online, gratis, e salvarlo, da orizzontale a verticale, definitivamente)
compress: comprimere pdf* (gratis, online, a 1 mb / 2 mb / 5 mb gratis, senza registrazione); ridurre dimensione pdf (gratis, online)
images: immagine in pdf (gratis, online, converti); pdf in immagine (gratis, online; converti / trasforma pdf in immagine jpg)
resize: ridimensionare immagine online (in cm, gratis, mantenendo proporzioni, jpg, png)
protect: proteggere pdf con password (gratis, online); unlock: rimuovere password pdf (online gratis, senza conoscerla.., gratis)
unlock: sbloccare pdf (con password, protetto da password gratis, protetto, online, non stampabile)
sign: firmare pdf online (gratis, con firma digitale = other need); add-text: scrivere su pdf (gratis, online); fill-form: compilare pdf online (gratis, senza registrazione)
flatten: appiattire pdf (online, significato, gratis); watermark: filigrana pdf (gratis, online; aggiungi / inserire / rimuovi filigrana pdf)
redact: oscurare pdf (gratis, online; pdf oscurare testo / dati / dati sensibili / parti); censurare pdf (online, weaker)
page-numbers: numerare pagine pdf (gratis, online); header: intestazione pdf weak (aggiungi / inserire intestazione pdf)
crop: ritagliare pdf (online, gratis); metadata: metadati pdf (online; modifica / rimuovi / elimina / visualizzare metadati pdf)
convert-image: convertire immagine in jpg / heic in jpg / webp in jpg / in png; compress-image: comprimere immagine jpg (png, gratis, online, senza perdere qualità)
pdf-to-text: pdf in testo weak (trasforma / convertire pdf in testo); crop-image: ritagliare immagine (contorno = background removal, online, rotonda)
compare: confrontare pdf (online; confrontare due pdf e trovare le differenze); repair: riparare pdf danneggiato (che non si apre, corrotto)

## extra
ES: censurar pdf (gratis, online); recortar pdf* (online, gratis, sin registro)
FR: censurer pdf (gratuit, weaker than caviarder); "en tete pdf" nothing
PT: recortar pdf* (gratuito, online, paginas, sem perder qualidade); ocultar texto pdf (weak)
## holes filled
PT: achatar pdf (gratuito, online, para que serve, o que significa); "nivelar pdf" nothing; reparar pdf (danificado, online, corrompido online grátis); cabeçalho e rodapé weak (inserir cabeçalho e rodapé em pdf); comprimir imagem para 70k / 1mb / 2mb / 10mb / 100kb / 200kb / 70kb
ES: reparar pdf (dañado, online, corrupto, gratis); encabezado y pie de pagina pdf (weak; agregar...); comprimir imagen a 1mb / 2mb / 50 kb / 100 kb / 5mb / 10 mb
FR: reparer pdf (en ligne; réparer pdf corrompu, endommagé); "ajouter en tete pdf" weak; compresser pdf au maximum, a 2 mo, 1 mo gratuit; compresser image a 1mo / a moins de 50 ko / a 100ko
DE: pdf kopf und fußzeile einfügen (weak); pdf komprimieren auf 5 mb / 10 mb / 20 mb / 1 mb / bestimmte größe; pdf seiten neu anordnen (kostenlos, online); pdf text hinzufügen (kostenlos, online); bild komprimieren auf 1 mb / bestimmte größe / 2 mb / 100 kb / 200 kb / 500kb / 300 kb
IT: "intestazione e pie di pagina pdf" nothing; ordinare pagine pdf (gratis, online); comprimere immagine a 1 mb (weak)
## Mexico check (hl=es-419 gl=mx)
llenar pdf: Google answers mostly with "rellenar pdf" (gratis, online, en linea); girar pdf* and rotar pdf* both popular (hoja por hoja, de horizontal a vertical); unir pdf* (gratis*, en uno, en uno solo); juntar pdf* (en uno, en uno solo); censurar pdf (gratis, online); testar pdf (gratis, online, testar documentos pdf, testar texto en pdf) = the Mexican legal word for redacting
