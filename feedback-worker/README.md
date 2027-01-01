# Deploy RoR feedback

RoR builds as a static Svelte/Vite site. The feedback endpoint runs separately on Cloudflare Workers Free. A single Durable Object uses its built-in storage to coordinate rate limits. It needs no separate database setup or player accounts.

1. In Discord, create a private text channel and restrict viewing to feedback reviewers. Open the channel’s **Edit Channel → Integrations → Webhooks**, create a webhook for the channel, and copy its URL. Treat the URL as a credential. [Discord webhook guide](https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks)
2. In [wrangler.toml](wrangler.toml), set `FEEDBACK_ORIGINS` to the exact origin of the RoR site, such as `https://example.com`, without a path or trailing slash. Separate multiple origins with commas. The checked-in configuration allows only `https://brokymeister.github.io`. Localhost is excluded. For a first deployment, change `FEEDBACK_ENABLED` from `"true"` to `"false"` until both secrets are configured.
3. From the repository root, deploy on a Cloudflare account using Workers Free. Wrangler runs via `npx` and is separate from the app’s dependencies.

   ```sh
   npx wrangler login
   npx wrangler deploy --config feedback-worker/wrangler.toml
   npx wrangler secret put DISCORD_WEBHOOK_URL --config feedback-worker/wrangler.toml
   npx wrangler secret put FEEDBACK_RATE_SECRET --config feedback-worker/wrangler.toml
   ```

   Paste the Discord webhook URL at the first secret prompt. Use a password manager to generate a separate random secret of at least 32 characters for the second prompt. [Cloudflare Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

4. Set `FEEDBACK_ENABLED = "true"` and redeploy the Worker. To stop delivery, set it back to `"false"` and redeploy.
5. Set `VITE_FEEDBACK_ENDPOINT=https://ror-feedback.<account-subdomain>.workers.dev/api/feedback` in the frontend build environment and run `npm run build`. Publish `dist/` to your usual static host. If the Worker is routed to `/api/feedback` on the RoR domain, the frontend uses that path by default.
6. Send a test from the deployed site and verify the private channel receives one embed, including the selected game, package version, and server timestamp. Redeploy the Worker when the catalogue or package version changes so its validation and version match the frontend release.

Changes to Worker origins, limits, or code require a separate Worker deployment. The GitHub Pages workflow only publishes the frontend.

## Troubleshooting delivery

If feedback fails for a recently added game, check whether the deployed Worker includes its ID. On HTTP 400 with a game selected, the form retries once with the same submission ID, an empty game field and the game name in brackets above the message. This only happens when the combined text fits the 2,000-character limit. A game name in the message instead of the Discord Game field can indicate an outdated Worker. Redeploy with `npx wrangler deploy --config feedback-worker/wrangler.toml` from the project root.

Run `npx wrangler tail --config feedback-worker/wrangler.toml` from the repository root while submitting a test. A successful Worker invocation can still return HTTP 502. Look for the Discord response status and sanitized reason. Check the webhook secret for `unknown_webhook` or `invalid_webhook_token`, channel access for `missing_permissions`, and the reported embed fields for `invalid_form_body`. For `thread_required`, configure the webhook secret with a valid `thread_id` query parameter or use a private text channel. Keep webhook URLs, secrets, IP addresses, and message contents out of diagnostic logs.

## Limits and privacy

- The browser applies a 60-second cooldown after successful delivery and respects a server retry timer. The Worker allows up to five forwarding attempts per IP address and 30 globally in any rolling ten minutes by default. Set `FEEDBACK_GLOBAL_LIMIT` to an integer from 1 to 1,000. Failed delivery attempts count toward those limits, and shared networks share the IP allowance.
- The Worker limits JSON bodies to 13 KiB and validates the optional game and required message of up to 2,000 characters. It forwards the message, selected game, and release metadata. It uses the IP to compute a keyed hash for rate limiting. The hash, submission ID, delivery status, and expiry are kept in Durable Object storage and scheduled for deletion after ten minutes. The Discord embed excludes the IP and hash. Feedback stays in Discord according to the channel’s retention practices.
- The endpoint suppresses repeated IDs while a submission is pending and after confirmed delivery within the rate window. A restart during forwarding can leave an ID pending until it expires. If Discord accepts a message but its acknowledgement is lost, retrying can send a duplicate. Non-browser clients can supply an allowed origin header, so the endpoint also enforces its own quotas.
- Keep the account on Workers Free. Traffic counts against Cloudflare’s account quotas, and Discord can independently throttle webhook traffic. If either service is unavailable or a quota is exhausted, the form preserves the draft for retry and RoR continues to run. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Durable Objects pricing and free limits](https://developers.cloudflare.com/durable-objects/platform/pricing/) · [Discord webhook API](https://discord.com/developers/docs/resources/webhook)
