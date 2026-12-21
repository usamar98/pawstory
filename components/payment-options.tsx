import { CreditCard, LockKeyhole } from "lucide-react";
import Image from "next/image";
import type { Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { methodNames, type PaymentMethod } from "@/lib/payment-methods";

const logos = {
  apple_pay: "apple-pay", google_pay: "google-pay", link: "link", amazon_pay: "amazon-pay",
  klarna: "klarna", cashapp: "cash-app-pay", pix: "pix",
} satisfies Record<Exclude<PaymentMethod, "card">, string>;

export function PaymentOptions({ locale, methods }: { locale: Locale; methods: PaymentMethod[] }) {
  const title = phrase(locale, "paymentHeading");
  return <aside className="payment-options" aria-label={title}>
    <strong><LockKeyhole size={16} aria-hidden="true"/>{title}</strong>
    {methods.length > 0 && <ul>
      {methods.map(method => <li key={method} data-method={method}>
        {method === "card"
          ? <><CreditCard size={16} aria-hidden="true"/>{phrase(locale, "cardMethod")}</>
          : <Image src={`/art/payments/${logos[method]}.svg`} alt={methodNames[method]} width={150} height={30} unoptimized />}
      </li>)}
    </ul>}
    <p>{phrase(locale, "paymentAvailability")}</p>
  </aside>;
}
