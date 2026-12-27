# Session report: S32 Photos for documents and forms, print sheet, 17 pages

- Date: 2026-12-27 to 2026-12-28
- Branch: s32-id-photo, s32-report
- PR: https://github.com/RMK90/pdf-tools/pull/98 (merged), and the one that holds this report (merged)
- Commit range: 4c38447..1c14709, and the commits of the last pull request

## Summary for owner
- There is a new tool for passport, visa and ID photos, in all seven languages, on staging only. The public site has nothing of it.
- You choose a country and a document, move the frame and press one button. The size is already right when the page opens.
- It also takes the numbers of a person's own form, a file size between two limits, and a signature.
- The result can be printed as a sheet with many photos, on 10 x 15 cm or A4.
- 34 sizes are backed by an authority. All others are marked as "usually asked for".
- **Please do:** have the planning chat read the texts of the 17 pages, listed below. Then say if they may go public.
- The picture pages no longer mention leaves, hair or grass. The notices file is kept out of Google from the next publication on.

## Completed
| Task | Evidence |
| --- | --- |
| Part 0: picture pages | `fixtures/photos/` was empty, so the sentences were reduced to what was measured, in seven languages |
| Part 0: how that is checked | `scene-words.ts` lists words for scenes (leaves, hair, grass, branches, bricks and more) in each language. `photoShows` lists what the test photos hold, now nothing. A page that names a scene outside that list fails. It finds only scenes that are in the list of words |
| Part 0: notices file | `X-Robots-Tag: noindex` on the shell, with a test. The build check lets only this file be hidden on the public site |
| A: data | `packages/tools/src/id-photos/data.ts`: 151 entries, 399 documents. A test fails on a row without grade or source, and on a notice at grade C |
| B: the mode | `packages/ui/src/id-photo.tsx`, `e2e/id-photo.spec.ts` with the no-network proof in English and Arabic |
| B: first visit | Tested in seven languages at 1280 and 390 px: country set, a photo and one press give the result, all needed parts in the first window, no nested scrolling |
| C: print sheet | An action on the result, because it needs the photo just made and its millimetres, and a separate tool would ask for the file again. Tests measure 35 x 45 mm in the JPG (within 0.2 mm) and in the PDF |
| D: 17 pages | Below. Tables by country and for other documents, a card on the home page, language links only between languages that have the page |
| D: words never used | Proposed per language in `docs/KEYWORDS.md`, "ID photos". A test checks the pages and the words of the tool |

### Pages on staging
| Language | Page | Address |
| --- | --- | --- |
| en | id-photo | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/crop-image/crop-photo-to-passport-size/ |
| ar | id-photo | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/قص-الصور/قص-صورة-شخصية-4-6/ |
| es | id-photo | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/es/recortar-imagen/recortar-foto-carnet/ |
| pt | id-photo | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/pt/recortar-imagem/foto-3x4/ |
| fr | id-photo | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/fr/rogner-image/recadrer-photo-identite/ |
| de | id-photo | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/de/bild-zuschneiden/passbild-zuschneiden/ |
| it | id-photo | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/it/ritagliare-immagine/ritagliare-fototessera/ |
| en | us-visa | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/crop-image/us-visa-photo-2x2/ |
| ar | us-visa | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/قص-الصور/قص-صورة-الفيزا-الأمريكية/ |
| es | us-visa | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/es/recortar-imagen/foto-visa-americana/ |
| pt | us-visa | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/pt/recortar-imagem/foto-visto-americano/ |
| fr | us-visa | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/fr/rogner-image/photo-visa-usa/ |
| de | us-visa | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/de/bild-zuschneiden/visum-foto-usa/ |
| it | us-visa | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/it/ritagliare-immagine/foto-visto-usa/ |
| en | dv-lottery | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/crop-image/dv-lottery-photo/ |
| ar | dv-lottery | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/قص-الصور/قص-صورة-اللوتري-الأمريكي/ |
| en | photo-signature | https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/crop-image/photo-and-signature-resize/ |

### Rows of grade A: the authority's own page was read
"us-visa" also stands under the United States, with the same source.

| Country | Document | Size | Head | File | Source |
| --- | --- | --- | --- | --- | --- |
| us-visa | visa | 2x2 in | 25-35 mm | - | https://travel.state.gov/content/travel/en/passports/how-apply/photos.html |
| schengen | visa | 35x45 mm | - | - | https://mzv.gov.cz/jnp/en/information_for_aliens/supporting_documents_overview/photo.html |
| BR | passport | 50x70 mm | - | - | https://www.gov.br/pf/pt-br/assuntos/passaporte/links/lista-geral |
| CA | passport | 50x70 mm | 31-36 mm | - | https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html |
| FR | id-card | 35x45 mm | 32-36 mm | - | https://www.service-public.gouv.fr/particuliers/vosdroits/F10619 |
| FR | passport | 35x45 mm | 32-36 mm | - | https://www.service-public.gouv.fr/particuliers/vosdroits/F10619 |
| DE | health-card | 35x45 mm | - | - | https://www.aok.de/pk/versichertenservice/foto-gesundheitskarte/ |
| IN | passport-online | 630x810 px | 80-85 percent | - | https://hcigaborone.gov.in/ |
| IN | pan-photo | 25x35 mm | - | -20 KB | https://tin.tin.proteantech.in/pan/InstructionDSC.html |
| IN | pan-signature | 45x20 mm | - | -10 KB | https://tin.tin.proteantech.in/pan/InstructionDSC.html |
| IT | passport | 35x45 mm | - | - | https://www.poliziadistato.it/articolo/10301 |
| IT | id-card | 35x45 mm | - | - | https://www.cartaidentita.interno.gov.it/richiedi/modalita-di-acquisizione-delle-foto/ |
| ES | dni | 26x32 mm | - | - | https://www.boe.es/buscar/act.php?id=BOE-A-2025-6601 |
| AE | passport | 35x45 mm | - | - | https://icp.gov.ae/en/faq/ |
| GB | passport | 35x45 mm | 29-34 mm | - | https://www.gov.uk/photos-for-passports/photo-requirements |
| GB | passport-online | 600x750 px | - | 50-10000 KB | https://www.gov.uk/photos-for-passports |
| US | passport | 2x2 in | 25-35 mm | - | https://travel.state.gov/content/travel/en/passports/how-apply/photos.html |
| US | green-card | 2x2 in | 25-35 mm | - | https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf |
| US | dv-lottery | 600x600 px | - | -240 KB | https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html |

### Rows of grade B: an official document, seen in search results or in your file
| Country | Document | Size | Head | File | Source |
| --- | --- | --- | --- | --- | --- |
| us-visa | visa-online | 600x600 px | 50-69 percent | -240 KB | https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html |
| AU | passport | 35x45 mm | 32-36 mm | - | https://www.passports.gov.au/passport-photos |
| BH | id-card | 40x60 mm | - | - | https://www.iga.gov.bh/ |
| BH | id-card-online | 933x1244 px | - | -2000 KB | https://www.iga.gov.bh/ |
| FR | driving-licence | 35x45 mm | - | - | https://permisdeconduire.ants.gouv.fr/aide-et-contact/demarches-en-ligne |
| FR | carte-vitale | 35x45 mm | - | 50-2000 KB | https://didacticiel.ameli.fr/assures/ordinateur/ |
| DE | id-card | 35x45 mm | 32-36 mm | - | https://www.stadt-koeln.de/politik-und-verwaltung/presse/mitteilungen/27532/index.html |
| DE | passport | 35x45 mm | 32-36 mm | - | https://www.stadt-koeln.de/politik-und-verwaltung/presse/mitteilungen/27532/index.html |
| DE | residence-permit | 35x45 mm | 32-36 mm | - | https://www.stadt-koeln.de/politik-und-verwaltung/presse/mitteilungen/27532/index.html |
| IN | passport | 2x2 in | - | - | https://www.indianembassyberlin.gov.in/ |
| MX | infantil | 25x30 mm | - | - | https://consulmex.sre.gob.mx/dallas/ |
| MX | passport | 35x45 mm | - | - | https://consulmex.sre.gob.mx/dallas/ |
| MX | credencial | 35x50 mm | - | - | https://www.upibi.ipn.mx/ |
| ES | passport | 26x32 mm | - | - | https://www.caib.es/ |
| AE | emirates-id | 35x45 mm | - | - | https://icp.gov.ae/wp-content/uploads/2021/11/icao_english.pdf |

### Rows left at C
363 rows. Of those you named: Germany's driving licence, Absher and the Saudi ID card. Also left: Italy's and the UK's driving licences, the PAN card on paper, and the whole wide list. There is no row of the kind "cv", since no source was read; the size buttons serve it.

### Notices, in all seven languages
#### ca-passport

- en: Canada's passport office doesn't take photos made at home: a photographer has to take them. Your photo is still good for other cards and forms.
- ar: لا يأخذ مكتب الجوازات الكندي صورة ملتقطة في المنزل، بل صورة من مصور. يمكنك استخدام صورتك في بطاقات ونماذج أخرى.
- es: La oficina de pasaportes de Canadá no recibe fotos hechas en casa: tiene que tomarlas un fotógrafo. Tu foto sirve para otras tarjetas y formularios.
- pt: O setor de passaportes do Canadá não recebe fotos feitas em casa: um fotógrafo precisa tirar. Sua foto ainda serve para outros cartões e formulários.
- fr: Le bureau des passeports du Canada ne prend pas de photo faite à la maison : un photographe doit la prendre. La vôtre sert pour d'autres cartes et formulaires.
- de: Das kanadische Passamt nimmt keine selbst gemachten Fotos: Ein Fotograf muss sie aufnehmen. Für andere Karten und Formulare können Sie Ihr Foto verwenden.
- it: L'ufficio passaporti del Canada non prende foto fatte in casa: deve scattarle un fotografo. La tua foto va bene per altre tessere e moduli.

#### de-documents

- en: German offices take only digital photos from a registered photographer or their own terminal. Your photo is still good for other cards and applications.
- ar: لا تأخذ الدوائر الألمانية إلا صورة رقمية من مصور مسجل أو من جهازها. يمكنك استخدام صورتك في بطاقات وطلبات أخرى.
- es: Las oficinas alemanas solo reciben fotos digitales de un fotógrafo registrado o de su propio terminal. Tu foto sirve para otras tarjetas y solicitudes.
- pt: Os órgãos alemães só recebem fotos digitais de um fotógrafo registrado ou do próprio terminal. Sua foto ainda serve para outros cartões e pedidos.
- fr: Les administrations allemandes ne prennent que des photos numériques d'un photographe enregistré ou de leur borne. La vôtre sert pour d'autres cartes et candidatures.
- de: Die Ämter nehmen nur digitale Fotos von registrierten Fotografen oder vom Terminal im Amt. Für andere Karten und Bewerbungen können Sie Ihr Foto verwenden.
- it: Gli uffici tedeschi prendono solo foto digitali di un fotografo registrato o del loro terminale. La tua foto va bene per altre tessere e candidature.

#### fr-documents

- en: French offices take only photos from a professional photographer or an authorised booth. Your photo is still good for other cards and applications.
- ar: لا تأخذ الدوائر الفرنسية إلا صورة من مصور محترف أو كشك مرخص. يمكنك استخدام صورتك في بطاقات وطلبات أخرى.
- es: Las oficinas francesas solo reciben fotos de un fotógrafo profesional o de una cabina autorizada. Tu foto sirve para otras tarjetas y solicitudes.
- pt: Os órgãos franceses só recebem fotos de um fotógrafo profissional ou de uma cabine autorizada. Sua foto ainda serve para outros cartões e pedidos.
- fr: La mairie ne prend que des photos d'un photographe professionnel ou d'une cabine agréée. La vôtre sert pour d'autres cartes et candidatures.
- de: Französische Ämter nehmen nur Fotos von einem Fotografen oder aus einer autorisierten Kabine. Für andere Karten und Bewerbungen können Sie Ihr Foto verwenden.
- it: Gli uffici francesi prendono solo foto di un fotografo professionista o di una cabina autorizzata. La tua foto va bene per altre tessere e candidature.

#### fr-licence

- en: The online request takes a photo with a code from a photographer or an authorised booth. Your photo is still good for other cards and applications.
- ar: يأخذ الطلب الإلكتروني صورة برمز من مصور أو كشك مرخص. يمكنك استخدام صورتك في بطاقات وطلبات أخرى.
- es: La solicitud en línea pide una foto con código, de un fotógrafo o una cabina autorizada. Tu foto sirve para otras tarjetas y solicitudes.
- pt: O pedido on-line usa uma foto com código, de um fotógrafo ou de uma cabine autorizada. Sua foto ainda serve para outros cartões e pedidos.
- fr: La demande en ligne prend une photo avec un code, d'un photographe ou d'une cabine agréés. La vôtre sert pour d'autres cartes et candidatures.
- de: Der Online-Antrag nimmt ein Foto mit Code von einem Fotografen oder aus einer autorisierten Kabine. Für andere Karten und Bewerbungen können Sie Ihr Foto verwenden.
- it: La richiesta online usa una foto con codice, di un fotografo o di una cabina autorizzata. La tua foto va bene per altre tessere e candidature.

#### fr-vitale

- en: The health insurer asks for a photo from a professional or an authorised booth. Your photo is still good for other cards and applications.
- ar: يطلب التأمين الصحي صورة من مصور محترف أو كشك مرخص. يمكنك استخدام صورتك في بطاقات وطلبات أخرى.
- es: El seguro de salud pide una foto de un profesional o de una cabina autorizada. Tu foto sirve para otras tarjetas y solicitudes.
- pt: O seguro de saúde pede uma foto de um profissional ou de uma cabine autorizada. Sua foto ainda serve para outros cartões e pedidos.
- fr: L'Assurance maladie demande une photo d'un professionnel ou d'une cabine agréée. La vôtre sert pour d'autres cartes et candidatures.
- de: Die Krankenversicherung verlangt ein Foto vom Fotografen oder aus einer autorisierten Kabine. Für andere Karten und Bewerbungen können Sie Ihr Foto verwenden.
- it: L'assicurazione sanitaria chiede una foto di un professionista o di una cabina autorizzata. La tua foto va bene per altre tessere e candidature.

#### br-passport

- en: Brazil's Federal Police takes the passport photo at the desk. Only children under 5 bring one, 5 × 7 cm on a white background.
- ar: تلتقط الشرطة الاتحادية البرازيلية صورة الجواز في المكتب. يحضر الأطفال دون 5 سنوات فقط صورة 5×7 سم بخلفية بيضاء.
- es: La Policía Federal de Brasil toma la foto del pasaporte en su oficina. Solo los menores de 5 años llevan una, de 5 × 7 cm con fondo blanco.
- pt: A Polícia Federal tira a foto do passaporte no atendimento. Só crianças menores de 5 anos levam uma, 5x7 com fundo branco.
- fr: La police fédérale du Brésil prend la photo du passeport au guichet. Seuls les enfants de moins de 5 ans en apportent une, 5 x 7 cm sur fond blanc.
- de: Die brasilianische Bundespolizei nimmt das Passfoto am Schalter auf. Nur Kinder unter 5 Jahren bringen eines mit, 5 x 7 cm vor weißem Hintergrund.
- it: La polizia federale del Brasile scatta la foto del passaporto allo sportello. Solo i bambini sotto i 5 anni ne portano una, 5 × 7 cm su sfondo bianco.

### What it adds, compressed
| Where | Size |
| --- | --- |
| Pages for ID photos: the mode | 4.3 KB |
| Pages for ID photos: sizes and words of one language | 4.4 to 5.0 KB |
| Every tool page | 1.4 KB |
| The worker of the picture tools | 1.1 KB, nearly all for the print sheet |

The largest page is at 87.6 of 153.6 KB allowed. A public build has neither the mode nor its data.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Raise Germany's driving licence, Absher | No page of the authority could be read | They stay "usually asked for" |
| DS-160 limits at grade A | The page refuses automated reading. The numbers come from its text in search results | Open the page once by hand, and I raise the row |

## Test results
- Last weekly run: green, https://github.com/RMK90/pdf-tools/actions/runs/52112895093
- Before the push, `pnpm test:changed`: browser tests 2364 passed, 8 skipped, 22 failed. See "Risks"
- CI of the pull request: https://github.com/RMK90/pdf-tools/actions/runs/52173665120, browser tests 5389 passed, 31 skipped
- Smoke, after a publication: staging green, https://github.com/RMK90/pdf-tools/actions/runs/52175773988. Public site: not published
- Benchmarks and corpus run: only the engine benchmark of CI, green

## Dependencies added or changed
None

## Decisions made this session
- D-166 to D-168 are yours, written down. Mine are D-169 (the mode only on its own pages), D-170 (print sheet on the result) and D-171 (a size in a table opens through a message with two ids)
- The two lines stand at the middle of the head size that the office allows
- Italy has no lines, because its page measures the face to the forehead and not to the top of the head
- Each language's main page names its own countries, so the number of facts may differ there

## Questions for owner
### Blocking
None
### Non-blocking
- May the pages go public once the texts are read? Each page has one switch, `stagingOnly`
- Germany opens on the driving licence, the most searched document, whose size is only "usually asked for". Would you rather open on the health card, which is grade A?
- The pages say "149 countries". The list counts Hong Kong, Macau, Taiwan and the Palestinian Territories among them. Is "countries" fine, or "countries and regions"?

## Rule conflicts or risks noticed
- **The local run before the push had 22 failures.** They were old expectations: the home page has one card more, and each language one file of words more. I changed those tests, ran their files again, and CI then passed in full
- The tests of the size plan, the sheet plan and the file limits were written together with their code, so I did not see those fail first
- Sizes can change. Each row has the day it was read, but nothing reminds us to read it again
- The German page says that the Barmer allows a photo from a phone. That is from its text in search results, not from its page
- Nobody on our side reads Spanish, Portuguese, French, German or Italian as a first language, and these texts speak of official rules

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

No branch other than `main` and no open pull request remains.

## Suggested next session
- Corrections from the planning chat, then the 17 pages public
- A yearly look at the rows of grade A and B, as a list that a script prints
- Persian, the second language from right to left
