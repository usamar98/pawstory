import { languageNames, languageTags, locales, tiers, type Locale } from "@/lib/core";
import { offerName } from "@/lib/messages";
import { editorText } from "@/lib/marketing/video-editor";
import { homeCopy } from "@/lib/marketing/home-copy";
import {
  reportingCurrencies, type loadOwnerAdSpend, type loadOwnerSettings, type loadOwnerThemes, type OwnerMetrics,
} from "@/lib/server/admin";
import { AdminForm } from "./admin-form";

const copy = homeCopy.en;
const numbers = new Intl.NumberFormat("en");
const dates = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
const regions = new Intl.DisplayNames("en", { type: "region" });

function money(cents: number | null, currency: string) {
  return cents === null ? "—" : new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
    currencyDisplay: "code",
  }).format(cents / 100);
}

function dateTime(value: string) {
  return dates.format(new Date(value));
}

function language(value: string) {
  return locales.find((locale) => locale === value) ? languageNames[value as keyof typeof languageNames] : value;
}

function plan(tier: string) {
  const index = tiers.findIndex((value) => value === tier);
  return copy.planNames[index] ?? tier;
}

function readable(value: string) {
  return value.replaceAll("_", " ").replaceAll("-", " ");
}

export function AdminReports({ metrics }: { metrics: OwnerMetrics }) {
  const summary = [
    ["Visitors with consent", numbers.format(metrics.visitors)],
    ["Landing views with consent", numbers.format(metrics.landing_views)],
    ["Previews completed", numbers.format(metrics.previews)],
    ["Previews requested", numbers.format(metrics.previews_requested)],
    ["Paid orders", numbers.format(metrics.paid_orders)],
    ["Measured conversion", metrics.conversion_rate === null ? "—" : percent.format(metrics.conversion_rate)],
    ["Estimated comic AI costs", money(metrics.ai_estimated_usd_cents, "usd")],
    ["Failed jobs", numbers.format(metrics.failed_jobs)],
  ];

  return (
    <>
      <section className="admin-panel" aria-labelledby="admin-funnel">
        <h2 id="admin-funnel">Sales and creation funnel</h2>
        <dl className="admin-summary">
          {summary.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <p className="admin-note">Measured conversion counts landing visitors who opted in to analytics and whose session is linked to a paid order. AI costs are based on recorded generation estimates.</p>
      </section>

      <section className="admin-panel" aria-labelledby="admin-revenue">
        <h2 id="admin-revenue">Revenue and costs</h2>
        {metrics.revenue.length === 0 ? <p className="admin-note">No paid orders or ad spend recorded in this period.</p> : (
          <div className="admin-table-wrap" tabIndex={0} role="region" aria-labelledby="admin-revenue">
            <table>
              <thead><tr><th scope="col">Currency</th><th scope="col">Gross revenue</th><th scope="col">Tax at checkout</th><th scope="col">Refunds</th><th scope="col">Known fees</th><th scope="col">Average order</th><th scope="col">Recorded ad spend</th><th scope="col">Estimated contribution</th></tr></thead>
              <tbody>
                {metrics.revenue.map((row) => (
                  <tr key={row.currency}>
                    <th scope="row">{row.currency.toUpperCase()}</th>
                    <td>{money(row.gross_cents, row.currency)}</td>
                    <td>{money(row.tax_cents, row.currency)}</td>
                    <td>{money(row.refund_cents, row.currency)}</td>
                    <td>{row.fee_known_orders ? <>{money(row.fee_cents, row.currency)}<small>{numbers.format(row.fee_known_orders)} of {numbers.format(row.paid_orders)} orders</small></> : "—"}</td>
                    <td>{money(row.average_order_cents, row.currency)}</td>
                    <td>{money(row.ad_spend_cents, row.currency)}</td>
                    <td>{money(row.estimated_contribution_cents, row.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-note">Gross revenue includes checkout taxes before refunds and fees. Estimated contribution subtracts recorded taxes, refunds, fees, ad spend, and estimated comic AI costs for the USD market when the records support that calculation. It excludes overhead and pet videos.</p>
      </section>

      <section className="admin-panel" aria-labelledby="admin-attribution">
        <h2 id="admin-attribution">Sales by market and source</h2>
        <div className="admin-breakdowns">
          <RevenueBreakdown title="Country" rows={metrics.countries} format={(value) => value === "unknown" ? "Unknown" : regions.of(value) ?? value} />
          <RevenueBreakdown title="Language" rows={metrics.languages} format={language} />
          <RevenueBreakdown title="Traffic source" rows={metrics.sources} format={(value) => value === "direct_or_unattributed" ? "Direct or unattributed" : value === "referral" ? "Referral" : value} />
        </div>
        <div className="admin-breakdowns admin-catalog-breakdowns">
          <CatalogBreakdown title="Top themes" rows={metrics.themes} format={(value) => copy.themes[value as keyof typeof copy.themes]?.title ?? value} />
          <CatalogBreakdown title="Top illustration styles" rows={metrics.styles} format={(value) => copy.styles[value as keyof typeof copy.styles]?.title ?? value} />
        </div>
      </section>

      <section className="admin-panel" aria-labelledby="admin-failures">
        <h2 id="admin-failures">Failed generation jobs</h2>
        {metrics.recent_failed_jobs.length === 0 ? <p className="admin-note">No failed jobs in this period.</p> : (
          <div className="admin-table-wrap" tabIndex={0} role="region" aria-labelledby="admin-failures">
            <table>
              <thead><tr><th scope="col">Job</th><th scope="col">Stage</th><th scope="col">Order</th><th scope="col">Failures</th><th scope="col">Estimated AI cost</th><th scope="col">Last update (UTC)</th><th scope="col">Action</th></tr></thead>
              <tbody>
                {metrics.recent_failed_jobs.map((job) => (
                  <tr key={job.id}>
                    <th scope="row">{readable(job.kind)}<small className="admin-reference">{job.id}</small></th>
                    <td>{readable(job.stage)}{job.error_code && <small>{job.error_code}</small>}</td>
                    <td className="admin-reference">{job.order_id ?? "—"}</td>
                    <td>{numbers.format(job.failures)}</td>
                    <td>{money(job.estimated_cents, "usd")}</td>
                    <td>{dateTime(job.updated_at)}</td>
                    <td>{job.can_retry ? <AdminForm action="retry" label="Retry job" compact><input name="job" type="hidden" value={job.id} /></AdminForm> : "Retry unavailable"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-panel" aria-labelledby="admin-orders">
        <h2 id="admin-orders">Recent orders</h2>
        {metrics.recent_orders.length === 0 ? <p className="admin-note">No orders in this period.</p> : (
          <div className="admin-table-wrap" tabIndex={0} role="region" aria-labelledby="admin-orders">
            <table>
              <thead><tr><th scope="col">Order reference</th><th scope="col">Created (UTC)</th><th scope="col">Status</th><th scope="col">Package</th><th scope="col">Language</th><th scope="col">Checkout total</th><th scope="col">Email status</th></tr></thead>
              <tbody>
                {metrics.recent_orders.map((order) => (
                  <tr key={order.id}>
                    <th scope="row" className="admin-reference">{order.id}</th>
                    <td>{dateTime(order.created_at)}</td>
                    <td className="admin-status">{readable(order.status)}</td>
                    <td>{order.offer ? offerName("en", order.offer) : plan(order.tier)}</td>
                    <td>{language(order.locale)}</td>
                    <td>{order.total_cents === 0 ? "Admin test" : money(order.total_cents, order.currency)}</td>
                    <td>{order.total_cents === 0 ? "—" : order.email_sent_at ? "Delivery sent" : order.confirmation_sent_at ? "Order confirmed" : "Pending"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function RevenueBreakdown({ title, rows, format }: { title: string; rows: OwnerMetrics["countries"]; format: (value: string) => string }) {
  return (
    <div className="admin-breakdown">
      <h3>{title}</h3>
      {rows.length === 0 ? <p className="admin-note">No attributed sales.</p> : (
        <ul>
          {rows.map((row) => <li key={`${row.value}-${row.currency}`}><span>{format(row.value)}<small>{numbers.format(row.orders)} orders</small></span><strong>{money(row.gross_cents, row.currency)}</strong></li>)}
        </ul>
      )}
    </div>
  );
}

function CatalogBreakdown({ title, rows, format }: { title: string; rows: OwnerMetrics["themes"]; format: (value: string) => string }) {
  return (
    <div className="admin-breakdown">
      <h3>{title}</h3>
      {rows.length === 0 ? <p className="admin-note">No sales recorded.</p> : (
        <ul>{rows.map((row) => <li key={row.value}><span>{format(row.value)}</span><strong>{numbers.format(row.orders)}</strong></li>)}</ul>
      )}
    </div>
  );
}

type Settings = Awaited<ReturnType<typeof loadOwnerSettings>>;
type Themes = Awaited<ReturnType<typeof loadOwnerThemes>>;
type AdSpend = Awaited<ReturnType<typeof loadOwnerAdSpend>>;

export function AdminControls({ configuration, themes, spend, support, locale }: {
  locale: Locale;
  configuration?: Settings;
  themes?: Themes;
  spend?: AdSpend;
  support: string;
}) {
  return (
    <div className="admin-control-grid" id="operations">
      <section className="admin-panel" aria-labelledby="admin-budget">
        <h2 id="admin-budget">Generation controls</h2>
        {configuration ? <LimitsForm configuration={configuration} locale={locale} /> : <p className="admin-note">Generation settings are temporarily unavailable.</p>}
      </section>

      <section className="admin-panel" aria-labelledby="admin-themes">
        <h2 id="admin-themes">Story themes</h2>
        <p className="admin-note">Disabling a theme blocks new previews and checkouts for that story.</p>
        {!themes || themes.length === 0 ? <p className="admin-note">Theme settings are unavailable.</p> : (
          <ul className="admin-theme-list">
            {themes.map((theme) => (
              <li key={theme.id}>
                <span><strong>{copy.themes[theme.id].title}</strong><small>{theme.enabled ? "Available" : "Disabled"}</small></span>
                <AdminForm action="theme" label={theme.enabled ? "Disable" : "Enable"} compact>
                  <input name="theme" type="hidden" value={theme.id} />
                  <input name="enabled" type="hidden" value={String(!theme.enabled)} />
                </AdminForm>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="admin-panel" aria-labelledby="admin-ad-spend">
        <h2 id="admin-ad-spend">Advertising expenses</h2>
        {spend ? (
          <>
            <p className="admin-note">Record the total for a date and currency. Saving the same date and currency replaces that entry.</p>
            <AdminForm action="ad-spend" label="Save ad spend">
              <div className="admin-fields">
                <label>Spend date (UTC)<input type="date" name="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label>
                <label>Currency<select name="currency" defaultValue="usd">{reportingCurrencies.map((currency) => <option key={currency} value={currency}>{currency.toUpperCase()}</option>)}</select></label>
                <label>Amount<input type="number" name="amount" required min="0" max="1000000" step="0.01" inputMode="decimal" /></label>
              </div>
            </AdminForm>
            {spend.length > 0 && <ul className="admin-spend-list">{spend.map((entry) => <li key={`${entry.spend_date}-${entry.currency}`}><time dateTime={entry.spend_date}>{entry.spend_date}</time><strong>{money(entry.amount_cents, entry.currency)}</strong></li>)}</ul>}
          </>
        ) : <p className="admin-note">Ad spend settings are temporarily unavailable.</p>}
      </section>

      <section className="admin-panel" aria-labelledby="admin-support">
        <h2 id="admin-support">Customer support inbox</h2>
        {support ? <p className="admin-note">Customer replies and privacy requests arrive at <strong>{support}</strong>. Use the order reference to find the corresponding record above.</p> : <p className="admin-note">A support inbox has not been configured.</p>}
      </section>
    </div>
  );
}

function LimitsForm({ configuration, locale }: { configuration: Settings; locale: Locale }) {
  const { settings, limits, usage, videoCents } = configuration;
  const t = editorText(locale);
  const usd = new Intl.NumberFormat(languageTags[locale], { style: "currency", currency: "USD" });
  return (
    <>
      <h3>{t.budgetTitle} · {t.resetTime}</h3>
      <p className="admin-note">
        {usage ? <>
          {t.customerScenes} · {usd.format(usage.customers * videoCents / 100)}<br />
          {t.adminScenes} · {usd.format(usage.admin * videoCents / 100)}<br />
          {t.bookSpend} · {usd.format(usage.books / 100)}<br />
          <strong>{t.availableBudget} · {usd.format(usage.remaining / 100)}</strong>
        </> : t.usageUnavailable}
      </p>
      <p className="admin-note">{t.adminNote} {t.adminHold}</p>
      <p className="admin-note">Use lower limits here to stay within the environment caps. Leave a limit blank to use its environment value. Pausing stops new checkout and work claims. Requests already submitted to providers can still finish.</p>
      <AdminForm key={settings.updated_at} action="limits" label="Save generation settings">
        <input type="hidden" name="revision" value={settings.updated_at} />
        <label className="admin-switch"><input type="checkbox" name="paused" value="yes" defaultChecked={settings.generation_paused} />Pause new generation and checkout</label>
        <div className="admin-fields">
          <label>Daily AI budget (USD)<input type="number" name="dailyAi" min="0" max="10000" step="0.01" inputMode="decimal" defaultValue={settings.daily_ai_cents === null ? "" : (settings.daily_ai_cents / 100).toFixed(2)} placeholder={(limits.dailyAi / 100).toFixed(2)} /></label>
          <label>Daily preview budget (USD)<input type="number" name="dailyPreview" min="0" max="10000" step="0.01" inputMode="decimal" defaultValue={settings.daily_preview_cents === null ? "" : (settings.daily_preview_cents / 100).toFixed(2)} placeholder={(limits.dailyPreview / 100).toFixed(2)} /></label>
          <label>Previews per session<input type="number" name="sessionLimit" min="0" max="10" step="1" inputMode="numeric" defaultValue={settings.preview_session_limit ?? ""} placeholder={String(limits.sessionLimit)} /></label>
          <label>Previews per IP address<input type="number" name="ipLimit" min="0" max="100" step="1" inputMode="numeric" defaultValue={settings.preview_ip_limit ?? ""} placeholder={String(limits.ipLimit)} /></label>
        </div>
        <fieldset className="admin-package-options">
          <legend>Disable package checkout</legend>
          {tiers.map((tier, index) => <label className="admin-switch" key={tier}><input type="checkbox" name={`disable_${tier}`} value="yes" defaultChecked={settings.disabled_tiers.includes(tier)} />{tier === "basic" ? "Comic only, video only and standard bundle" : tier === "ultimate" ? "Legacy Ultimate" : copy.planNames[index]}</label>)}
        </fieldset>
      </AdminForm>
    </>
  );
}
