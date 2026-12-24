# Session report: S16 The public name UnseenKit, the domain, a rehearsal of the launch

- Date: 2026-12-24
- Branch: s16a-name, s16b-texts, s16c-zone, and s16d-report (this report, the state file and a fix of two tests). All deleted; no branch other than `main` and no open PR remains
- PR: https://github.com/RMK90/pdf-tools/pull/40, /41, /42 and /43 (all merged)
- Commit range: 60aea7b..f24b161, then this report

## Summary for owner
- The site is called UnseenKit everywhere, with icons and a picture for sharing. It is on staging. Nothing is public.
- The five settings of `unseenkit.com`, as measured:
  - Always Use HTTPS: not clear, Cloudflare answered with an error of its own. Make sure it is **on**: SSL/TLS, Edge Certificates
  - Email Address Obfuscation: right. Look at the switch all the same: Security, Settings
  - Web Analytics: **change this**: Analytics & Logs, Web Analytics, disable the automatic setup
  - Rocket Loader: right
  - Network Error Logging: **change this**: Network, turn it off. Without a switch there, `docs/LAUNCH.md` step 3 has the other way
- The rehearsal passed with the real values: every check, both sites built, nothing uploaded.
- Still open before the launch: these settings, the phone test, the test library, the competitor round, and the lawyer's wording of the governing law.

## Completed
| Task | Evidence |
| --- | --- |
| A Name, address, operator, law | `scripts/deploy/production.env`. Staging takes the name, the operator, the address and the law from the same file, so you review what goes live. Development builds still say "PDF Tools" |
| A Icons and pictures for sharing | `pnpm pictures:build` makes them from the mark and the colours, and they are committed. A build then needs no browser, and the live checks can compare files byte for byte across computers. A test says when they are out of date |
| A Mail sentence on the privacy page | Both languages, dated 2026-12-24 |
| B Four texts | `docs/sessions/S16-texts.md` |
| C Check of the domain | `pnpm check:zone`, 14 tests. Run once, 46 seconds, and removed again: neither the test page nor its address exists. It is step 7 of `docs/LAUNCH.md` and in the launch checklist |
| D1 Rehearsal | `pnpm deploy:production --dry-run` passed on f24b161 |
| D2 Legal pages | Read from the production build, below |
| D3 Stop | Nothing was published. See "The go-ahead" |

### The rehearsal
| Site | Files | Size | Largest |
| --- | --- | --- | --- |
| Pages, `www.unseenkit.com` | 116 | 2.57 MB | Licence notices 0.50 MB, Arabic font 0.17 MB |
| Tools, `tool.unseenkit.com` | 102 | 12.29 MB | PDF engine 10.42 MB, before compression |

It warned about one thing: Cloudflare advertises a new program, `cf`, and a newer version of the one we use. Neither is needed.

### The legal pages, as the production build shows them
Privacy page, English:
- unseenkit.com runs this site. If you have a question about privacy, write to contact@unseenkit.com. Cloudflare forwards mail for this address to our mailbox at another email provider, so your message passes through both.

Terms, English:
- unseenkit.com runs this site. We offer free tools for PDF files and pictures.
- As far as the law allows, unseenkit.com is not liable for damage that comes from using the site or from not being able to use it.
- These terms are governed by the laws of the United Arab Emirates.
- If you have a question about these terms, write to contact@unseenkit.com.

Privacy page, Arabic, in the order of the source:
- يدير هذا الموقع unseenkit.com. إذا كان لديك سؤال عن الخصوصية، فراسلنا على contact@unseenkit.com. تحوّل Cloudflare الرسائل المرسلة إلى هذا العنوان إلى صندوق بريدنا لدى مزوّد بريد آخر، فتمرّ رسالتك عبرهما.

Terms, Arabic, in the order of the source:
- يدير هذا الموقع unseenkit.com. نقدّم أدوات مجانية لملفات PDF والصور.
- في حدود ما يسمح به القانون، لا يتحمل unseenkit.com المسؤولية عن أي ضرر ينتج عن استخدام الموقع أو تعذّر استخدامه.
- القانون الذي تخضع له هذه الشروط هو قوانين دولة الإمارات العربية المتحدة.
- إذا كان لديك سؤال عن هذه الشروط، فراسلنا على contact@unseenkit.com.

### The go-ahead
- **Command:** `pnpm deploy:production --confirm=www.unseenkit.com`, after the settings are right and `pnpm check:zone` says so.
- **What it does at Cloudflare:** after all checks, it creates two Workers, `pdf-tools-tool` and `pdf-tools-shell`, uploads both sites, and attaches `tool.unseenkit.com` and `www.unseenkit.com`. Cloudflare then makes their DNS records and certificates. It changes no setting of the domain and no other record.
- **How long:** the checks take about 15 minutes. The certificates usually take a few minutes; until then a browser may show a certificate error. Our test page was reachable within a minute.
- **Rolling back:** `pnpm exec wrangler rollback --name pdf-tools-shell`, and `pdf-tools-tool` for the tools. The first deployment has no version before it: remove the domain from the Worker at Cloudflare instead. Browsers that visited keep to https for a year.
- **Afterwards:** `unseenkit.com` without "www" leads nowhere until it has the redirect rule of `docs/LAUNCH.md` step 2.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| A clear answer for Always Use HTTPS | Cloudflare answered plain http with its error 1104, which says nothing about the setting. The check may run only once in this session | The check now waits for a real answer. Run it again after you changed the settings |
| Corpus criterion | The library is empty | Stays open, as for all tools |

## Test results
- Unit: 1,530/1,530 (includes golden)
- Golden file: 213/213
- E2E on CI (PR 42): Chromium 1,072/1,072, Firefox 1,071/1,071, WebKit 1,071/1,071, mobile 1,065/1,065, dark 188/188. 29 skipped on purpose
- Corpus run: not run, the library is empty
- CI on main: red once for f24b161, https://github.com/RMK90/pdf-tools/actions/runs/51583641255: one test of 188 in dark colours. The fault was in the test, see below. The PR of this report fixes it
- Live checks: green after part A (https://github.com/RMK90/pdf-tools/actions/runs/51583542557) and part B (https://github.com/RMK90/pdf-tools/actions/runs/51587495367), which staging runs together with part C

## Dependencies added or changed
| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |
| None | | | | |

## Decisions made this session
- D-090 to D-096 record your decisions. D-097 is the check of the domain.
- A site with another name than UnseenKit gets the pictures without a name, so nobody who copies the code shows ours.
- The check of the domain has a third answer, "unclear", for when Cloudflare answers with an error of its own.
- Parts B and C share one deployment, since C changes nothing on the site.

### New texts
- `share.line`: "Free PDF tools that run in your browser", «أدوات PDF مجانية تعمل داخل متصفحك»
- All others are in `docs/sessions/S16-texts.md`

## Questions for owner
### Blocking
None

### Non-blocking
None

## Rule conflicts or risks noticed
- No hard rule was touched. The only upload to the domain was the test page, for 46 seconds.
- **A weak test, found by CI:** two tests made a locked PDF without copying it out of the engine's memory, so it could be overwritten before it was used. The tool then rightly said that it could not read it. Both now copy it. The tools themselves always copied.
- The corrected check of Always Use HTTPS has tests, but has not run against the real domain.
- The test for the order of the operator and address in Arabic passed at once, because those values were already kept apart from the text around them.
- Staging runs f24b161. The last PR adds only documents and the fix of two tests, so it was not deployed again.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

## Suggested next session
- S17, already set: bold text in `add-text`.
- Before the launch: the settings above, then `pnpm check:zone` again.
- The phone test, the test library and the quick competitor round.
