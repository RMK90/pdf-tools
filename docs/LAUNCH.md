# Going live

The steps for the owner to put the site on its own domain, in order. Everything up to step 7 can be
undone. Step 8 makes the site public.

**Done:** steps 1, 2 and 4, and a rehearsal of step 5 on 2026-12-24 (S16). **Left:** the settings of step 3, the confirmation of the lawyer for
the wording of the governing law, and steps 5 to 10. The launch checklist in `PROJECT_STATE.md` lists
what else must be true first.

Menu names at Cloudflare are those of 2026-12-23 and may move. The tests of step 9 say whether the
result is right, whatever the menus are called.

## 1. Decisions (done)

- **The public name:** UnseenKit (D-090).
- **Who runs the site:** `unseenkit.com`, only while everything is free. With the first paid service, a
  company becomes the operator, in the same change (D-093).
- **The contact address:** `contact@unseenkit.com`. Cloudflare Email Routing forwards it (D-095).
- **The governing law:** the laws of the United Arab Emirates (D-095). **Left:** the lawyer confirms the
  wording, in English and Arabic.
- **The legal pages:** approved by the owner (D-094).

## 2. The domain (done, except the redirect)

`unseenkit.com` is registered at Cloudflare, with renewal by itself and the lock against transfers.
The pages will be at `www.unseenkit.com` and the tools at `tool.unseenkit.com` (D-091). They differ
because that wall keeps ads away from documents. Create no DNS records for them: the deployment does
that, and an existing record with the same name stops it.

**Left, after step 8:** visitors who type the bare domain reach nothing until it has a redirect rule at
Cloudflare: Rules, Redirect Rules, template "Redirect from root to WWW".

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

Checked on 2026-12-24, with step 7 below: Web Analytics and Network Error Logging were on and must be turned
off. Always Use HTTPS could not be judged. Obfuscation and Rocket Loader changed nothing. Look at all five
switches all the same: Cloudflare's documentation says that obfuscation can leave pages of a Worker alone.

If the menu has no Network Error Logging, use Cloudflare's API: `PATCH /zones/<zone id>/settings/nel`
with `{"value":{"enabled":false}}`. Some users report that the headers stay for a while, or stay
altogether. The privacy page mentions these reports, so it is true either way. The checks of steps 7 and
9 fail while the headers are sent. If they stay, ask Cloudflare support for a permanent opt-out.

Leave everything else at its default. Never add an app, a "Zaraz" tool or a snippet to the domain.

## 4. Settings of the site (done)

They are in `scripts/deploy/production.env`. Its comments explain each line. Everything in it is public.
Staging shows the same name, operator, address and law. To change one:

1. Check both legal pages with the new value.
2. If the text of a legal page changes, change its date in `legal` in `packages/config/src/index.ts`.
3. After a change of the name, run `pnpm pictures:build`. A test asks for it.
4. Commit through a pull request, as any change. Production is only ever built from `main`.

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

## 7. Check the settings of the domain

```
pnpm check:zone
```

It puts a small page at `probe.unseenkit.com`, compares what is served with what was uploaded, prints
one line for each setting of step 3, and removes the page and its address again. It takes a minute, or
up to ten while Cloudflare makes the certificate. It changes no setting. Go on only when every line
says "right". "UNCLEAR" means that Cloudflare answered with an error of its own: run it again.

## 8. Publish

```
pnpm deploy:production --confirm=www.unseenkit.com
```

Without the exact name it refuses and tells you what to type.
Cloudflare creates the DNS records and the certificates by itself. That can take a few minutes, during which
a browser may show a certificate error.

After the first visit over https, a browser refuses plain http for a year (`Strict-Transport-Security`).
So do not move the site to a host without https later.

## 9. Verify

On GitHub: Actions, "Live checks", "Run workflow", site **production**. It compares every file with the
source, checks the headers, the redirect to https, the settings of step 3 and the tools in three
browsers. Or on this computer: `pnpm build:production`, then `pnpm test:live:production`.

Then look yourself, on a computer and a phone: both languages, one tool, the privacy page, the terms,
and an address that does not exist.

If something is wrong, `pnpm exec wrangler rollback --name pdf-tools-shell` brings back the version
before (`pdf-tools-tool` for the tools). On the first deployment there is none: remove the domain
from the Worker at Cloudflare instead.

## 10. Search engines

1. Google Search Console: add a property of the kind "URL prefix" for the address of the pages. Choose
   "HTML tag" and copy only the value of `content` to `GOOGLE_SITE_VERIFICATION`.
2. Bing Webmaster Tools: add the site, choose "HTML Meta Tag", and copy the value of `content` to
   `BING_SITE_VERIFICATION`. Bing can also take the site over from Google.
3. Commit, merge and publish again (step 8), then press "Verify" at both.
4. Submit the sitemap at both: `https://www.unseenkit.com/sitemap.xml`.

Keep the values afterwards: both check again from time to time. The tool origin is not registered.

## Later: when ads start

The change that turns on ads must also change the privacy page, in both languages: it names the
provider, says what it receives, and keeps "ads cannot read your file". The build fails if only one of
them changes. It also needs a decision on consent (P-001) and the conditions of D-026.
