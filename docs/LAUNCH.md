# Going live

The steps for the owner to put the site on its own domain, in order. Everything up to step 7 can be
undone. Step 8 makes the site public.

**Live since 2026-12-24, 15:34 UTC** (S18, commit fdc8cf7). **Left:** the
lawyer's confirmation of the wording of the governing law, which did not hold the launch (D-099).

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
The pages are at `www.unseenkit.com` and the tools at `tool.unseenkit.com` (D-091). They differ
because that wall keeps ads away from documents. Create no DNS records for them: the deployment does
that, and an existing record with the same name stops it.

Visitors who type the bare domain are sent to "www" by a redirect rule at Cloudflare: Rules, Redirect Rules, template "Redirect from root to WWW".

## 3. Settings of the domain at Cloudflare

These make the privacy page true. Cloudflare adds some things to websites by itself, and each of these must be
off (or on, where it says so).

| Where | Setting | Must be | Why |
| --- | --- | --- | --- |
| SSL/TLS, Edge Certificates | Always Use HTTPS | **On** | Plain http must lead to https. The files of the site cannot do this themselves |
| Security, Settings | Email Address Obfuscation | Off | It is on by default, rewrites our contact address and adds a script |
| Analytics & Logs, Web Analytics | Automatic setup for this domain | Disabled | It can be on by default and adds a script that counts visitors |
| Speed, Optimization | Rocket Loader | Off | It changes and adds scripts |

Checked on 2026-12-24, with step 7 below: Web Analytics was on and must be turned off. Always Use HTTPS could
not be judged. Obfuscation and Rocket Loader changed nothing. Look at all four switches all the same:
Cloudflare's documentation says that obfuscation can leave pages of a Worker alone.

Network Error Logging stays on (D-101): some browsers report failed connections to Cloudflare. The privacy page
says so, and that sentence stays for as long as the setting does.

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

Without the exact name it refuses and tells you what to type. It also refuses a commit for which CI is
not green on its pull request, or that holds other files than were tested (D-124, D-145). And it refuses while a test of a public
tool has failed and then passed and nobody has named its cause (`docs/TESTING.md`, "Every unsteady test gets its cause"). With
`--browser-tests-from-ci` it takes the browser tests from there. It asks GitHub with `gh`, so log in once with `gh auth login`.
Cloudflare creates the DNS records and the certificates by itself. That can take a few minutes, during which
a browser may show a certificate error.

After the first visit over https, a browser refuses plain http for a year (`Strict-Transport-Security`).
So do not move the site to a host without https later.

## 9. Verify

**Two uploads.** For up to two and a half minutes after an upload some servers of Cloudflare still have the version before. So a deployment first builds the live version again from its commit, compares it with what the live site says about its files, and uploads it with the new scripts beside it. When those answer everywhere, and after two and a half minutes at least, it uploads the new version (`scripts/deploy/new-files.ts`). If it stops between the two, the public pages are still the old ones, and it can be started again.

**Files of the version before.** A page from before a publication asks for scripts by names that the new version no longer has. So each deployment first takes them from the live site and publishes them again beside its own, after comparing each with the digest in `kept-files.json` there (`scripts/deploy/kept-files.ts`). They are kept for seven days from the publication that replaced them. The first publication after that leaves them out, and nothing else removes them.

The deployment ends with the short checks on GitHub, about five minutes: every page, the headers, the redirects, the sitemap,
and three tools. It prints the address of the run. If they are red, it says so and names the command that brings
the version before back. `pnpm check:deployed production` runs them again.

It also begins only when the same checks were green for the same version on staging, so run `pnpm deploy:staging` first.

The weekly run checks everything. To do that now, on GitHub: Actions, "Live checks", "Run workflow", site **production**. It compares every file with the
source, checks the headers, the redirect to https, the settings of step 3 and the tools in three
browsers. Or on this computer: `pnpm build:production`, then `pnpm test:live:production`.

Then look yourself, on a computer and a phone: both languages, one tool, the privacy page, the terms,
and an address that does not exist.

If something is wrong, `pnpm exec wrangler rollback --name pdf-tools-shell` brings back the version
before (`pdf-tools-tool` for the tools). On the first deployment there is none: remove the domain
from the Worker at Cloudflare instead.

## 10. Search engines

**Verified:** the owner verified the site with Google and Bing through a DNS record at Cloudflare, not through
the meta tags. So `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` stay empty in
`scripts/deploy/production.env`. Keep the DNS record: both check again from time to time.

The sitemap to submit at both is `https://www.unseenkit.com/sitemap.xml`. The tool origin is not
registered.

## When ads start

Everything is built and off (D-103 to D-106). Staging shows ads in test mode.

At Google, once the site is approved (https://adsense.google.com):

1. **Ads, By site, unseenkit.com, edit: turn "Auto ads" off.** They would put ads anywhere, also over the
   page. Our places are fixed.
2. **Ads, By ad unit, Display ads:** make one unit for each place, choose "Fixed" as its size, and copy the
   number after `data-ad-slot`. The size of the box on the page counts, whatever is chosen there. The
   places in use: `home-top`, `home-side`, `home-side-lower`, `home-feed`, `home-end`, `tool-below`,
   `tool-content`, `tool-side`, `tool-end`.
3. **Privacy & messaging, European regulations, Create:** choose the site, the three choices "Consent",
   "Do not consent" and "Manage options", and give `https://www.unseenkit.com/en/privacy/` as the
   address of the privacy policy. Publish it. Arabic is not among the languages of this message, so
   leave English as the default. Without this message, no personalised ads may be shown in the EEA, the UK and
   Switzerland.

Then, in one change, in `scripts/deploy/production.env`:

```
FEATURE_ADS=true
AD_UNITS=home-top=1234567890, home-side=…
ADS_SINCE=2027-01-31
```

`ADS_SINCE` is the day ads start, which the privacy page shows. A place without a number has no ad. The
build fails if the flag is on and one of the other two is missing. The policy of the pages, the privacy
page and the footer follow from the flag. Merge it, deploy staging and look at it, then publish as in
step 8 and run the live checks as in step 9. To turn ads off again, set `FEATURE_ADS=false` and publish.

`ads.txt` is made from the publisher in the site config, whether ads are on or not.
