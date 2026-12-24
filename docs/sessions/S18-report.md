# Session report: S18 UnseenKit is live

- Date: 2026-12-24
- Branch: s18a-nel, and s18b-launch (this report and the state files). Both deleted; no branch other than `main` and no open PR remains
- PR: https://github.com/RMK90/pdf-tools/pull/46 and /47 (both merged)
- Commit range: a7a27bf..fdc8cf7, then this report

## Summary for owner
- **The site is live** at https://www.unseenkit.com, since 24 December 2026, 15:34 UTC (19:34 in the UAE), from commit fdc8cf7.
- Every check of the live site passed.
- **Next for you, first:** `unseenkit.com` without "www" leads nowhere yet. At Cloudflare: Rules, Redirect Rules, template "Redirect from root to WWW".
- **Then the search engines:** step 10 of `docs/LAUNCH.md`. Google and Bing each give you a value. Send me both, and I publish them. Then you press "Verify" and submit the sitemap.
- If your own computer does not find the site yet, your router still remembers that it did not exist. That passes by itself; a phone on mobile data shows it now.

## Completed
| Task | Evidence |
| --- | --- |
| 1 Network Error Logging | `check:zone` and the live checks accept its headers. The sentence on the privacy page stays (D-101) |
| Decisions | D-099 to D-101 |
| The settings of the domain | Step 2 was missing from the prompt, so I asked, and you chose `pnpm check:zone` first. It found Web Analytics still on. You turned it off, and the second run said "right" for every setting |
| 3 Published | `pnpm deploy:production --confirm=www.unseenkit.com`, after every check passed again |
| 4 Live checks | 851 passed, 4 skipped, in three browsers. Every file is served byte for byte as built |
| Records | `PROJECT_STATE.md`, `README.md`, `docs/LAUNCH.md` |

### The five points of step 5
| Point | Result |
| --- | --- |
| `/en/` and `/ar/` open over https | Yes, with valid certificates |
| No `noindex` | None, in the text or the headers of all 94 pages of the sitemap |
| Sitemap | 94 addresses, all on `www.unseenkit.com` |
| One tool in each language | Merge works in English and Arabic, in Chromium, Firefox and WebKit, and sends nothing while it works |
| Ads are off | No place for ads and no script of others on any of the 94 pages |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| The lawyer's wording of the governing law | Stays open, by your decision (D-099) | A change of the text needs your approval, then a new deployment |

## Test results
- Unit: 1,551/1,551 (includes golden)
- Golden file: 216/216
- E2E on CI: Chromium 1,078/1,078, Firefox 1,077/1,077, WebKit 1,077/1,077, mobile 1,071/1,071, dark 193/193, without the tests skipped on purpose
- Corpus run: not run, the library is empty
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/51611411812
- Live checks of the public site: green, https://github.com/RMK90/pdf-tools/actions/runs/51616057350

## Dependencies added or changed
| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |
| None | | | | |

## Decisions made this session
- D-099 to D-101 (yours). None of my own.

## Questions for owner
### Blocking
None

### Non-blocking
- Did you turn Network Error Logging off? You decided to keep it on, but none of the 94 pages sends its headers now. The privacy page says that such reports "may" be sent, so it promises nothing false. If it is meant to be off, I would take that sentence out.

## Rule conflicts or risks noticed
- No hard rule was broken. With Web Analytics on, every page would have carried a script of Cloudflare. Do not turn it on again: the live checks would find it, but only when they run.
- Browsers that visited the site use only https for it for a year. It must stay on a host with https.
- There is no earlier version to go back to until the second deployment. Until then, going back means taking the domain off the Worker.
- `check:zone` calls "Files as uploaded" wrong when Cloudflare answers https with a temporary error. It should say "unclear", as it does for plain http. Seen in the first run today, and not changed.
- The site was not looked at on a real phone.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

## Suggested next session
- The values for Google and Bing, and a new deployment.
- What the phone test finds.
- The small fix of `check:zone`.
- The test library and the quick round of the competitor test.
