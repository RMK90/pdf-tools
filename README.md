# pdf-tools (working title)

Free PDF tools that respect your privacy. No accounts, no limits on everyday tools, and your documents are never shared with third parties.

- Most tools run entirely in your browser. The file never leaves your device.
- English and Arabic, with proper right-to-left support.
- Open source under AGPL-3.0-or-later.

Status: early development. See `PROJECT_STATE.md`.

## Documents

| File | Purpose |
| --- | --- |
| `SPECS.md` | Product and technical specification |
| `ROADMAP.md` | Phases and quality gates |
| `DECISIONS.md` | Decision log |
| `PROJECT_STATE.md` | Current status |
| `CLAUDE.md` | Working instructions for Claude Code |
| `docs/THIRD_PARTY.md` | Dependency licence policy and register |
| `docs/TEST_LIBRARY.md` | Test library and competitor test protocol |

## Development

You need Git, Node and a recent pnpm (tested from 10.34). pnpm switches to the pinned pnpm and Node versions itself.

```
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm dev
```

Checks, as run in CI:

```
pnpm lint
pnpm typecheck
pnpm test
pnpm i18n:check
pnpm build
pnpm budget:check
pnpm test:e2e
pnpm licences:check
```

Site settings (name, locales, origins, feature flags) are in `packages/config` and can be overridden with environment variables such as `SITE_NAME`.

Contributors: a Git hook accepts only GitHub no-reply commit emails. Set yours with `git config user.email "<id>+<login>@users.noreply.github.com"`.

## Licence

AGPL-3.0-or-later. See `LICENSE`.
