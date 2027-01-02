# Threat model: documents in the browser

Covers tier 1 tools, where a document never leaves the device. Server jobs are added in Phase 2.
Evidence: `docs/spikes/S03-isolation.md`.

## What we protect

| Asset | Why it matters |
| --- | --- |
| Bytes of the document and of the result | The promise that documents are never shared |
| Text, page images, file names, sizes, page counts | Each can reveal what the document is |
| Passwords typed to open or protect a file | Often reused elsewhere |
| The fact that a certain person handled a certain document | No identifiers, no tracking |

## Who we protect it from

- Third-party code on the shell pages: ads and consent tools, including a compromised or malicious advert.
- Other websites the user has open.
- A document made to attack the tool.
- Network observers.

## Trust boundaries

| Boundary | Kept by |
| --- | --- |
| Shell origin and tool origin | The browser's same-origin policy |
| Tool page and the outside | Content Security Policy of the tool origin |
| Messages between shell and frame | Schema in `packages/frame-protocol`, exact origin and window checks |
| Tool page and engine | A worker. Only error codes come back, never the engine's own messages |

## What the isolation stops

Each row was attacked in Chromium, Firefox and WebKit.

| Attack by a script on the shell page | Result |
| --- | --- |
| Read the frame's document, canvases, file input or variables | Blocked |
| Observe picking, dropping or pasting a file in the frame | Not visible to the shell |
| Read, import, embed or revoke the result, knowing its exact `blob:` address | Blocked |
| Read localStorage, sessionStorage, IndexedDB, Cache or OPFS of the frame | Blocked |
| Load the frame's scripts or engine | Blocked |
| Learn anything from messages | Only the tool state, an error code, a coarse height, that the tool wants to fill the window or to cover all of it, that somebody pressed the mark of the site in such a tool (`home`), that it is done with the window or the focus it was lent (`release`), and which tool a person goes on with (D-129). The result itself passes from tool to tool inside the frame. With `?perf=1`, outside production, the shell asks for the panel of measurements; the panel stays in the frame and nothing comes back |
| Send a choice of its own | On the pages for ID photos the shell may name a country and a document (`choose`), two ids of at most 64 letters. The frame looks both up in its own list and drops what is not there. The choice sets a size that the person sees and can change. Nothing comes back, and while a file is being worked on it is ignored |
| Say that the browser's Back button was pressed (`back`), or that the page was loaded again while a file was open (`lost`) | Possible for any script on the page. With `back` the frame closes what lies over its pages, or the file, and asks first if something is not saved. The question is drawn in the frame, so no script can answer it. `lost` shows one sentence. Nothing comes back but a height once the file is closed |
| Send a size of its own | From the search of the home page the shell may name a size such as `350kb` (`init.size`), digits and a unit. It fills in an option that the person sees and can change |
| Learn from the card "Open a file" what somebody opened | The card has one height for every file and for none, and says nothing but `idle` until a tool opens. Then the shell learns which tool, as with "Continue with". **A PDF with text opens the editor by itself, so the shell learns that one was opened.** The page of the editor is asked for before there is a file, so no request tells our server of it |
| Take a file that is dropped or pasted beside the card | Our script on the page only sees that files are held over the window, or that Ctrl or Cmd went down, and then lends the frame the window or the focus. The drop and the paste happen in the frame. `e2e/open-file.spec.ts` listens on the page and finds no file. A hostile script could take the window for itself, which is the first accepted risk below |
| Reload the frame, as "Try again" does | Possible for any script on the page. It ends the work in the tool and reveals nothing |
| Another website embeds the tool | Refused by `frame-ancestors` |
| A third-party script added inside the frame | Refused by the policy, never requested |

## Architecture

The tool runs in a frame inside shell pages that will carry ads (architecture A, D-026). The owner
chose it knowing the risks below. Its conditions (condition 5, a page of each tool without ads, was
removed by D-034):

| Condition | Kept by |
| --- | --- |
| 1. The only third-party script admitted is the AdSense loader, and trust extends to what it loads (D-103) | `apps/web/src/scripts/ads.ts`, the policy in `apps/web/src/lib/headers.ts`, `e2e/shell-policy.spec.ts` without ads and `e2e/ads-on.spec.ts` with them |
| 2. Every creative in a cross-origin frame. Nothing that writes creatives into the page | How AdSense shows its ads: in frames of Google's own origins, checked with the real script in all three browsers (S19). `live/browser.spec.ts` repeats it on a site with ads |
| 3. Fixed, reserved, labelled slots. Never in, over or near the tool frame. Nothing sticky, floating, overlaid or interstitial | `AdSlot`, `ads` in `packages/config`, `e2e/ads.spec.ts`. While the editor covers the window, no ad is in view and none is asked for: the rest of the page is unseen and `inert`. The places are there before a file is chosen and again once it is closed |
| 4. We say "ads cannot read your file", never "no third-party code on the page" | Review of texts |

The tool origin serves only the documents of the frame, at the paths of the tool pages. Opened as a
page, one sends people to the shell page of the same tool (`e2e/tool-origin.spec.ts`). Only the shell
may embed it (`frame-ancestors`).

**The site as an app.** It can be installed (D-132). An installed app may offer itself for opening files,
or as a target for sharing. The system then hands the file to the shell page, not to the frame, so the
manifest has neither. `e2e/install.spec.ts` compares all of it exactly. There is no service worker on
either origin.

**The policy of the shell with ads.** Google supports no list of origins, since they change without
notice. So the policy trusts scripts by hash (`'sha256-…' 'strict-dynamic'`): the build writes one small
script into each page, which starts ours, and only what a trusted script loads may run. `'unsafe-inline'`,
`https:` and `http:` stand there for old browsers; those that know hashes ignore them. `'unsafe-eval'` is
what Google asks for. `frame-src` admits any https address, because Google does not say which ones it
uses. This gives an attacker little: a script that may add a frame is trusted already. Without ads, the
policy admits this project's own scripts and frames only.

Without ads, the policy of the shell allows frames of the tool origin and `blob:` addresses. Firefox and WebKit treat
saving a result as the frame going to its `blob:` address, and refuse it without that entry. It opens
nothing to third parties: only a script that already runs on the page can make such an address, and it
could fill a frame without one. The isolation tests run without the shell policy, to show that the
documents are safe even if the policy is not there.

## Accepted risks

Accepted by the owner with D-026, and again with D-034, which removed the page without ads: no part of
the site now avoids the shell. They exist once a third-party script runs on a shell page: Google's, when
ads are on. On the public site they are off, on staging they are on. Conditions 1 to 4 limit them.

| Risk | Detail | What limits it |
| --- | --- | --- |
| **The shell swaps the frame for a copy** | A shell script can remove our frame, show a look-alike and read the file the user picks there. Shown to work in all three browsers. The user cannot tell, because the address bar shows our name either way | Conditions 1 and 2: a creative in a cross-origin frame cannot do this, only the provider's own script can |
| The editor covers all of the page | It looks like an app, so people look less at the page around it. A script of the shell could show a copy just as well, as in the row above | The same. The mark and the name of the site are in the bar, and the address stays in view |
| The shell draws over the frame | A layer on top can show fake buttons or a fake file field | The same |
| Clickjacking of the real frame | A shell script can move the frame under the pointer. Harmless today: no click in the tool sends anything but the id of a tool | Keep it that way: no action in the frame may release data |
| The shell sends the user to a fake page | A script can change where any link of the page leads. The address bar then shows the wrong place | Condition 1 |
| Favourite and recent tools | Kept in `localStorage` of the shell (D-130), so a third-party script there can read them: ids of tools, no file and no person | Ads are off. Ids only, the last four |
| Timing and coarse height | The shell learns when work starts and ends, and the frame's height in steps of 160 px. That hints at how many files are listed | Height steps are enforced by the schema. The pages of a file show in a box of fixed height that scrolls inside the frame, so the height says nothing about how many pages a file has. A tool that shows one page to work on asks to fill the window (`fill`) as soon as a file is chosen, whatever the file holds, and the shell takes the height from the window. The editor asks for all of it (`window`), at the same moment. Whether something is unsaved is never said |

## Other limits

| Risk | Detail | Mitigation |
| --- | --- | --- |
| Cookies | Cookies ignore ports and can span subdomains, so a shell script could set one that the tool origin receives | The tool sets and reads none. With ads, Google may set cookies for the whole domain, and browsers would then send those to the tool origin too. They hold Google's own identifiers and nothing of a document. A separate domain removes this |
| Weak spots in the policy | A content policy does not cover WebRTC | Only our own code runs there. Dependencies are pinned and few |
| A malicious document | Could exploit a bug in the engine, but only inside a WebAssembly sandbox in a worker without network access beyond our own origins | Keep MuPDF current |
| Browser extensions and security software | They can read or change any page. Seen in S03: an antivirus product on the owner's computer adds its own script to unencrypted pages in Firefox, inside the tool frame too, despite the policy | Outside our control. Say so in the privacy page. HTTPS does not always prevent it: in S06 the same product also intercepted HTTPS in Firefox, rewrote the policy of staging pages to allow its own host, and loaded its script there |
| The host sees requests | Cloudflare sees the IP address, the page and the kind of browser of every visitor. It also sends `NEL` and `Report-To` headers, which have some browsers report failed connections to it. On staging they cannot be turned off, and on the public site they stay on (D-101) | The privacy page says so. No logs are kept in our account |
| Compromise of our build or host | Whoever controls the tool origin controls everything. The host (Cloudflare, D-031) could also change files on the way, for example by adding a script | Pinned dependencies, reviewed changes, public source with the exact revision linked. `pnpm test:live` compares every served file with the local build, byte for byte, and checks every header |

## Same site or a separate domain for the tool origin

| | Subdomain (`tools.example.com`) | Separate domain (`example-tools.com`) |
| --- | --- | --- |
| Script access between origins | Blocked (tested) | Blocked (tested) |
| Process separation in Chromium | Yes. The frame had its own process, helped by `Origin-Agent-Cluster` | Yes, by default |
| Shared cookies | A shell script can set a cookie for the whole domain | Impossible |
| Storage | Not partitioned from other pages of the site | Partitioned when embedded |
| Cost and upkeep | One domain | Two domains, two reputations |

**Recommendation: a subdomain.** The tool uses no cookies, and one domain is cheaper to keep and
easier to trust. Decided so: `www.unseenkit.com` and `tool.unseenkit.com` (D-091).
