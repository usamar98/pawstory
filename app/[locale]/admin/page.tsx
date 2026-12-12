import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin/admin-form";
import { AdminControls, AdminReports } from "@/components/admin/dashboard";
import { isLocale } from "@/lib/core";
import { adminReady, adminSession, loadOwnerAdSpend, loadOwnerMetrics, loadOwnerSettings, loadOwnerThemes } from "@/lib/server/admin";
import { setting } from "@/lib/server/config";

export const dynamic = "force-dynamic";
const periods = [7, 30, 90] as const;

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ days?: string | string[] }>;
};

export default async function AdminPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  if (!adminReady()) {
    return <main className="admin-shell admin-login" lang="en"><section className="admin-panel"><h1>Founder dashboard</h1><p>Founder access is unavailable.</p></section></main>;
  }

  if (!await adminSession()) {
    return (
      <main className="admin-shell admin-login" lang="en">
        <section className="admin-panel" aria-labelledby="admin-signin-title">
          <h1 id="admin-signin-title">Founder sign-in</h1>
          <AdminForm action="login" label="Sign in">
            <label>Email address<input type="email" name="email" required maxLength={254} autoComplete="username" /></label>
            <label>Admin access token<input type="password" name="secret" required maxLength={512} autoComplete="current-password" /></label>
          </AdminForm>
        </section>
      </main>
    );
  }

  const query = await searchParams;
  const days = periods.find((period) => String(period) === query.days) ?? 30;
  const [metrics, configuration, themes, spend] = await Promise.allSettled([
    loadOwnerMetrics(days), loadOwnerSettings(), loadOwnerThemes(), loadOwnerAdSpend(),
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
      {metrics.status === "fulfilled" ? <AdminReports metrics={metrics.value} /> : (
        <section className="admin-panel"><h2>Reporting is temporarily unavailable</h2><p className="admin-note">Review the database connection and owner metrics migration.</p></section>
      )}
      <AdminControls
        configuration={configuration.status === "fulfilled" ? configuration.value : undefined}
        themes={themes.status === "fulfilled" ? themes.value : undefined}
        spend={spend.status === "fulfilled" ? spend.value : undefined}
        support={setting("SUPPORT_EMAIL")}
      />
    </main>
  );
}
