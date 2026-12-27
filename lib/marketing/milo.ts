import { baseLocale, regionalCopy, type Locale } from "../core";

// The same captions feed the comic renderer and the accessible text of the printed pages.
type Page = [caption: string, dialogue: string];
type Sample = {
  label: string;
  title: string;
  intro: string;
  expand: string;
  pages: [Page, Page, Page, Page, Page, Page];
};

export const miloComic = regionalCopy<Sample>({
  en: {
    label: "Digital comic book", title: "Inside Milo’s comic", intro: "Flip through a 6-page sample of Super Milo", expand: "Enlarge",
    pages: [
      ["High above the city, Milo heard a tiny squeak.", "Did you hear that?"],
      ["He leapt over the rooftops, ears wide open.", "I’m on my way!"],
      ["The sound led him to a very familiar door.", "My house?"],
      ["Two little eyes peeked out from under the sofa.", "Hang on, Duck!"],
      ["Milo stretched one paw as far as it would go.", "Got you!"],
      ["His rubber duck was safe. It squeaked again.", "One more rescue?"],
    ],
  },
  de: {
    label: "Digitaler Comic", title: "Ein Blick in Milos Comic", intro: "Blättere durch die 6-seitige Leseprobe von Super Milo", expand: "Vergrößern",
    pages: [
      ["Hoch über der Stadt hörte Milo ein leises Quietschen.", "Hörst du das?"],
      ["Mit gespitzten Ohren sprang er von Dach zu Dach.", "Ich komme!"],
      ["Das Geräusch führte ihn zu einer vertrauten Tür.", "Bei mir zu Hause?"],
      ["Zwei kleine Augen schauten unter dem Sofa hervor.", "Halt durch, Ente!"],
      ["Milo streckte die Pfote aus, so weit er konnte.", "Hab dich!"],
      ["Seine Gummiente war gerettet. Da quietschte sie wieder.", "Noch eine Rettung?"],
    ],
  },
  fr: {
    label: "BD numérique", title: "Dans la BD de Milo", intro: "Feuilletez un extrait de 6 pages de Super Milo", expand: "Agrandir",
    pages: [
      ["Au-dessus de la ville, Milo entendit un petit couinement.", "Tu as entendu ?"],
      ["Les oreilles dressées, il bondit de toit en toit.", "J’arrive !"],
      ["Le bruit le mena devant une porte bien connue.", "Chez moi ?"],
      ["Deux petits yeux brillaient sous le canapé.", "Tiens bon, Canard !"],
      ["Milo tendit la patte aussi loin que possible.", "Je te tiens !"],
      ["Son canard était sauvé. Un nouveau couinement retentit.", "On recommence ?"],
    ],
  },
  "pt-br": {
    label: "Gibi digital", title: "Por dentro do gibi do Milo", intro: "Veja uma amostra de 6 páginas de Super Milo", expand: "Ampliar",
    pages: [
      ["Lá do alto, Milo ouviu um barulhinho agudo.", "Você ouviu isso?"],
      ["De orelhas em pé, ele saltou pelos telhados.", "Já vou!"],
      ["O som o levou a uma porta bem conhecida.", "A minha casa?"],
      ["Dois olhinhos espiavam debaixo do sofá.", "Aguenta aí, Patinho!"],
      ["Milo esticou a pata o máximo que conseguiu.", "Peguei você!"],
      ["O patinho estava a salvo. E fez barulho de novo.", "Outro resgate?"],
    ],
  },
  es: {
    label: "Cómic digital", title: "Dentro del cómic de Milo", intro: "Hojea una muestra de 6 páginas de Súper Milo", expand: "Ampliar",
    pages: [
      ["Desde la azotea, Milo oyó un chillido muy suave.", "¿Oíste eso?"],
      ["Con las orejas en alto, saltó de techo en techo.", "¡Ya voy!"],
      ["El sonido lo llevó a una puerta muy conocida.", "¿Mi casa?"],
      ["Dos ojitos asomaban por debajo del sofá.", "¡Aguanta, Patito!"],
      ["Milo estiró una patita todo lo que pudo.", "¡Te tengo!"],
      ["Su patito de hule estaba a salvo. Volvió a chillar.", "¿Otro rescate?"],
    ],
  },
}, es => es);

export function miloPage(locale: Locale, page: number) {
  return `/art/super-milo/${baseLocale(locale)}-${page}.webp`;
}
