# S03 spike: isolation of the tool frame

Question Q-002: does a cross-origin frame fully isolate documents from scripts on the shell origin, in
Chromium, Firefox and WebKit, including downloads?

**Answer: yes for the real frame, on all three engines. No for the page around it.** A shell script
cannot reach into the frame, but it can replace the frame with a copy. See `docs/THREAT_MODEL.md`.

## Method

- Two origins, served from the production builds by `scripts/static-server`, with the headers from the generated `_headers` file.
- `e2e/isolation.spec.ts` adds a script element to the shell page and attacks from there. It is given every help short of running in the frame, such as the exact `blob:` address of the result.
- Playwright 1.66.1: Chromium 161, Firefox 162, WebKit 27.2, and a mobile profile (Pixel 7, Chromium).
- The suite ran twice: with the tool on the same site (`localhost:4321` and `localhost:4322`), which is what CI runs, and once with the tool on another site (`127.0.0.1:4322`). All 56 isolation and merge tests passed both times.

## Results

| Attack | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| `contentDocument`, `contentWindow.document`, DOM, canvas, file input, `eval`, `location.href`, `document.domain` | Blocked | Blocked | Blocked |
| Observe file change, drag, drop and paste events | Nothing seen | Nothing seen | Nothing seen |
| `fetch`, `XMLHttpRequest`, `import`, `Worker` or frame on the result's `blob:` address | Blocked | Blocked | Blocked |
| `revokeObjectURL` on it, then download | No effect, download intact | Same | Same |
| localStorage, sessionStorage, IndexedDB, Cache | Not visible | Not visible | Not visible |
| OPFS | Not visible | Not visible | Not visible, see limits |
| `fetch`, `no-cors` fetch, script element or worker on tool files | Blocked | Blocked | Blocked |
| Messages outside the schema | None | None | None |
| Third-party script inside the frame | Blocked by the policy, never requested | Same | Same |
| Tool embedded by another site | Refused | Refused | Refused |

Limits:

- Picking, dropping and pasting use synthetic events, except in Chromium, where a real file is also dropped through the browser's own hit testing.
- The Windows build of WebKit cannot create OPFS files in a test session, so the check has nothing to find there. The test records which stores were really written.
- WebKit is Playwright's build, not Safari on a Mac or iPhone.

### Zero network

`e2e/no-network.ts` watches a complete merge. While loading, every request must be a plain GET for a
file in the build's `asset-manifest.json`. Then the browser goes offline and no request may even be
attempted until the result is saved. Passes in English and Arabic on all three engines.

### Attacks that worked

Shown once by script, not kept as tests, since they are properties of the web and not of our code.

| Attack | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| Shell replaces the frame with its own file field and reads the picked file | Works | Works | Works |
| Shell places a layer over the frame | Works | Works | Works |
| Shell opens the tool as its own window and later navigates it away | Works | Works | Works |
| Same, when the tool page sends `Cross-Origin-Opener-Policy: same-origin` | Blocked | Blocked | Works |

### Sandbox tokens

| Token | Needed for |
| --- | --- |
| `allow-scripts` | Running the tool at all |
| `allow-same-origin` | Without it the frame gets an opaque origin: no storage, no workers from its own files, and messages that name no origin to check |
| `allow-downloads` | Saving the result |

Not granted: forms, popups, modals, top navigation, presentation, pointer lock. The frame's `allow`
attribute is empty. Chromium warns that the first two tokens together let a frame leave its sandbox.
That applies only when frame and page share an origin, which the site config rejects.

### Seen on the way

An antivirus product on the owner's computer adds a script to unencrypted pages in Firefox, the tool
frame included. The zero-network test ignores that one host outside CI and notes it in the test output. In CI nothing is
ignored.
