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
    "> Personalized pet movies from dog and cat photos, with a free photo poster.",
    "",
    "## AI pet movies",
    "",
    videoCopy.en.description,
    "Mini includes 30 seconds and Standard includes one minute, each for one pet. Premium includes two minutes and up to five pets in the same story. The editor picks one primary photo per pet. You can change the selection before checkout.",
    "Choose a story or write your own prompt. Customize the narrator, subtitles and music. The movie starts after payment. Daily limits apply. Open the private order link within 24 hours of starting to save the MP4 and share a digital gift.",
    "The advanced editor also supports simple and custom movements. You can use your own music in the original browser.",
    "",
    "## Optional comics and bundles",
    "",
    "The illustrated cover preview is free. Choose up to 10 photos in total with at least one per pet. The browser selects up to five distinct views and sends only the marked photos when you request the preview.",
    `The standalone comic includes ${plans.basic.pages} illustrated pages for one pet. The standard bundle includes ${plans.basic.pages} pages for up to two pets. The Premium bundle includes ${plans.premium.pages} pages for up to five pets. All comic purchases include the online reader, book PDF and EPUB.`,
    "Check the pricing section for current availability. Printed books and shipping are not offered.",
    "",
    "The standard bundle includes a one-minute movie and the Premium bundle includes a two-minute movie. Bundle story movies use the comic artwork. Customers can confirm both before checkout or make the included movie later.",
    "",
    ...landingIntents.map(intent => {
      const label = landingCopy.en[intent].title;
      const note = intent === "memorial" ? " (planned theme, unavailable for purchase)" : "";
      return `- [${label}](${publicUrl(landingPath("en", intent))})${note}`;
    }),
    "",
    "## Languages and pricing in US dollars",
    "",
    ...locales.map(locale => {
      const home = publicUrl("/" + locale);
      return `- [${languageNames[locale]}](${home}) · [Pricing](${home}#pricing) · [${videoCopy[locale].title}](${publicUrl(moviePath(locale))})`;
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
