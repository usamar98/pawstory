import { baseLocale, languageTags, offers, type Locale } from "@/lib/core";
import { offerName } from "@/lib/messages";
import type { compareSales } from "@/lib/server/offer-report";

const labels = {
  en: {
    title: "Sales by offer", period: "Paid orders in the last {n} days compared with the previous {n} days, grouped by currency.",
    none: "No paid orders in either period.", total: "Total", earlier: "Earlier offers", unavailable: "Sales by offer unavailable.",
    columns: ["Offer", "Orders", "Previous orders", "Sales", "Previous sales", "Average order", "Refunds"],
    note: "Sales and averages use checkout subtotals before refunds and processing fees. Refunds include any refunded tax.",
  },
  de: {
    title: "Umsatz nach Angebot", period: "Bezahlte Bestellungen der letzten {n} Tage im Vergleich zu den {n} Tagen davor, nach Währung.",
    none: "In beiden Zeiträumen gab es keine bezahlten Bestellungen.", total: "Gesamt", earlier: "Frühere Angebote", unavailable: "Umsatz nach Angebot nicht verfügbar.",
    columns: ["Angebot", "Bestellungen", "Bestellungen zuvor", "Umsatz", "Umsatz zuvor", "Ø Bestellwert", "Erstattungen"],
    note: "Umsatz und Durchschnitt basieren auf den Zwischensummen vor Erstattungen und Gebühren. Erstattungen enthalten erstattete Steuern.",
  },
  fr: {
    title: "Ventes par offre", period: "Commandes payées sur les {n} derniers jours par rapport aux {n} jours précédents, par devise.",
    none: "Aucune commande payée sur ces deux périodes.", total: "Total", earlier: "Anciennes offres", unavailable: "Ventes par offre indisponibles.",
    columns: ["Offre", "Commandes", "Commandes précédentes", "Ventes", "Ventes précédentes", "Panier moyen", "Remboursements"],
    note: "Les ventes et les moyennes sont calculées sur les sous-totaux avant remboursements et frais. Les remboursements incluent les taxes remboursées.",
  },
  "pt-br": {
    title: "Vendas por oferta", period: "Pedidos pagos nos últimos {n} dias em comparação com os {n} dias anteriores, por moeda.",
    none: "Nenhum pedido pago nos dois períodos.", total: "Total", earlier: "Ofertas anteriores", unavailable: "Vendas por oferta indisponíveis.",
    columns: ["Oferta", "Pedidos", "Pedidos anteriores", "Vendas", "Vendas anteriores", "Ticket médio", "Reembolsos"],
    note: "Vendas e médias usam os subtotais antes de reembolsos e taxas. Os reembolsos incluem os impostos devolvidos.",
  },
  es: {
    title: "Ventas por oferta", period: "Pedidos pagados en los últimos {n} días en comparación con los {n} días anteriores, por moneda.",
    none: "No hubo pedidos pagados en ninguno de los dos periodos.", total: "Total", earlier: "Ofertas anteriores", unavailable: "Ventas por oferta no disponibles.",
    columns: ["Oferta", "Pedidos", "Pedidos anteriores", "Ventas", "Ventas anteriores", "Pedido promedio", "Reembolsos"],
    note: "Las ventas y los promedios usan los subtotales antes de reembolsos y comisiones. Los reembolsos incluyen los impuestos devueltos.",
  },
};

export function OfferReport({ rows, days, locale }: { rows?: ReturnType<typeof compareSales>; days: number; locale: Locale }) {
  const t = labels[baseLocale(locale)];
  if (!rows) return <p className="admin-note" lang={locale}>{t.unavailable}</p>;
  return <section className="admin-panel" lang={locale}>
    <h2 id="admin-offers">{t.title}</h2>
    <p>{t.period.replaceAll("{n}", String(days))}</p>
    {!rows.length ? <p className="admin-note">{t.none}</p> : <>
      <div className="admin-table-wrap" role="region" tabIndex={0} aria-labelledby="admin-offers">
        <table><thead><tr>{t.columns.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
          <tbody>{rows.map(({ currency, name, recent, prior }) => {
            const product = offers.find(value => value === name);
            const formatter = new Intl.NumberFormat(languageTags[locale], { style: "currency", currency, currencyDisplay: "code" });
            const money = (cents: number) => formatter.format(cents / 100);
            return <tr key={currency + name}>
              <th scope="row">{product ? offerName(locale, product) : (name === "total" ? t.total : t.earlier) + " · " + currency}</th>
              <td>{recent.orders}</td><td>{prior.orders}</td><td>{money(recent.subtotal)}</td><td>{money(prior.subtotal)}</td>
              <td>{recent.orders ? money(recent.subtotal / recent.orders) : "—"}</td><td>{money(recent.refunded)}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <p className="admin-note">{t.note}</p>
    </>}
  </section>;
}
