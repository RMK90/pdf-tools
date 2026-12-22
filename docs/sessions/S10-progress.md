# S10 progress

Read this first after a restart. One branch and one PR per batch, merged when CI is green, then
`pnpm deploy:staging` and the workflow "Live checks of staging".

| Batch | Branch | State |
| --- | --- | --- |
| A mobile performance | `s10a-mobile-perf` | built, in review |
| B images | `s10b-images` | next |
| C protection | `s10c-protection` | |
| D signing and forms | `s10d-sign-forms` | |
| E text stamps | `s10e-stamps` | |
| F crop and properties | `s10f-crop-metadata` | |
| G links and leftovers | `s10g-links-perf` | |

## Tools done

None yet.

## Tools dropped

None.

## Decisions

- A: the engine warms up on idle and visible, or on the first touch or key. Not ahead with Save-Data or 2G.
- A: assets with a fingerprint are immutable for a year on both origins.
- A: the texts of the measurements panel live with the panel, not in the catalogues, so that no production build carries them.

## Arabic texts to review

- `apps/tool-frame/src/diagnostics/text.ts`: all (new, never in production)

## Next step

Merge A, deploy, start B.
