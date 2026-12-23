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
    `The standalone comic includes ${plans.basic.pages} illustrated pages for one pet. The standard bundle includes ${plans.basic.pages} pages for up to two pets. Premium includes ${plans.premium.pages} pages for up to five pets. All comic purchases include the online reader, book PDF and EPUB.`,
    "Check the pricing section for current availability. Printed books and shipping are not offered.",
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
    "Create a personal pet story with optional AI narration and subtitles. Bundle movies adapt the purchased comic and its artwork. Simple and custom movements remain available. Use six original soundtracks, silence or your own music. Audio stays in the browser.",
    "The standalone video and the standard bundle include one minute at 1080p. The Premium bundle includes two minutes at 1080p. For multiple pets, the video animates the group artwork from the approved comic preview.",
    "For either bundle, customize the video and book before one checkout. Confirm video settings to start both after payment or create the included video later using your private order link. Daily limits apply. Scenes render in the background. Return within 24 hours of starting to download the MP4.",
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
