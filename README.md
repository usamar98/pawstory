# MyPawStory

MyPawStory turns dog and cat photos into personalized digital comics and AI-generated videos up to two minutes long. Customers can choose from eight featured stories, download a free photo poster and preview a watermarked comic cover before buying a book. The storefront, creation studio, checkout handoff, gift page, order reader, download interface, policies, and transactional emails support English, German, French, Brazilian Portuguese, Mexican Spanish and Spanish for Spain.

The Spanish editions have separate language settings and URLs. `/es` keeps the original Mexican Spanish edition and `/es-es` serves Spain. They share the Spanish Milo sample and comic artwork. Both charge in USD. Existing database language columns keep `es`, and `regionalLocale` in project and fulfillment data preserves the Spain edition for new orders. No schema update is needed.

The [MyPawStory migration guide](docs/domain-migration.md) covers the www domain, provider compatibility, Search Console submission and rollback. The checkout and preview switches default to off. A credential-free build includes the storefront, example video, bundle details and comic creation steps. AI generation and checkout require hosted credentials.

## What is included

- A responsive storefront with original fictional examples, a before-and-after slider, six story themes with localized hardcover previews, three illustration styles, and localized purchase-intent pages.
- An AI pet video generator using fal, with 11 movement presets, custom movement text, automatic or fixed aspect ratios, six original soundtracks, local music import, and downloadable 1080p MP4s.
- For up to five pets, choose up to 10 comic photos total, with at least one per pet. On-device scoring considers focus, lighting, resolution and variety, removes near-duplicates per pet and keeps 3–5 views when available. You can set the main photo for each pet. Only the selected JPEGs are sent for preview. The server validates each and groups extra views of the same pet into private reference files. Each pet always has a separate reference.
- A reference-based OpenAI and fal pipeline that creates a cover first, then generates paid stories, illustrations, selectable-text PDFs, web pages, and social images. Stripe Checkout and Supabase-backed job leases connect the stages.
- Guest checkout, localized emails, expiring recovery links, private downloads, and an opt-in public cover link that can be revoked.
- First-party conversion events, consent preferences, referral attribution, optional Meta measurement and a protected founder dashboard for orders, estimated spend, job retries, budgets, theme toggles, and advertising costs. See the [comic launch checklist](docs/comic-launch.md) for setup and QA.
- Localized canonicals, hreflang and x-default, a [multilingual sitemap](https://www.mypawstory.app/sitemap.xml) with images and video, robots rules, a plain-text guide and linked page, publisher, product and video structured data.

## Guided creation and gift delivery

The localized creation and movie pages ask one question at a time. The eight featured stories work alongside the original adventures and custom prompts. Each has its own story direction and uses an existing database theme. The browser makes a 1200 × 1600 JPEG poster from the selected photos, title and pet names without an upload or an AI call. A bundle adapts the comic into a movie. The private gift message stays separate from the story prompt.

From a completed order, choose **Send this as a gift** to create, copy or revoke a link. The recipient can open the message, read and download the book, and prepare the movie if it was ready when the link was created. To add a later movie, revoke the old link and create a new one. Book links last 30 days. Movie source files are available for 24 hours from the start of generation. Save the movie before the time displayed on the page. Music uploaded by the buyer stays in the original browser.

The link uses a separate access token in the URL fragment. The server checks the grant and the order on each request. The existing private event table stores the grant under `gift_access`. No new migration or environment variable is required. Signed-in admins can start free tests at `/{locale}/create?test=bundle` or `/{locale}/create?test=bundle&offer=video`. Test gifts require the admin session.

## Verify without a server

Use Node.js 22 and install the locked dependencies. The test suite runs request handlers directly, uses in-memory PostgreSQL, and substitutes provider responses in test code.

```sh
npm ci --include=dev
npm run lint
npm run typecheck
npm test
npm run build
```

Use `npm run test:browser` after the build with an installed Playwright Chromium browser. Set `PAWSTORY_BROWSER_PATH` to use an existing Chromium executable. The check intercepts browser requests and reads the production build from disk. It writes screenshots to `test-results/`. Run `npm run test:brand` to check public pages, internal links, search metadata and crawler files in that local build.

For production, run `npm run test:brand:live` to verify the deployed pages, Pixel ID and consent redirects. Run `npm run test:pixel:live` to exercise consent and navigation in Chromium across all six locales. These checks intercept Meta requests. See [measurement and verification](docs/comic-launch.md#measurement) for the admin status and delivery checks.

## Book downloads

Each comic in a completed order offers **Download book PDF** first. This PDF opens with an illustrated cover and shows facing pages in landscape, with a separate spread for a gift dedication. The original text remains selectable. **Download EPUB** saves a fixed-layout ebook with the cover, optional dedication, illustrated pages and localized table of contents. Use **Print PDF · Single pages** for the original print file. The online reader supports arrow keys, buttons and swipes.

The private order handler verifies ownership and completion before building either download from the saved PDF or finished illustrations. This works for earlier orders without a migration, extra credentials or new AI generation. Anyone with the downloaded file can read it offline. The books exclude original uploads, private links and order details.

The handler streams the finished files in chunks to support books larger than [Vercel’s buffered response limit](https://vercel.com/docs/functions/limitations). The browser checks the file type and byte count before saving it. The static cover, paper and shadow artwork lives in `lib/generation/book-frames`. To regenerate these graphics after a design change, run `node scripts/build-book-frames.mjs` with Chrome available. Production uses the checked-in graphics.

## Pet video maker

The optional [browser AAC encoder and FFmpeg notices](public/licenses/video-audio.txt) include source and rebuild links. The editor loads the encoder only if the browser cannot encode AAC natively.

All six storefronts offer a single $49 movie for one pet. Three linked ten-second shots produce a 1080p MP4 with optional narration, captions and music. The price and resolution appear in the wizard. Previously purchased movie lengths, casts and comic packages remain attached to their original private order records.

- Customers select up to two photos of the same pet. They can replace the recommended reference before checkout. Only the selected image is uploaded. Customers choose dog or cat, add a photo, then select an occasion or write their own scene. Step 4 offers four 30-second live-action previews for each pet and occasion. The player loads a shared video with music and one localized narration track on demand. Captions follow the video clock. The 48 previous illustrated story IDs still resolve for older drafts and orders. The 20-second example in the creator and homepage combines two supplied Milo clips with the existing Gentle score and six localized caption tracks. The selected live-action film guides the movement of the lead pet. The previous six featured stories still resolve for existing projects, and the 36 additional stories remain available as extras. See [preview footage credits](public/licenses/story-footage.md). Breed suggestions use the start of the typed name. Optional size, build, tail and curl details guide the generated film and photo pack without overriding the selected photo. A free downloadable poster is composed locally using the selected photo and title.
- The guided movie creator saves the current step, answers, prepared photos, extras and review settings in IndexedDB in the same browser profile. Each language and each authenticated admin has a separate draft. A draft expires after seven inactive days and is removed on the next visit. Start over clears it immediately after confirmation. Checkout and admin generation require fresh confirmation on return. Successful checkout handoff uses the separate order recovery flow. If draft storage is unavailable the form warns the visitor and stays usable.
- Optional extras start unchecked. The $10 pack contains six AI-generated behind-the-scenes JPGs. An 18-page digital comic adds $29 to the $49 movie. Customers can read a six-page Super Milo sample before selecting it. The purchased comic uses the same pet and main story and includes PDF and EPUB downloads. Customers can add up to three distinct films for $24.50 each. Stripe receives separate line items with no pet details. The maximum subtotal is $161.50 before applicable taxes. The private order grants access to every download. A gift can include the main film, dedication and the selected comic. Download files within 24 hours of the start of generation.
- The server verifies the selected story, stores the purchased extras on the order, seals the production settings and reserves the full AI estimate for every film and image. The current database schema supports this without additional migrations. Each extra film has an independent script and shares the selected pet, voice, subtitle and music settings.
- The existing minute cron submits confirmed videos after payment reconciliation even when the customer has closed the tab. It rechecks the paid order, ownership, photo availability, plan and budget before submission. Deferred videos remain available in the order editor.
- Set `NEXT_PUBLIC_APP_URL`, `FAL_KEY`, `SESSION_SECRET`, the hosted Supabase URL and the service role as described below. A blank `ENABLE_VIDEOS` follows `ENABLE_PREVIEWS`. Use `true` or `false` for independent control. Video requests reuse the existing Supabase rate limiter and settings. Each customer scene requires a verified paid order and the buyer’s session or private order access. Free previews, comic-only tests, deleted projects and refunded orders cannot start videos.
- Signed-in founders can choose **Video only** on the dashboard or visit `/en/pet-video-maker#admin` in the same browser. Use the guided option to test the current movie and extras without paying. Standalone tests of previously supported lengths remain available. Opening the editor costs nothing. Each plan has a separate local draft. Admin tests have no per-browser, IP or daily count limit and use no customer video slots. An explicit private order link still opens that purchase with the usual customer limits.
- The editor shows how many scenes the video needs and how many fit today. Admins also see an estimated USD cost. The server checks [fal billing](https://fal.ai/docs/platform-apis/v1/account/billing) before an admin video, preview or book test. If `FAL_KEY` lacks billing access, you can set a server-only `FAL_BILLING_KEY` with `billing:usage:read` for the same fal account. When the balance is unavailable, the video editor says so and the app still enforces its own budget. The balance is a snapshot. Other work can spend credits while a movie is rendering.
- All 48 live-action Step 4 stories use the same three consecutive 10-second takes as their previews. Each [Kling O3 Pro edit](https://fal.ai/models/fal-ai/kling-video/o3/pro/video-to-video/edit/api) receives a silent source take, the same selected pet photo, and the fixed action from `lib/generation/blocking.ts`. The two pilots use personalized lines, and the other films use their translated preview dialogue. The client preserves the full shot inside the selected 1080p export. Exact movement, resemblance and native detail may vary.
- Run `node --experimental-strip-types scripts/build-motion.mjs` with FFmpeg to prepare the reference media when replacing a preview. Publish new motion assets under a new versioned path so existing work can finish. Never place customer photos or results in the public reference directories.
- A private worker checks MP4 format, size and duration, then samples one frame per second. OpenAI receives the pet photo and the paired preview and candidate sheets for identity, action, visibility, continuity and realism checks with response storage off. A rejected take can be generated once more within budget. The service checks the complete sequence again. A reviewer outage permits one inspection retry. Delivery, gifts and direct media access remain blocked until approval.
- Monitor `analytics_events` for `video_review_failed` and follow up on the associated order through support. Only an internal reason and identifiers are kept on a held claim. Do not replay uncertain submissions. For a direct submission the review photo is held in private storage through inspection and removed on completion or failure. The cron also cleans up abandoned references after 24 hours. Scheduled orders reuse the existing private photo.
- The video edit rate of $0.168 per second means $5.04 for the initial three takes and $1.68 for each regenerated take, plus review, narration and any extras. The app rounds estimated reservations up to existing budget units. Admins do not pay through checkout and provider use counts against the shared AI budget.
- Custom stories, separate extra films and earlier story formats use six 10-second shots per minute at 1080p and 25 fps via [fal LTX-2.3 Fast](https://fal.ai/models/fal-ai/ltx-2.3/image-to-video/fast/api). The realistic profile uses one location, lighting direction, camera axis and physical objective per screenplay. The configured image model uses the same photo and continuity brief for each keyframe. Each intermediate shot uses the next keyframe as its end image. The last shot of each film completes the action without borrowing a frame from another film. Only continuous films omit fades at internal joins. Comic adaptations retain their original artwork. AI identity and motion can vary. The input format can be automatic, portrait or landscape. Classic movement videos still use three 20-second shots per minute.
- Bundle movies wait for the purchased comic to finish. The server divides every page into six or twelve consecutive chapters, adapts the original narration and dialogue, preserves the title, and animates clean illustrations from that same order. The original first and last pages anchor the movie. Deferred creation uses the same order checks and book source. AI details and appearance may vary.
- The existing OpenAI story model creates a localized screenplay. [ElevenLabs Multilingual v2 on fal](https://fal.ai/models/fal-ai/elevenlabs/tts/multilingual-v2/api) reads the same lines as the subtitles, using the existing server-side `FAL_KEY`. Customers can choose either AI voice or turn narration off, and independently toggle burned-in subtitles. The generated speech uses the book language for bundles or the selected storefront language for a standalone movie.
- The server queues the shots together. fal determines actual concurrency and queue time. Signed-in founders can run repeated tests subject to provider credits, the pause switch, disabled tiers and the overall AI budget. Tests skip customer quotas and email. Customer starts still use `VIDEO_SESSION_LIMIT` and `VIDEO_IP_LIMIT` with defaults of two and three per UTC day.
- The editor checks progress and the existing authenticated minute cron also checks pending shots in the background. Run `/api/cron` every minute with the configured bearer secret. The cron sends the buyer an idempotent notification through Resend when all scenes are ready. No additional credentials or SQL migration are needed.
- The service-only `analytics_events` fulfillment ledger holds one claim per order, temporary queue references, private fal CDN paths, scene directions, subtitle lines and progress. A separate setup entry binds the choice to the order before Stripe opens. The instructions, including custom motion and hashed session and network identifiers, are encrypted using a key derived from `SESSION_SECRET`. The cron removes the setup after submission or on expiry after seven days. Photos and custom audio are excluded from the ledger. Order ownership or the current founder session is checked before serving status and each private video or voice stream. Confirmed failures on the legacy path release the order claim. A gallery review hold preserves the claim. Unconfirmed submissions are never automatically resubmitted.
- Download within 24 hours of starting. The browser saves scenes, narration, soundtrack and draft in IndexedDB. Story export uses WebCodecs for H.264 and mixes AAC audio locally with automatic music ducking, titles, timed captions and closing credits. Use a recent browser supporting H.264 encoding, such as desktop Chrome. Simple movement uses packet passthrough. Custom audio stays on device. Recovery from a second browser uses silent audio for an uploaded track and supports adding music again. Local drafts expire on access after seven days of inactivity. Private fal media is requested with a 24-hour lifetime. The cron clears expired references while retaining paid fulfillment status.
- The animation portion is estimated at $3.60 per minute. With default estimates, a narrated standalone minute reserves $4.20. Narrated bundle movies reserve $3.80 or $7.50 for one or two minutes in addition to the book. These are rounded budget reservations. Actual provider charges vary. Keep `filmSpec`, `movieBudget` and the configured image and language-model estimates aligned. At admission the server reserves the entire estimate under the AI spend lock. The existing `rate_limit_windows` ledger uses ten-cent units. The default `DAILY_VIDEO_CENTS=100` protects up to 10% of the overall budget for buyers. A value of zero stops new customer videos. Paid films can also draw from the unspent shared pool. Reservations expire at midnight UTC even if a download is interrupted. The lower of the admin setting and `DAILY_AI_CENTS` caps the combined estimated spend.

## Connect hosted Supabase

Before deploying the expanded offers, apply [the package migration](supabase/migrations/20261223115854_pawstory_pet_packages.sql) in the Supabase SQL Editor. It accepts both the previous storefront and the new USD packages. Review any existing Vercel overrides for `MAX_BASIC_GENERATION_CENTS` and `MAX_PREMIUM_GENERATION_CENTS`. The new defaults are 200 and 350 cents. With default model estimates, the minimum reservations are 155 and 278 cents per book respectively. Video reservations are separate. Existing explicit limits and the overall daily budget still apply.

For an existing MyPawStory database, the [adventure catalog migration](supabase/migrations/20261220133238_pawstory_more_adventures.sql) inserts only the four additional template IDs. During a Vercel production build with Supabase configured, the prebuild script checks the original catalog, adds any missing adventures and verifies the rows. It preserves owner-disabled entries. Builds outside Vercel production skip this step.

1. Create a hosted Supabase project and open its SQL Editor. Apply the SQL files in [supabase/migrations](supabase/migrations) in timestamp order. A linked Supabase CLI deployment can also apply the migrations with `supabase db push` to a new hosted project.
2. Leave the `pawstory-private` bucket private. The SQL grants application tables and RPCs only to the service role. Leave the public Data API schema exposed to the service role so the application can reach the RPCs.
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` on the hosting project. The storefront uses guest recovery. The publishable key is reserved for a future account flow.
4. Generate separate random values for `SESSION_SECRET`, `CRON_SECRET`, and `ADMIN_SETUP_CODE`. For each one, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` and save the result in the host’s environment settings. Add the founder email to the comma-separated `ADMIN_EMAILS` allowlist.

The migrations were verified against PostgreSQL in process. Verify deployed Data API access and short-lived Storage URLs against the actual hosted project. [Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api)

## Set up a founder password

On an existing database, apply only the `pawstory_founder_passwords` migration in the Supabase SQL Editor before deploying the password sign-in update.

Open `/en/admin` and enter the email from `ADMIN_EMAILS`, your setup code, and a new password of at least 15 characters. If `ADMIN_SETUP_CODE` is empty, you can enter the existing `ADMIN_TOKEN` during this setup. Each allowlisted email can create its password once. Later sign-ins use your chosen password. The app stores a salted password hash in Supabase.

## Recover a founder password

Apply the [founder recovery migration](supabase/migrations/20261221114712_pawstory_founder_password_reset.sql) after the founder password migration. In Supabase SQL Editor, run the entire file. The confirmation row should read `MyPawStory password reset ready`. Keep the `pawstory_founder` schema private. The app reuses `ADMIN_EMAILS`, `SESSION_SECRET`, the server Supabase credentials, `RESEND_API_KEY` and `EMAIL_FROM`. Disable click tracking for the sender so the private fragment in the link stays intact.

Use **Forgot password?** on `/en/admin` or open `/en/admin/reset`. Only previously registered addresses still in the founder allowlist receive mail. The newest link works once for 30 minutes. Opening it alone makes no changes. Saving a new password expires previous founder sessions and requires signing in again. Customer order links use a separate flow.

## Test a book and video together

Sign in at `/en/admin` and choose **Comic + video** or **Premium bundle**. To begin with the video, open `/en/pet-video-maker#admin=bundle` while signed in. Both paths let you review a cover, choose the plan, customize the video and confirm **Generate test book and video**. Select **Make my video later** for a book-only start. You can start the video from the private test order in the same browser.

Keep the private order link. It shows both statuses, and the video can be opened independently of the book. Download the MP4 within 24 hours of starting. Reopen a completed preview to return to its existing test. The combined flow uses the existing [admin test migration](supabase/migrations/20261212202950_pawstory_admin_test_comics.sql), the private fulfillment ledger and the minute cron.

Tests use the normal generation worker, `FAL_IMAGE_MODEL`, OpenAI and the configured AI budgets. They skip Stripe and customer emails, and appear as admin tests in the dashboard. Each preview supports one active order. Use another preview to test a different format or customer checkout.

Sign in before creating the preview. Admin previews use a private project-specific owner tied to your browser and founder identity. They do not count against a customer's session or network. Existing previews still open in their original browser. Daily AI, preview and package spending protections, the generation pause and disabled plans still apply.

## Connect OpenAI, fal, and Resend

1. Set `OPENAI_API_KEY` and `FAL_KEY`. The default text and vision model is `gpt-5.4-mini`. The documented reference adapter uses `google/nano-banana-2.1/edit` for preview and paid images. A replacement must support the adapter’s `image_urls`, `aspect_ratio`, `resolution`, JPEG output, queue receipts, and private fal CDN flow. [OpenAI model documentation](https://developers.openai.com/api/docs/models/gpt-5.4-mini) · [fal model API](https://fal.ai/models/google/nano-banana-2.1/edit/api)
2. Verify a sending domain in Resend and set `RESEND_API_KEY` and `EMAIL_FROM`. Use a monitored reply address in `SUPPORT_EMAIL`. Disable click tracking for these messages to preserve private recovery links. Confirm both acceptance and delivery emails in a hosted test. [Resend send email API](https://resend.com/docs/api-reference/emails/send-email)
3. Review provider terms, actual input and output privacy, and the required commercial-use permissions for your account and models. A single hosted test order should verify that an authorized worker can read a hidden fal asset and that an anonymous request to it fails. Test pet likeness with several photos and each offered style.

## Configure Stripe Checkout

Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` for the same Stripe environment. Keep `STRIPE_AUTOMATIC_TAX=false` unless Stripe Tax is configured. Checkout creates a single [inline price](https://docs.stripe.com/products-prices/manage-prices#inline-pricing) for the selected offer in US dollars. All languages use the same amounts from [the movie plans](lib/marketing/movie-plans.ts) and [the core catalogue](lib/core.ts). The server chooses the amount and disables Stripe Adaptive Pricing. The amounts below exclude any applicable tax.

| Offer | USD | Included | English entry point |
| --- | ---: | --- | --- |
| Comic only | 19.99 | 18 pages for 1 pet | `/en/create?offer=comic` |
| Pet movie | 49.00 | One 1080p film for one pet | `/en/pet-video-maker?offer=video` |
| Behind-the-scenes pack | 10.00 | Six individual JPGs | Optional at checkout |
| Extra film | 24.50 each | Up to three other adventures | Optional at checkout |
| Comic + video | 29.99 | 18 pages and 1 minute in 1080p for up to 2 pets | `/en/create?offer=bundle` |
| Premium bundle | 39.99 | 24 pages and 2 minutes in 1080p for up to 5 pets | `/en/create?offer=premium` |

Replace `en` with `de`, `fr`, `pt-br`, `es` or `es-es` for a localized entry point. The founder dashboard compares paid orders and sales by offer against the previous period, excluding admin tests and separating currencies. Earlier orders retain their original fulfillment.

The unique service-only `order_offer:<order_id>` record in `analytics_events` is required for fulfillment. Retain it for the lifetime of the order, independently of optional visitor analytics and temporary video setup records. Older purchases without a marker retain the original tier benefits.

### Payment options

The production Vercel prebuild checks for a [Stripe payment method configuration](https://docs.stripe.com/payments/payment-method-configurations) named **MyPawStory comics**. If the account default already requests all supported methods, Checkout can use that default. Otherwise the script requests an app-specific configuration once using the existing Stripe key. It never edits the account default or an existing configuration. If the key cannot manage configurations, the app can still use the existing Stripe settings.

Stripe can offer cards, Apple Pay, Google Pay, Link, Amazon Pay, Klarna and Cash App Pay for eligible USD payments. Stripe decides which methods can appear for each purchase. Check **MyPawStory comics** or the default under [Payment methods](https://dashboard.stripe.com/settings/payment_methods) if a method needs merchant review. Redeploy after Dashboard changes to refresh the informational lists on the static pages. Only method names are passed to the browser. A missing method list does not block checkout. OXXO is excluded because Stripe [cannot return those cash payments to the original payment method](https://docs.stripe.com/payments/oxxo). PayPal requires a separate account.

Pricing and the order form display locally hosted SVGs from [Stripe’s payment method directory](https://stripe.com/payments/payment-methods) for eligible methods. Each logo in `public/art/payments` uses its brand name as alternative text. Stripe controls the final list and payment buttons on hosted Checkout.

### Webhooks

Register the HTTPS webhook destination `/api/webhooks/stripe`. Set `STRIPE_SECRET_KEY` and the destination’s `STRIPE_WEBHOOK_SECRET` from the same Stripe mode. Select these events.

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `refund.created`
- `refund.updated`
- `charge.updated` for payment fees when the settlement currency matches the order currency

Checkout rejects client-supplied pricing. The signed webhook checks the payment against the saved order before fulfillment. Keep separate test and live credentials. Earlier Stripe sessions remain valid under their original terms. New orders use inline prices. Keep the Stripe products and prices for historical payments. [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment.md?ui=full-page) · [Stripe webhook signatures](https://docs.stripe.com/webhooks/signature)

Checkout requires a monitored `SUPPORT_EMAIL`. The public policy pages can also display `MERCHANT_NAME` and `MERCHANT_ADDRESS` when configured. These two settings are optional for the app. Stripe account verification and applicable seller disclosure obligations still apply. Confirm what you need to publish in each market before taking orders. See [Stripe’s account setup guide](https://docs.stripe.com/get-started/account/set-up).

Set tax treatment and checkout disclosures with your merchant adviser before enabling live sales. Configure Stripe Tax registrations and the digital product tax category if you enable `STRIPE_AUTOMATIC_TAX`. Run a test checkout in every market offered and confirm the displayed and charged total. Review the localized policy templates and immediate-delivery consent with qualified counsel. [Stripe Tax on products and prices](https://docs.stripe.com/tax/products-prices-tax-codes-tax-behavior) · [EU Consumer Rights Directive](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A02011L0083-20260927)

## Deploy and verify

1. Import the source into Vercel, select Node.js 22, and configure the environment from [.env.example](.env.example). Use `NEXT_PUBLIC_APP_URL=https://www.mypawstory.app`. The display name and verified public origin are fixed in `lib/brand.ts`. The build uses Webpack for Windows sandbox compatibility.
2. Deploy on Vercel Pro or Enterprise for the included minute cron in [vercel.json](vercel.json). Vercel sends the `CRON_SECRET` bearer value to `/api/cron`. A different hosted scheduler can call the same endpoint every minute if you remove the Vercel schedule and confirm the host’s function time limit. Check an authenticated cron run and monitor its failures. [Vercel cron limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing)
3. On a hosted test deployment, enable previews and use Stripe test-mode credentials with `ENABLE_CHECKOUT=true`. Check both standalone movies without a cover, then create a cover from your own photos and check the comic and both bundles. Verify email recovery from a fresh browser, paid job progress after closing the tab, the PDF and reader, a revoked public link, upload erasure, behavior under duplicate webhook delivery, and a partial and full test refund. Run a delayed test payment if you intend to offer delayed methods.
4. Review provider invoices, rendering quality, locale copy, and end-to-end latency. Confirm compliance and the live checkout totals and webhook settings before enabling live checkout.

## Estimated generation costs

These are starting USD estimates from the configured allowances. The table covers AI text and image generation. Taxes, Stripe fees, hosting, email, failed attempts beyond the allowed headroom, advertising, and the free-preview conversion rate affect order economics.

| Product | Expected AI | Reserved budget | Illustration inputs |
| --- | ---: | ---: | --- |
| Free preview | $0.10 | $0.20 | 1 cover at 1K |
| Comic only or standard bundle book | $1.37 | $1.55 | 18 pages and 1 cover at 1K |
| Premium book | $2.54 | $2.78 | 24 pages and 1 cover at 2K |
| Legacy Ultimate Gift Bundle | $4.02 | $4.74 | 3 stories at Premium quality |

The reservations leave room for two extra paid illustrations per story or one extra preview and a second LLM attempt. The worker records usage and estimates, prevents over-reservation, and refuses to replay submissions with an unconfirmed provider receipt. Measure actual costs with your billing accounts before launch. At a 5% preview-to-purchase rate, $0.10 per preview would add about $2.00 in expected preview costs per paid order. [fal model pricing](https://fal.ai/nano-banana-2.1#pricing) · [OpenAI model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini)

## Operations and privacy

- Use `/en/admin` to check failed jobs, lower budgets, pause generation, manage themes and plans, and record ad spend. For a failed comic, retry a recoverable job or arrange a refund in Stripe and verify the refund webhook. Review unconfirmed provider submissions before issuing any replacement work.
- The web app keeps original photos and exports private. Original photos are scheduled for deletion after 30 days or after a customer request once active work finishes. For broader erasure or account support, use the published support address. Payment records are retained separately. A revoked share link stops issuing new image access URLs, and previously downloaded copies remain with their recipients.
- Guest recovery uses hashed, expiring tokens. The original email link includes its token in the URL fragment. Avoid logging recovery bodies. Serve the storefront only over HTTPS. Keep server keys out of source control and expose only the explicitly public environment settings.
- The purchase and delivery ledger is recorded on the server. Optional landing and social tracking respects the visitor’s consent. Agree on a retention policy for records and complete a hosted security check before opening paid orders.

## Scope still open

Live authorization, Checkout, webhook delivery, provider privacy and likeness, consumer disclosures, and actual unit costs need verification with the merchant’s accounts. Additional paid themes and four additional art styles, upsells, referral rewards and an account library remain outside the included launch scope. The memorial landing pages describe an upcoming product. The Ship or Die traffic tracker needs the organizer’s real snippet before inclusion.

The original example asset paths and ImageGen prompts are in [docs/artwork.md](docs/artwork.md).
