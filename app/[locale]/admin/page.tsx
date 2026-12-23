import Link from "next/link";
import { OfferReport } from "@/components/admin/offer-report";
import { MetaStatus } from "@/components/admin/meta-status";
import { loadOfferReport } from "@/lib/server/offer-report";
import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin/admin-form";
import { AdminControls, AdminReports } from "@/components/admin/dashboard";
import { offers, fulfillmentTier, isLocale, type Locale } from "@/lib/core";
import { comicFeatures, offerName, phrase } from "@/lib/messages";
import { adminPasswordState, adminReady, adminSession, loadOwnerAdSpend, loadOwnerMetrics, loadOwnerSettings, loadOwnerThemes } from "@/lib/server/admin";
import { maxAdminPasswordInputLength, minAdminPasswordLength } from "@/lib/server/admin-password";
import { setting } from "@/lib/server/config";

export const dynamic = "force-dynamic";
const periods = [7, 30, 90] as const;

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ days?: string | string[]; setup?: string | string[] }>;
};

function FounderUnavailable({ detail = "Founder access is unavailable." }: { detail?: string }) {
  return <main className="admin-shell admin-login" lang="en">
    <section className="admin-panel"><h1>Founder dashboard</h1><p>{detail}</p></section>
  </main>;
}

async function FounderEntry({ locale, setupRequested }: { locale: Locale; setupRequested: boolean }) {
  let passwordState;
  try {
    passwordState = await adminPasswordState();
  } catch {
    return <FounderUnavailable detail="Founder password setup is unavailable. Check that the founder password migration has been applied." />;
  }

  const { canSetPassword, hasPassword } = passwordState;
  const settingUp = canSetPassword && (setupRequested || !hasPassword);
  if (!hasPassword && !settingUp) {
    return <FounderUnavailable detail="Set a founder setup code in your hosting settings to create your password." />;
  }

  const dashboard = `/${locale}/admin`;
  const title = settingUp ? "Create your founder password" : "Founder sign-in";
  return (
    <main className="admin-shell admin-login" lang="en">
      <section className="admin-panel" aria-labelledby="admin-signin-title">
        <h1 id="admin-signin-title">{title}</h1>
        {settingUp ? (
          <>
            <p className="admin-note">Use your founder email and setup code to choose a password for this account.</p>
            <AdminForm action="setup" label="Create password">
              <label>Email address<input type="email" name="email" required maxLength={254} autoComplete="username" /></label>
              <label>Setup code<input type="password" name="setupCode" required maxLength={512} autoComplete="off" /></label>
              <label>
                New password
                <input type="password" name="password" required minLength={minAdminPasswordLength} maxLength={maxAdminPasswordInputLength}
                  autoComplete="new-password" aria-describedby="founder-password-length" />
                <small id="founder-password-length">Use at least {minAdminPasswordLength} characters.</small>
              </label>
              <label>Confirm password<input type="password" name="confirmPassword" required maxLength={maxAdminPasswordInputLength}
                autoComplete="new-password" /></label>
            </AdminForm>
            {hasPassword && <p className="admin-note"><Link className="admin-entry-link" href={dashboard}>Back to sign-in</Link></p>}
          </>
        ) : (
          <>
            <AdminForm action="login" label="Sign in">
              <label>Email address<input type="email" name="email" required maxLength={254} autoComplete="username" /></label>
              <label>Password<input type="password" name="password" required maxLength={maxAdminPasswordInputLength} autoComplete="current-password" /></label>
            </AdminForm>
            <p className="admin-note"><Link className="admin-entry-link" href={`${dashboard}/reset`}>Forgot password?</Link></p>
            {canSetPassword && <p className="admin-note"><Link className="admin-entry-link" href={`${dashboard}?setup=1`}>Set up your password</Link></p>}
          </>
        )}
      </section>
    </main>
  );
}

export default async function AdminPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  if (!adminReady()) return <FounderUnavailable />;
  const query = await searchParams;
  if (!await adminSession()) return <FounderEntry locale={locale} setupRequested={query.setup === "1"} />;

  const days = periods.find((period) => String(period) === query.days) ?? 30;
  const [metrics, configuration, themes, spend, sales] = await Promise.allSettled([
    loadOwnerMetrics(days), loadOwnerSettings(), loadOwnerThemes(), loadOwnerAdSpend(), loadOfferReport(days),
  ]);

  return (
    <main className="admin-shell" lang="en">
      <header className="admin-header">
        <div><h1>Founder dashboard</h1><p>Reporting days use UTC.</p></div>
        <AdminForm action="logout" label="Sign out" compact />
      </header>
      <div className="admin-navigation">
        <nav aria-label="Reporting period">
          {periods.map((period) => <Link key={period} className="admin-period" aria-current={period === days ? "page" : undefined} href={`/${locale}/admin?days=${period}`}>{period} days</Link>)}
        </nav>
        <a href="#operations" className="admin-operations-link">Generation and spending controls</a>
      </div>
      <section className="admin-package-tests" lang={locale}>
        <p>{phrase(locale, "adminTestNote")}</p>
        <nav aria-label={phrase(locale, "adminComic")}>
          {offers.map(offer => {
            const details = comicFeatures(locale, fulfillmentTier(offer), offer);
            const path = offer === "video" ? "pet-video-maker#admin" : "create?test=bundle&offer=" + offer;
            return <a key={offer} href={`/${locale}/${path}`}>
              <strong>{offerName(locale, offer)}</strong>
              <span>{[offer !== "video" && details.pages, details.pets].filter(Boolean).join(" · ")}</span>
              {offer !== "comic" && <span>{details.lengths}</span>}
            </a>;
          })}
        </nav>
      </section>
      <OfferReport rows={sales.status === "fulfilled" ? sales.value : undefined} days={days} locale={locale} />
      <MetaStatus locale={locale} />
      {metrics.status === "fulfilled" ? <AdminReports metrics={metrics.value} /> : (
        <section className="admin-panel"><h2>Reporting is temporarily unavailable</h2><p className="admin-note">Review the database connection and owner metrics migration.</p></section>
      )}
      <AdminControls
        locale={locale}
        configuration={configuration.status === "fulfilled" ? configuration.value : undefined}
        themes={themes.status === "fulfilled" ? themes.value : undefined}
        spend={spend.status === "fulfilled" ? spend.value : undefined}
        support={setting("SUPPORT_EMAIL")}
      />
    </main>
  );
}
