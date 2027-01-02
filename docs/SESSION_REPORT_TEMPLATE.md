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
<Only links, and the counts of what ran.>
- Last weekly run: <green | red, with link>
- `pnpm push:checked`, the lines that it printed: unit <passed>, <failed>, browser tests <passed>, <failed>, <skipped>
- CI of the pull request: <link>, browser tests <passed>, <skipped>
- Smoke, after a publication: staging <passed>, public site <passed>
- Benchmarks and corpus run: <only if they ran>

### What the checks cost
<The table of `node scripts/ci/waits.ts --since=<day>`, and where the hours went, see "How a session ends" in docs/TESTING.md.>

| | From | To | Hours |
| --- | --- | --- | --- |
| Building, until the last lane handed over | | | |
| Joining, until the last batch was on staging | | | |
| Closing, until the report was merged | | | |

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
