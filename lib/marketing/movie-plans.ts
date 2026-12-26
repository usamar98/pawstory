import { formatUSD, usdPrices, type Locale, type Tier } from "@/lib/core";

export const movieTiers = ["short", "basic", "premium"] as const;
export type MovieTier = (typeof movieTiers)[number];
// Old orders may also carry a retired fulfillment tier.
export type VideoTier = MovieTier | Tier;
export const moviePlans = {
  short: { duration: "30", cents: usdPrices.video, length: "shortVideoLengths" },
  basic: { duration: "60", cents: 2900, length: "basicVideoLengths" },
  premium: { duration: "120", cents: 4900, length: "fullVideoLengths" },
} as const;
export const moviePrice = (locale: Locale, tier: MovieTier) => formatUSD(locale, moviePlans[tier].cents);
export const movieTierForDuration = (duration: "30" | "60" | "120"): MovieTier =>
  duration === "30" ? "short" : duration === "60" ? "basic" : "premium";
// The orders table and the operator's pause controls use production tiers.
export const productionTier = (tier: VideoTier): Tier => tier === "short" ? "basic" : tier;
export const movieStart = (locale: Locale, tier?: MovieTier) =>
  "/" + locale + "/pet-video-maker?offer=video" + (tier ? "&tier=" + tier : "");

export const movieLabels = {
  "en": {
    plans: ["Mini", "Standard", "Premium"],
    cta: ["Create a 30-second movie", "Create a 1-minute movie", "Create a 2-minute movie"],
    cast: ["1 pet", "1 pet", "Up to 5 pets"],
    label: "Choose your movie",
    note: "One-time prices in US dollars. All movies include AI narration, subtitles, music and a private gift link.",
    choose: "How long should your movie be?",
    del: "Your movie is created after payment. We’ll email a private order link.",
    movie: "Pet movie",
    heading: "Watch a sample",
    photoNote: "We pick one clear photo per pet for your movie. Tap a different photo to use it instead.",
    advanced: "Advanced video editor",
  },
  "de": {
    plans: ["Mini", "Standard", "Premium"],
    cta: ["30-Sekunden-Film erstellen", "1-Minuten-Film erstellen", "2-Minuten-Film erstellen"],
    cast: ["1 Tier", "1 Tier", "Bis zu 5 Tiere"],
    label: "Wähle deinen Film",
    note: "Einmalpreise in US-Dollar. Alle Filme enthalten KI-Erzählstimme, Untertitel, Musik und einen privaten Geschenklink.",
    choose: "Wie lang soll dein Film sein?",
    del: "Nach der Zahlung erstellen wir deinen Film und schicken dir den privaten Bestelllink per E-Mail.",
    movie: "Tierfilm",
    heading: "Beispielfilm ansehen",
    photoNote: "Für deinen Film wählen wir ein klares Foto pro Tier aus. Tippe auf ein anderes Foto, wenn du es lieber verwenden möchtest.",
    advanced: "Erweiterter Videoeditor",
  },
  "fr": {
    plans: ["Mini", "Standard", "Premium"],
    cta: ["Créer un film de 30 secondes", "Créer un film d’une minute", "Créer un film de deux minutes"],
    cast: ["1 animal", "1 animal", "Jusqu’à 5 animaux"],
    label: "Choisissez votre film",
    note: "Paiement unique en dollars américains. Chaque film inclut une narration IA, des sous-titres, de la musique et un lien cadeau privé.",
    choose: "Quelle durée pour votre film ?",
    del: "La création démarre après le paiement. Vous recevrez un lien privé par e-mail.",
    movie: "Film animalier",
    heading: "Voir un exemple",
    photoNote: "Nous choisissons une photo nette de chaque animal pour le film. Touchez une autre photo pour la sélectionner.",
    advanced: "Éditeur vidéo avancé",
  },
  "pt-br": {
    plans: ["Mini", "Padrão", "Premium"],
    cta: ["Criar filme de 30 segundos", "Criar filme de 1 minuto", "Criar filme de 2 minutos"],
    cast: ["1 pet", "1 pet", "Até 5 pets"],
    label: "Escolha seu filme",
    note: "Pagamento único em dólares americanos. Todos os filmes incluem narração por IA, legendas, música e um link privado para presentear.",
    choose: "Qual será a duração do filme?",
    del: "O filme será criado após o pagamento. Você receberá um link privado por e-mail.",
    movie: "Filme do pet",
    heading: "Ver um exemplo",
    photoNote: "Escolhemos uma foto nítida de cada pet para o filme. Toque em outra foto se quiser trocar.",
    advanced: "Editor de vídeo avançado",
  },
  "es": {
    plans: ["Mini", "Estándar", "Premium"],
    cta: ["Crear película de 30 segundos", "Crear película de 1 minuto", "Crear película de 2 minutos"],
    cast: ["1 mascota", "1 mascota", "Hasta 5 mascotas"],
    label: "Elige tu película",
    note: "Pago único en dólares estadounidenses. Todas las películas incluyen narración por IA, subtítulos, música y un enlace privado de regalo.",
    choose: "¿Cuánto debe durar tu película?",
    del: "Crearemos tu película después del pago. Recibirás un enlace privado por correo.",
    movie: "Película de mascota",
    heading: "Ver un ejemplo",
    photoNote: "Elegimos una foto nítida de cada mascota para la película. Toca otra foto si prefieres usarla.",
    advanced: "Editor de video avanzado",
  },
  "es-es": {
    plans: ["Mini", "Estándar", "Premium"],
    cta: ["Crear película de 30 segundos", "Crear película de 1 minuto", "Crear película de 2 minutos"],
    cast: ["1 mascota", "1 mascota", "Hasta 5 mascotas"],
    label: "Elige tu película",
    note: "Un único pago en dólares estadounidenses. Todas las opciones incluyen narración con IA, subtítulos, música y un enlace privado para regalar la película.",
    choose: "¿Cuánto quieres que dure la película?",
    del: "Crearemos tu película tras el pago y te enviaremos un enlace privado por correo electrónico.",
    movie: "Película de tu mascota",
    heading: "Ver un ejemplo",
    photoNote: "Seleccionamos una foto nítida de cada mascota. Si prefieres otra, pulsa sobre ella.",
    advanced: "Editor de vídeo avanzado",
  },
} as const;

export function moviePlanName(locale: Locale, tier: MovieTier) {
  const labels = movieLabels[locale];
  if (tier === "short") return labels.movie;
  return labels.movie + " · " + labels.plans[movieTiers.indexOf(tier)];
}
