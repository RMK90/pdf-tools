# Session report: S19 Google AdSense is ready, with ads still off

- Date: 2026-12-25
- Branch: s19a-ads, and s19b-report (this report and the state files). Both deleted; no branch other than `main` and no open PR remains
- PR: https://github.com/RMK90/pdf-tools/pull/49 and the one of this report (both merged)
- Commit range: 5719e3d..5c9990c, then this report

## Summary for owner
- **Everything for ads is built and switched off.** The public site was not touched: no ads, no request to Google, the same privacy page.
- **Staging runs with ads on, in test mode.** You see empty boxes labelled "Advertisements": Google shows no real ads until it approves the site. Look at https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/merge-pdf/
- **Ads cannot reach the tools.** With ads around it, the merge tool sent nothing, in both languages and in Chromium, Firefox and WebKit.
- **Pages draw as fast with ads as without**, and nothing moves when ads come.
- **Google's consent message does not exist in Arabic.** Arabic readers in Europe will see it in English.
- **Decide before launch:** short tool pages have a lot of ads for little text (see "Google's rules" below).
- After Google approves the site, your clicks are listed below. Then one change in one file turns ads on.
- I also fixed a rare fault in the signing tool. It reaches the public site with the next publication.

## What works on staging with ads on
| Point | Result |
| --- | --- |
| Google's script runs under our policy | Yes, in all three browsers. It asked for an ad for every place shown, and our policy refused nothing |
| `Report-Only` first, then enforced | Chromium and WebKit on staging: both, no violation. Firefox on staging: enforced only, in the live checks on GitHub. Security software on this computer changes pages in Firefox, so `Report-Only` was shown there only with a test page in this computer's Firefox |
| Ads in frames of another origin | Every frame of Google was closed to our page, in all three browsers. Seen with unfilled units. **Real ads could not be checked before approval** |
| Places | 5 on a computer, 3 on a phone, none on the privacy page, the terms and the 404 page |
| "Privacy settings" in the footer | Tested with a stand-in for Google. On staging it stays hidden, because the message does not exist in your account yet |

## What the policy header had to become
Without ads it is exactly what it was. With ads, on the pages only:

`script-src 'sha256-…' 'unsafe-inline' 'unsafe-eval' 'strict-dynamic' https: http:; frame-src <tool origin> blob: https:; object-src 'none'; base-uri 'none'`

| Opened | Why |
| --- | --- |
| Scripts trusted by hash, and what they load | Google supports no list of addresses. The hash form works, so no server and no Worker is needed |
| `'unsafe-eval'` | Google's script needs it |
| `'unsafe-inline'`, `https:`, `http:` | For old browsers only. Those that know hashes ignore them |
| Frames of any https address | Google does not name its frames and says that addresses change |

Google documents only the form with a nonce, not the one with hashes (https://support.google.com/adsense/answer/16283098). It works today, and the live checks would show it if that changes. The tool origin's policy did not change.

## Google's rules and our pages
| Rule | Where we stand |
| --- | --- |
| Label: only "Advertisements" or "Sponsored Links" (https://support.google.com/adsense/answer/1346295) | Ours said "Advertisement" / «إعلان». Changed to "Advertisements" / «إعلانات» |
| Not close to buttons and downloads. No distance is given, except 150 px for games (same page) | At least 48 px from any link or button of the page, measured on all 94 pages. Farther from the tool than `adMinDistancePx`, checked by a test |
| No hidden ads (https://support.google.com/adsense/answer/1354736) | A place that is not shown gets no ad |
| **Not more ads than content (https://support.google.com/adsense/answer/10502938). No number is given** | **The one to watch.** Ads take 24% of a page's area on a computer (28% at most) and 18% on a phone (21% at most). The shortest pages have about 230 words next to five ads. My advice: turn off `tool-side-lower`, the 300x600, for the start |
| Consent in the EEA, the UK and Switzerland through a certified platform (https://support.google.com/adsense/answer/13554116) | Google's own message, your decision. 32 languages, without Arabic (https://support.google.com/adsense/answer/10924669) |
| Test ads | `data-adtest="on"` is used on staging only. Google does not document it for display ads, so do not click ads on staging |

## Your clicks in AdSense, after approval
1. **Auto ads off:** Ads, By site, `unseenkit.com`, edit.
2. **Ad units:** Ads, By ad unit, Display ads, size "Fixed". One for each place: `home-top`, `home-side`, `home-side-lower`, `home-feed`, `home-end`, `tool-below`, `tool-content`, `tool-side`, `tool-side-lower`, `tool-end`. Send me the ten numbers. They are not secret.
3. **European message:** Privacy & messaging, European regulations, Create. With "Do not consent", English as the default, and `https://www.unseenkit.com/en/privacy/` as the privacy policy. Publish it.

Names of buttons may differ a little, since I cannot see your account.

## Turning ads on later
In `scripts/deploy/production.env`, in one change: `FEATURE_ADS=true`, `AD_UNITS=home-top=…, …` and `ADS_SINCE=<day>`. Then `pnpm deploy:production --confirm=www.unseenkit.com`. The policy, the privacy page and the footer follow by themselves, and the build fails when one of the three is missing. Details: `docs/LAUNCH.md`, "When ads start".

## Completed
| Task | Evidence |
| --- | --- |
| 1 Policy header | `headers.ts`, `starter.ts`, `e2e/ads-on.spec.ts`, `live/browser.spec.ts` |
| 2 Ad units | `scripts/ads.ts`, `AD_UNITS`. Loaded after the page is drawn |
| 3 Consent | Footer button, only where Google says a choice exists |
| 4 Privacy page | Your text for ads, chosen by the flag. Both addresses of Google answer. Other sentences: `docs/sessions/S19-texts.md` |
| 5 Tests | Google is never asked in CI, a stand-in answers |
| With ads off, nothing changes | Production build before and after the ads work compared file by file: all 94 pages, the headers and the rest are the same, except one unused style rule and the file name that follows from it. The later change to the ad boxes, which are not on those pages, came after that comparison. On the tool origin, the headers are the same and the script has a new name, because it carries the new texts of this session and the signing fix |
| Largest Contentful Paint with ads | 1,180 to 1,456 ms on GitHub. Budget: 2,000 ms. CI now measures it each time, with Google's script left out |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Real ads, and the real consent message | They need Google's approval and your message | Look at staging after your clicks, before ads go live |
| Publishing | Not asked for in this session | With the change that turns ads on, or earlier for the signing fix |

## Test results
- Unit: 1562/1562
- Golden file: part of the unit tests, all passed
- E2E: Chromium 1107 passed, Firefox 1106, WebKit 1106, phone 1100, dark 193. None failed
- Live checks of staging: 853 passed, 6 skipped that do not apply there
- Corpus run: not run
- CI on the last commit before the merge: green, 14 of 14

## Dependencies added or changed
None

## Decisions made this session
- D-103 to D-106: the provider and the new policy, consent, the privacy text, the ad units. The first three are yours.
- An ad goes away when its place changes size, for example when a tablet is turned. Asking for a new one without the reader doing anything is against Google's rules.
- Places for ads are no landmarks for screen readers. Several with the same name were a fault that the live checks found.

## Questions for owner
### Blocking
None

### Non-blocking
1. Start without `tool-side-lower`, the 300x600 beside the text? I recommend it.
2. Publish the signing fix soon, or together with ads? It is rare: after placing a signature with the keyboard, the arrow keys sometimes did not move it.

## Rule conflicts or risks noticed
- Hard rule 9 holds: the tool origin has no script, frame or request of others.
- Google may set cookies for the whole domain. Browsers would then send them to the tool origin too. They hold Google's identifiers and nothing of a document. Noted in `docs/THREAT_MODEL.md`.
- With ads on, we trust Google's script fully on the pages around the tools. It could replace a tool with a copy. You accepted this risk with D-026.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

## Suggested next session
- Put in the ten numbers, and decide on `tool-side-lower`.
- Look at real ads and the consent message on staging, in both languages.
- Turn ads on, publish, and run the live checks.
- Later: compare what the places earn, and drop the weak ones.
