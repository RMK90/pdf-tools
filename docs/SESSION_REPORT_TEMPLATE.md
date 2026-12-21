# Session report template

Output this at the end of every session, filled in, as a single Markdown block the owner can copy. Keep every heading. Write "None" where a section is empty.

```markdown
# Session report: S<NN> <title>

- Date:
- Branch:
- PR: <url> (merged | open | none)
- Commit range: <first>..<last>

## Summary for owner
<Plain language, no jargon, eight lines at most: what now works, what does not, anything the owner must do.>

## Completed
| Task | Evidence |
| --- | --- |
| <task from the prompt> | <tests added, command output, file paths> |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |

## Test results
- Unit: <passed>/<total>
- Golden file: <passed>/<total>
- E2E: Chromium <p>/<t>, Firefox <p>/<t>, WebKit <p>/<t>
- Corpus run: <pass rate, or "not run">
- CI on main: <green | red, with link>

## Dependencies added or changed
| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |

## Decisions made this session
<Reversible technical choices, one line each with the reason.>

## Questions for owner
### Blocking
### Non-blocking

## Rule conflicts or risks noticed
<Anything that touched a hard rule in CLAUDE.md, or a new risk.>

## State files updated
- PROJECT_STATE.md: yes | no
- docs/THIRD_PARTY.md: yes | no | not needed
- DECISIONS.md: yes | no | not needed

## Suggested next session
<Scope proposal, three to six bullet points.>
```
