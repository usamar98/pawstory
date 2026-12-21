import { brandName, publicUrl } from "@/lib/brand";
import { languageNames, locales, plans } from "@/lib/core";
import { landingCopy, landingIntents, landingPath } from "@/lib/marketing/landings";
import { moviePath, videoCopy } from "@/lib/marketing/video-copy";

export const dynamic = "force-static";

// A plain-text directory of public sources. Keep prices and availability on
// the localized pages where they can be checked alongside the offer.
export function GET() {
  const lines = [
    `# ${brandName}`,
    "",
    "> Personalized digital comics and AI videos made from dog or cat photos.",
    "",
    "## Comics",
    "",
    "The illustrated cover preview is free. Choose up to 10 photos in total with at least one per pet. The browser selects up to five distinct views and sends only the marked photos when you request the preview.",
    `Basic includes ${plans.basic.pages} illustrated pages for one pet. Premium includes ${plans.premium.pages} pages for up to two pets. Both include an online comic and a downloadable PDF.`,
    "Check the local pricing section for current availability. Printed books and shipping are not offered.",
    "",
    ...landingIntents.map(intent => {
      const label = landingCopy.en[intent].title;
      const note = intent === "memorial" ? " (planned theme, unavailable for purchase)" : "";
      return `- [${label}](${publicUrl(landingPath("en", intent))})${note}`;
    }),
    "",
    "## AI pet videos",
    "",
    videoCopy.en.description,
    "Choose from 11 pet movements or describe a custom movement. Use six original soundtracks, silence or your own music. Audio stays in the browser.",
    "One 720p video with music per paid comic order. Basic offers 5 to 30 seconds in 5-second steps or 1 minute. Premium and Ultimate also offer 2 and 3 minutes.",
    "Start from your private order page after payment. Daily limits apply. Longer videos can take multiple days. Resume in the same browser.",
    "",
    "## Languages and local pricing",
    "",
    ...locales.map(locale => {
      const home = publicUrl("/" + locale);
      return `- [${languageNames[locale]}](${home}) · [Comics](${home}#pricing) · [${videoCopy[locale].title}](${publicUrl(moviePath(locale))})`;
    }),
    "",
    "## Policies and help",
    "",
    ...["privacy", "terms", "refunds", "contact"].map(page =>
      `- [${page[0].toUpperCase() + page.slice(1)}](${publicUrl("/en/legal/" + page)})`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
