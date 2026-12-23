# Going live

The steps for the owner to put the site on its own domain, in order. Nothing here is done yet.
Everything up to step 6 can be undone. Step 7 makes the site public.

Menu names at Cloudflare are those of 2026-12-23 and may move. The tests of step 8 say whether the
result is right, whatever the menus are called.

## 1. Before you start

Go through "Launch checklist" in `PROJECT_STATE.md`. The two legal pages are drafts: approve them,
and have someone with legal training review them, first.

Decide:

- **The public name** (P-003), and that no one else holds a trademark on it.
- **Who runs the site**: the name of a person or company, as the privacy page and the terms show it.
- **A contact address** for the site, at the new domain or another one. Do not use a private address:
  it will be public and will receive spam.
- **The governing law** of the terms, in English and Arabic. Ask the legal reviewer.

## 2. Register the domain

Buy the domain at any registrar, or at Cloudflare. Turn on renewal by itself and the lock against
transfers. If it is bought elsewhere, add it at Cloudflare ("Add a domain", Free plan) and set the
two name servers that Cloudflare shows at the registrar. Wait until Cloudflare says "Active".

The site needs two host names, one for the pages and one for the tools. They must differ, because
that wall keeps ads away from documents. For example `www.<domain>` and `tool.<domain>`. Create no DNS
records for them: the deployment does that, and an existing record with the same name stops it.

If visitors should also reach the bare domain, add a redirect rule for it at Cloudflare (Rules,
Redirect Rules, template "Redirect from root to WWW") after step 7.

## 3. Settings of the domain at Cloudflare

These make the privacy page true. Cloudflare adds some things to websites by itself, and each of these must be
off (or on, where it says so).

| Where | Setting | Must be | Why |
| --- | --- | --- | --- |
| SSL/TLS, Edge Certificates | Always Use HTTPS | **On** | Plain http must lead to https. The files of the site cannot do this themselves |
| Security, Settings | Email Address Obfuscation | Off | It is on by default, rewrites our contact address and adds a script |
| Analytics & Logs, Web Analytics | Automatic setup for this domain | Disabled | It can be on by default and adds a script that counts visitors |
| Speed, Optimization | Rocket Loader | Off | It changes and adds scripts |
| Network | Network Error Logging | Off | Browsers would report failed connections to Cloudflare |

If the menu has no Network Error Logging, use Cloudflare's API: `PATCH /zones/<zone id>/settings/nel`
with `{"value":{"enabled":false}}`. Some users report that the headers stay for a while, or stay
altogether. The privacy page mentions these reports, so it is true either way. The check of step 8
fails while the headers are sent. If they stay, ask Cloudflare support for a permanent opt-out.

Leave everything else at its default. Never add an app, a "Zaraz" tool or a snippet to the domain.

## 4. Fill in the settings of the site

Edit `scripts/deploy/production.env`. Its comments explain each line. Everything in it is public. Then:

1. Check both legal pages with the real values: they show the operator, the address and the law.
2. If their text changed after the review, change `legal` in `packages/config/src/index.ts` to the
   date of the change.
3. Commit through a pull request, as any change. Production is only ever built from `main`.

A production build fails while a value is missing, so a placeholder can never go live.

## 5. Rehearse

On this computer, on an up-to-date `main` with no uncommitted changes:

```
pnpm deploy:production --dry-run
```

It runs every check and every browser test, builds the real site and checks it, and uploads nothing.

## 6. Log in

```
pnpm exec wrangler login
```

## 7. Publish

```
pnpm deploy:production --confirm=<host name of the pages>
```

For example `--confirm=www.<domain>`. Without the exact name it refuses and tells you what to type.
Cloudflare creates the DNS records and the certificates by itself. That can take a few minutes, during which
a browser may show a certificate error.

After the first visit over https, a browser refuses plain http for a year (`Strict-Transport-Security`).
So do not move the site to a host without https later.

## 8. Verify

On GitHub: Actions, "Live checks", "Run workflow", site **production**. It compares every file with the
source, checks the headers, the redirect to https, the settings of step 3 and the tools in three
browsers. Or on this computer: `pnpm build:production`, then `pnpm test:live:production`.

Then look yourself, on a computer and a phone: both languages, one tool, the privacy page, the terms,
and an address that does not exist.

If something is wrong, `pnpm exec wrangler rollback --name pdf-tools-shell` brings back the version
before (`pdf-tools-tool` for the tools). On the first deployment there is none: remove the domain
from the Worker at Cloudflare instead.

## 9. Search engines

1. Google Search Console: add a property of the kind "URL prefix" for the address of the pages. Choose
   "HTML tag" and copy only the value of `content` to `GOOGLE_SITE_VERIFICATION`.
2. Bing Webmaster Tools: add the site, choose "HTML Meta Tag", and copy the value of `content` to
   `BING_SITE_VERIFICATION`. Bing can also take the site over from Google.
3. Commit, merge and publish again (step 7), then press "Verify" at both.
4. Submit the sitemap at both: `https://<host name of the pages>/sitemap.xml`.

Keep the values afterwards: both check again from time to time. The tool origin is not registered.

## Later: when ads start

The change that turns on ads must also change the privacy page, in both languages: it names the
provider, says what it receives, and keeps "ads cannot read your file". The build fails if only one of
them changes. It also needs a decision on consent (P-001) and the conditions of D-026.
