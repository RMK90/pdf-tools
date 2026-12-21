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
| Learn anything from messages | Only the tool state, an error code and a coarse height |
| Another website embeds the tool | Refused by `frame-ancestors` |
| A third-party script added inside the frame | Refused by the policy, never requested |

## What it does not stop

| Risk | Detail | Mitigation |
| --- | --- | --- |
| **The shell swaps the frame for a copy** | A shell script can remove our frame, show a look-alike and read the file the user picks there. Shown to work in all three browsers. The user cannot tell, because the address bar shows our name either way | None inside architecture A. This is the main argument for B |
| The shell draws over the frame | A layer on top can show fake buttons or a fake file field | None inside A |
| Clickjacking of the real frame | A shell script can move the frame under the pointer. Harmless today: no click in the tool sends anything | Keep it that way: no action in the frame may release data |
| Timing and coarse height | The shell learns when work starts and ends, and the frame's height in steps of 160 px. That hints at size | Accepted. Height steps are enforced by the schema |
| Cookies | Cookies ignore ports and can span subdomains, so a shell script could set one that the tool origin receives | The tool sets and reads none. A separate domain removes this |
| Weak spots in the policy | A content policy does not cover WebRTC | Only our own code runs there. Dependencies are pinned and few |
| A malicious document | Could exploit a bug in the engine, but only inside a WebAssembly sandbox in a worker without network access beyond our own origins | Keep MuPDF current |
| Browser extensions and security software | They can read or change any page. Seen in this session: an antivirus product on the owner's computer adds its own script to unencrypted pages in Firefox, inside the tool frame too, despite the policy | Outside our control. Say so in the privacy page. HTTPS prevents it unless the software also intercepts HTTPS |
| Compromise of our build or host | Whoever controls the tool origin controls everything | Pinned dependencies, reviewed changes, public source with the exact revision linked |

## Two architectures (P-005, owner decision)

**A. Tool frame inside a shell page that carries ads.** What S03 built.

**B. Tool as its own page on the tool origin, with no third-party scripts. Ads only on shell pages.**
The shell page explains the tool and links to it. The tool page sends `frame-ancestors 'none'` and
`Cross-Origin-Opener-Policy: same-origin`.

| | A: frame in an ad page | B: own page without ads |
| --- | --- | --- |
| Honest but curious ad script reads the document | Blocked (tested) | Blocked: it is not on the page |
| Malicious ad script tricks the user into giving it the file | **Possible** (shown in all three browsers) | Not on the tool page. It can still imitate the tool on the shell page or steer to another site, but the address bar then shows the wrong place |
| A shell page that opened the tool navigates it elsewhere | Possible | Cut off by the opener policy in Chromium and Firefox. The tested WebKit build did not cut it off, but the address bar shows the change |
| The claim we can make | "Ads cannot read your file", with an exception that is hard to explain | "There is no third-party code on the page that handles your file", which anyone can check |
| Ad income | Ads visible while the tool is used, which is when users stay longest | Ads only before and after. Expect less income per visit; the size is unknown until measured |
| Search engines | Tool and text on one page | Text stays on the shell page. The tool page is not indexed |
| Steps for the user | None extra | One extra click |
| Code | Messages, height, sandbox | Simpler: language and tool id move to the URL, and the message protocol goes away |

### Same site or a separate domain for the tool origin

| | Subdomain (`tools.example.com`) | Separate domain (`example-tools.com`) |
| --- | --- | --- |
| Script access between origins | Blocked (tested) | Blocked (tested) |
| Process separation in Chromium | Yes. The frame had its own process, helped by `Origin-Agent-Cluster` | Yes, by default |
| Shared cookies | A shell script can set a cookie for the whole domain | Impossible |
| Storage | Not partitioned from other pages of the site | Partitioned when embedded |
| Address bar in B | The name the user knows | An unknown name at the moment of trust, which looks like phishing |
| Cost and upkeep | One domain | Two domains, two reputations |

### Recommendation

**B, on a subdomain.** The promise is about hostile code, and A fails against a hostile ad in a way
that no header fixes. A subdomain is enough, because the tool uses no cookies, and in B the visible
name matters more than the remaining cookie risk.

A stays safe for as long as shell tool pages carry no third-party script, which is the case today.
The decision is needed before the first ad script and is cheapest before the Phase 1 interface is
built. Cost of B: less ad income per visit, one more click, and changes to SPECS sections 3.3 and 7.1.
