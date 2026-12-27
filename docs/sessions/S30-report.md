# Session report: S30 Spanish public, and four more languages on staging

- Date: 2026-12-27
- Branch: s30-spanish-public, s30-languages, s30-report
- PR: https://github.com/RMK90/pdf-tools/pull/93 (merged), https://github.com/RMK90/pdf-tools/pull/94 (merged), and a last one for this text
- Commit range: 4323120..3618e90, and the commits of the last pull request

## Summary for owner
- Spanish is public at www.unseenkit.com, without ads, with your corrections.
- Portuguese (Brazil), French, German and Italian are complete on staging only. Nobody who speaks them has read them: please have them checked.
- In the lists of languages, the page's language and English come first. The others are folded away.
- From the next publication on, someone with an older page open can still start its tool. Old files are kept for seven days, and the first publication after that removes them. This time there was nothing to keep yet.
- A small gap is left for the first two minutes or so after a publication: a tool may need the page loaded again.
- The quick check from your computer never passed completely today, because its connection loses requests, to other sites too. The checks from GitHub cover the public site.
- Expect the next weekly run to report one known failure, in three browsers. The test is corrected, but it tests the version that is live, so it stays until the next publication.

## Completed
| Task | Evidence |
| --- | --- |
| A. "números en escritura árabe" in Spanish | `content/es/page-numbers.ts`. The phrase was nowhere else, the interface included |
| A. Language of the date in `header-footer`, English and Arabic | The answer, one line under "Good to know" and the description, which also named two languages |
| A. Languages folded away | `language-choices.ts` with unit tests, a browser test in `e2e/stamps.spec.ts` |
| A. Old files stay reachable | `scripts/deploy/kept-files.ts`, 6 unit tests. On staging all 19 files of the version before still answered after the second deployment, 8 of them because they were kept |
| A. The smoke check waits | `live/new-version.ts`. On the public site old answers came for 53 seconds, and it started after 150 |
| A. Spanish public | Commit 34267f8, `SITE_LOCALES=en,ar,es`, `FEATURE_ADS=false` |
| B. Four languages, each with 30 tool pages, 27 pages for an exact need, home, About, interface, words drawn into PDFs | `content/{pt,fr,de,it}`, `messages/`, `addresses/`, `docs/KEYWORDS.md` |
| B. Every tool at 320 px with a file and its result, and a first visit in three tools | `e2e/new-language.spec.ts`, green for all four |
| B. Images to 70 KB, in Portuguese only | `only: ['pt']` in the registry, with measured facts. A small change |

**Real minutes of Part A's publication:** 46 from the finished work to the public site, and 60 until GitHub had checked it. The check before the push took 7, CI 12, one job again 11, staging 2, sorting out its smoke check 11, the publication itself 2.

**What each language adds:** 139 tests in Chromium, 50 in the phone profile, 12 each in Firefox and WebKit, one in dark. That is 1.6 minutes of machine time each. A pull request took 12.2 minutes with three languages, and 11.7 and 13.5 with seven.

### Staging addresses
All start with `https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev`

| Language | Addresses |
| --- | --- |
| pt | `/pt/`, `/pt/juntar-pdf/`, `/pt/comprimir-pdf/`, `/pt/assinar-pdf/`, `/pt/redimensionar-imagem/comprimir-imagem-para-70kb/` |
| fr | `/fr/`, `/fr/fusionner-pdf/`, `/fr/compresser-pdf/`, `/fr/caviarder-pdf/`, `/fr/compresser-pdf-a-une-taille/compresser-pdf-1-mo/` |
| de | `/de/`, `/de/pdf-zusammenfuegen/`, `/de/pdf-komprimieren/`, `/de/pdf-nicht-bearbeitbar-machen/`, `/de/pdf-komprimieren-auf-groesse/pdf-komprimieren-auf-1-mb/` |
| it | `/it/`, `/it/unire-pdf/`, `/it/comprimere-pdf/`, `/it/firmare-pdf/`, `/it/comprimere-pdf-a-una-dimensione/comprimere-pdf-a-1-mb/` |

### Portuguese (Brazil)
**Another structure than English**
- "Enviar" is both to upload and to send. The question on privacy asks "para algum servidor", and mail is "mandar"
- "Página 1 de 9" is the same in Spanish, so the option shows it once
- The home title goes without "online": with it, it was over 60 characters
- `sign` names gov.br and "certificado digital" in one question and says that this is neither

**Unsure of**
- `sign`: "Não prova quem assinou nem que o arquivo continua igual. Se basta, depende da lei e de quem recebe." It says something about the law
- `redact`: "Desenhe pelo menos uma tarja." Is "tarja" for the box known to everyone?
- `flatten`: "Achatar os desenha nela". Stiff
- `resize-image/70kb`: "Olhos e boca têm contorno limpo." and "Cabelo, grama e tecido viram manchas quando você amplia." Judged from the figures, not from looking at the pictures
- `resize-image/70kb`: "Uma foto recebida por aplicativo de mensagem já perdeu qualidade." Usual, but not always so
- `compress-to-size/200kb`: "200 KB bastam para um certificado ou um RG?" The RG is being replaced by the CIN
- `header-footer`: "Cabeçalho, início" and "fim". Literal, since the sides can swap

**Banned words, proposed**
- They sell: fácil, facilmente, simplesmente, rapidamente, instantaneamente, tranquilamente, sem esforço, sem complicação, em segundos, num instante, poderoso, intuitivo, perfeito, de forma simples, fácil or rápida
- European: ficheiro, utilizador, descarregar, ecrã, telemóvel, palavra-passe, registo, contacto, secção, partilhar, vós, vosso

### French
**Another structure than English**
- The build sets the narrow spaces, also before % and in thousands
- `compress`: the question on searchable text became one on "sans inscription". `split`: "Comment diviser un PDF en 2 ?". `sign` asks about an electronic signature with a certificate
- Lines about Arabic letters became lines about accents, ç and œ
- Progress is a noun: "Fusion en cours…"

**Unsure of**
- `protect`: "Il suffit d'un code pour protéger un PDF avec mot de passe : sans lui, personne ne l'ouvre." Bent for a search phrase, and close to selling
- `reorder`: "ici on les pivote et on les supprime aussi". "On" beside "vous"
- `pdf-to-text`: "vous pouvez extraire un PDF en texte brut". `pdf-to-images`: "Passez un PDF en image haute qualité". `redact`: "Censurer un PDF en noir doit enlever le texte". All three forced by search phrases
- `crop-image`: "La photo est-elle moins belle ensuite ?". Informal
- `compress`: "fondent souvent". Figurative. "Il n'y a pas non plus de nombre maximal de fichiers par jour." True, but no other language says it
- Interface: "Vers le début" and "Vers la fin", "Par groupes de pages", "Où je veux", "Écarter" and "Écarté", "marquée pour suppression", "Mentions des tiers", "Plan" for the layer of a watermark
- "Annonces" above an ad: not checked against Google's French wording

**Banned words, proposed**
- They sell: facile, facilement, simplement, rapidement, aisément, sans effort, sans peine, sans souci, en quelques secondes, en quelques clics, instantanément, puissant, intuitif, parfait, d'un simple clic
- One region: courriel, téléverser, cellulaire (Quebec), GSM, septante, nonante (Belgium), natel, huitante (Switzerland)
- English, or not "vous": upload, digital, supporté, PDFs, tu, toi, tes

### German
**Another structure than English**
- Button names stand in „…“, since every noun has a capital
- The counter of pages is "Seite 1/8": "Seite 1 von 8" broke at 320 px
- "Flatten" has no everyday verb, so its button is "Unveränderbar speichern"
- Descriptions often open with a noun or a question, since "Machen Sie aus…" kept repeating
- The introductions of the pages for PDF sizes are shorter, so that they do not repeat each other

**Unsure of**
- `flatten`, H1 of your list: "PDF-Formular unveränderbar speichern". It promises more than the tool does. The page says that a PDF editor can still change the file
- `fill-form`: "Ein Klick auf das Feld genügt dann nicht mehr, um sie zu ändern."
- `pdf-to-images`: "Wann sollte ich eine PDF in ein Bild umwandeln, das eine hohe Auflösung hat?" Stiff, for a search phrase
- `page-numbers`: "Wie kann ich in eine PDF Seitenzahlen erst ab Seite 3 einfügen?" The same
- `unlock`: "…eine Kopie speichern, die sich ohne öffnet." It leaves out the word "Passwort", to stay clear of "ohne Passwort"
- Home: "Kostenlose PDF-Tools mit Datenschutz"
- Interface: "Wo ich es sage" (colloquial), "Anzeigen" above an ad, and "Wie Google Daten von Websites verwendet, die Google-Dienste nutzen", which is our wording and not Google's title

**Banned words, proposed**
- They sell: einfach, kinderleicht, mühelos, spielend, problemlos, bequem, blitzschnell, im Handumdrehen, in Sekunden, leistungsstark, intuitiv, perfekt, nahtlos
- One region: heuer, Natel, parkieren, grösse, schliessen, weiss
- Not "Sie", or English: du, dein, dir, dich, klicke, tippe, Files, uploaden, downloaden, mergen, croppen, Passcode

### Italian
**Another structure than English**
- Buttons are commands ("Unisci PDF"), titles and names infinitives ("Unire PDF")
- "File" is the same in the plural
- The question on privacy says "caricato su un server", since "caricato" alone also means loaded
- `sign` names "firma digitale" and answers "No"

**Unsure of**
- `page-numbers`: "ci sono anche le cifre orientali (١ ٢ ٣)". "Cifre arabe" are 1 2 3 here too
- `sign`: "Se basta, dipende dalla legge e da chi la riceve."
- `format-facts`: "Posso far tornare i JPG un PDF?" and "aloni" for the smudges around letters
- `picture-sizes`: "Una tranquilla, come un ritratto"
- `compress-sizes`: "i caratteri piccoli ne risentono", and "la carta occupa più delle parole", where "carta" also means the identity card
- Interface: "Ogni tot pagine", "Ripeti", "Successiva", "La pagina {page} resta.", "Escluso", "Aggiunto a pagina…" for a signature, which is feminine, "Oscuramento e controllo in corso…", "Appiattimento in corso…", "Leggera / Bilanciata / Forte" under "Livello", "Adatta al contenuto" for cropping, which could suggest making it larger

**Banned words, proposed**
- They sell: facile, facilmente, semplicemente, comodamente, rapidamente, velocemente, perfettamente, senza sforzo, senza fatica, senza complicazioni, in pochi secondi, in un attimo, all'istante, potente, intuitivo, perfetto, in modo semplice, in modo rapido
- Swiss: natel, classatore, formulario
- English, or not "tu": files, upload, uploadare, downloadare, settare, editare, device, tool, cliccare, faccia clic, clicchi, scelga, inserisca, prema

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Nothing kept at the publication of Part A | The version before had no list of its files. From the next publication on there is one | None needed |
| A gap for new pages after a publication | A page of the new version can still meet a server that has the old one, which lacks the new script | Publish the new scripts first, beside the old pages, and the new pages after that |
| A green smoke check from this computer | Its connection loses requests | See "Risks" |

## Test results
- Last weekly run: green, https://github.com/RMK90/pdf-tools/actions/runs/52112895093
- Before the push, `pnpm test:changed`. Part A: unit 2046, browser tests 1780, 8 skipped. Part B: browser tests 2335, 8 skipped, 2 failed, both on Portuguese pages; corrected, and the 83 tests of those pages run again
- CI of part A: https://github.com/RMK90/pdf-tools/actions/runs/52133250987, browser tests 4402, 31 skipped. One WebKit test failed at first, see "Risks"
- CI of part B: https://github.com/RMK90/pdf-tools/actions/runs/52139784138, browser tests 5259, 31 skipped. The run before it failed on the type check of one test file
- Smoke from this computer: staging part A 34 passed, 2 failed. Public site 32 passed, 5 failed, then 34 and 3. Staging part B 42 passed, 6 failed. Every failure was a time limit
- Live checks from GitHub, public site: https://github.com/RMK90/pdf-tools/actions/runs/52138568950, 919 passed, 9 skipped, 3 failed: one test in three browsers that expected the single language link
- Live checks from GitHub, staging part B: https://github.com/RMK90/pdf-tools/actions/runs/52144782503, 1703 passed, 8 skipped, 3 failed: the same test. A first run was cut off at its limit of 20 minutes
- The last pull request before its push: browser tests 2337, 8 skipped

## Dependencies added or changed
None

## Decisions made this session
- D-156 to D-160 in `DECISIONS.md`. Mine: old files are kept for seven days, the details of the waiting check, and that the build sets the French spaces
- With more than three languages the description of the site says how many there are, since their names no longer fit
- The live checks on GitHub may take 45 minutes in place of 20: with seven languages they took 22, since they open every page in every browser
- `new-version.ts` asks a lost request again over a new connection, up to four times

## Questions for owner
### Blocking
- Which of the four languages go public, after the planning chat has read them?
### Non-blocking
- Are the four lists of banned words right?
- German `flatten`: keep the H1 "PDF-Formular unveränderbar speichern", though it promises more than the tool does?

## Rule conflicts or risks noticed
- **The weekly run will fail in one test, three times, until the public site is published again.** The test expected one language link, and with Spanish there is a menu. It is corrected on `main`, but the weekly run tests the commit that is live
- **The connection of this computer loses requests to Cloudflare**, 1 of 40 at best, and to debian.org 7 to 12 of 40, while GitHub lost none. A file sometimes took 12 seconds. So the smoke check fails here in tests that change from run to run. `compare` is not among the live checks on GitHub: on the real sites its engine started in 9 of 9 tries here, and its test passed 6 of 6 when repeated on staging
- **One WebKit test in CI counted the engine file twice** (`merge`, Spanish, first visit). It passed 15 of 15 alone here, and when the job ran again. It is a file of our own, and nothing of a document was sent. I did not find out why
- I published although the smoke check on staging was not green, since both failures passed when repeated three times

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

No branch other than `main` and no open pull request remains.

## Suggested next session
- Corrections from the check of the four languages, and those you approve to the public site. That also ends the failure of the weekly run
- Publish new scripts before new pages, so that no gap is left after a publication
- Run the smoke check on GitHub after a deployment, where the connection is sound, with one command from here
- Fewer pages in the weekly live checks: every page in one browser, and a sample in the others. At ten languages they would take half an hour
- Persian, the second language from right to left
