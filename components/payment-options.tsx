import { CreditCard, LockKeyhole } from "lucide-react";
import type { Locale } from "@/lib/core";
import { phrase } from "@/lib/messages";
import { methodNames, type PaymentMethod } from "@/lib/payment-methods";

export function PaymentOptions({ locale, methods }: { locale: Locale; methods: PaymentMethod[] }) {
  const title = phrase(locale, "paymentHeading");
  return <aside className="payment-options" aria-label={title}>
    <strong><LockKeyhole size={16} aria-hidden="true"/>{title}</strong>
    {methods.length > 0 && <ul>
      {methods.map(method => <li key={method}>
        {method === "card" ? <><CreditCard size={16} aria-hidden="true"/>{phrase(locale, "cardMethod")}</> : methodNames[method]}
      </li>)}
    </ul>}
    <p>{phrase(locale, "paymentAvailability")}</p>
  </aside>;
}
