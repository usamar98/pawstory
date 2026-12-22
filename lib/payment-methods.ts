import { marketPricing, type Locale } from "./core";

// Apple Pay and Google Pay ride on the card rail in Stripe-hosted Checkout.
// These keys name configuration settings, not a static payment_method_types list.
export const paymentMethods = ["card", "apple_pay", "google_pay", "link", "amazon_pay", "klarna", "cashapp", "pix"] as const;
export type PaymentMethod = typeof paymentMethods[number];

export const methodNames = {
  apple_pay: "Apple Pay", google_pay: "Google Pay", link: "Link",
  amazon_pay: "Amazon Pay", klarna: "Klarna", cashapp: "Cash App Pay", pix: "Pix",
} satisfies Record<Exclude<PaymentMethod, "card">, string>;

// Only narrow the informational list. Stripe makes the final eligibility
// decision using the actual customer, device, charge amount and currency.
export function marketMethods(locale: Locale, enabled: readonly PaymentMethod[], country?: string) {
  const currency: string = String(marketPricing[locale].currency);
  return paymentMethods.filter(method => {
    if (!enabled.includes(method)) return false;
    switch (method) {
      case "pix": return currency === "brl";
      case "cashapp": return locale === "en" && currency === "usd";
      case "amazon_pay": return currency === "usd" || (currency === "eur" && !!country && country !== "US");
      case "klarna": return currency === "eur" || (locale === "en" && currency === "usd");
      default: return true;
    }
  });
}
