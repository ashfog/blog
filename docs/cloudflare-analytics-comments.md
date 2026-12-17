# Cloudflare Analytics and article comments

## Visitor statistics

Enable Web Analytics in **Workers & Pages → ashfog-blog → Metrics**. Cloudflare injects the beacon on the next Pages deployment. Do not add a second tracking script to the Astro layout. Check the rendered production HTML for one beacon and confirm visits arrive in the dashboard. Disable from the same panel if needed.

## Article comments

Pages remains static. Twikoo stores the discussion in a separate Cloudflare Worker and D1 database. The Astro site uses the original article slug as the discussion key, so translations share a thread and the controls use the current article language. The widget and its requests load only when a reader opens it. The frontend is pinned and served from ASHFOG, not a third-party CDN.

- Follow the [official Twikoo Cloudflare deployment guide](https://twikoo.js.org/backend.html#cloudflare-workers-%E9%83%A8%E7%BD%B2); use the upstream tag `2.0.20` (commit `6496088eae3c895da996a863055cc897774b3071`), Node 26, and its lockfile.
- Use the site-specific Worker config in [cloudflare/twikoo](../cloudflare/twikoo/). Deploy only to the separate comments Worker with D1 binding `DB`; never replace the Pages project or store API tokens in Git.
- **Initialize the owner’s admin password privately.** The Worker wrapper returns 503 instead of exposing upstream first-time setup when the database is uninitialized. In the Worker’s Cloudflare settings, save a new password (at least 24 characters) as the encrypted secret `TWIKOO_OWNER_PASSWORD`. A request to the Worker initializes the new D1 configuration once. After verifying it is ready, remove the bootstrap secret; Twikoo keeps its password hash in D1. Never reuse an existing password, put it in chat, or commit it. Do not use an unrelated database with this Worker.
- The initial Twikoo moderation settings are `AKISMET_KEY` empty (comments appear immediately), `DISPLAYED_FIELDS=nick,mail`, `REQUIRED_FIELDS=nick`, `SHOW_REGION=false`, `SHOW_IMAGE=false`, and an empty `IMAGE_CDN`. Leave email notifications and any external services off unless explicitly configured. Clearly tell readers that submitted content becomes public when comments are enabled, that email is optional, and do not display their email addresses.
- Attach a first-party Worker hostname, such as `comments.ashfog.com`, then set the **Pages production build** variable `PUBLIC_TWIKOO_ORIGIN` to its HTTPS origin with no trailing slash. Rebuild Pages. Leave this variable unset until backend verification passes; an unset variable disables the widget.
- Before enabling, submit a controlled test from a visitor session, verify it appears without approval in a separate signed-out session, check it appears in both language editions and not in another story, then remove it. Verify that optional email is not public and image uploads are off. Check the article layout in both themes on desktop and mobile.
- To remove the widget without losing comments, unset `PUBLIC_TWIKOO_ORIGIN` and redeploy Pages. Do not delete D1. Back up D1 separately from Git.

For preview, build with a dedicated test backend origin. Preview environments should never point at live comments unless deliberate.

## Anti-abuse limits

Cloudflare’s [D1 Free limits](https://developers.cloudflare.com/d1/platform/pricing/) are account-wide and reset at 00:00 UTC for reads and writes. D1 storage is a total, not a monthly allowance. The separate comments Worker uses Cloudflare’s per-location limits per IP (30 requests and 3 submissions per minute) before opening D1. A SQLite Durable Object keeps a global daily budget across locations.

The comments service pauses all admission at 4,000,000 observed D1 rows read or 80,000 written, at 10,000 admitted requests, when it detects D1 quota exhaustion, or when tracked database size reaches 1 GB. New submissions also stop at 300/day without blocking reads. In-flight requests reserve some room. When D1 omits metadata (such as some point lookups), the service accounts for a small conservative estimate. This is a service-specific guardrail, not a billing cap for other databases or Workers in the account. It fails closed if its capacity check is unavailable. The rest of the website stays static and unaffected.

To restore moderation later, set Twikoo’s `AKISMET_KEY` to `MANUAL_REVIEW` in the admin panel; the one-time direct-comments migration will not undo that change.
