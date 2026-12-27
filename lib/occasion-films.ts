import { translated, type Locale, type Translations } from "./core";
import type { Adventure, GiftDetails } from "./movie";

type Concept = {
  id: string; occasion: GiftDetails["occasion"]; adventure: Adventure;
  titles: Translations; premise: string;
};

export const additionalFilms = [
  { id: "cake", occasion: "celebration", adventure: "human-birthday",
    titles: ["The Birthday Surprise","Die Geburtstagsüberraschung","La surprise d’anniversaire","A surpresa de aniversário","La sorpresa de cumpleaños"],
    premise: "A birthday cake needs a final flourish. The pet finds a perfect paw-shaped decoration." },
  { id: "balloon", occasion: "celebration", adventure: "birthday",
    titles: ["The Runaway Balloon","Der fliegende Ballon","Le ballon en fuite","O balão fujão","El globo viajero"],
    premise: "A wayward balloon leads the pet to a hidden surprise party." },
  { id: "gift", occasion: "celebration", adventure: "favorite-person",
    titles: ["Wrapped With Love","Mit Liebe verpackt","Emballé avec amour","Embrulhado com amor","Envuelto con cariño"],
    premise: "A pet tries to wrap a favorite toy as a present and gets tangled in the ribbon." },
  { id: "candle", occasion: "celebration", adventure: "birthday",
    titles: ["One Little Wish","Ein kleiner Wunsch","Un petit vœu","Um pequeno desejo","Un pequeño deseo"],
    premise: "A flickering birthday candle carries a wish through the garden and lights a party." },
  { id: "hat", occasion: "celebration", adventure: "royal",
    titles: ["Party Royalty","König der Party","La fête royale","Festa real","Una fiesta real"],
    premise: "A party hat becomes a crown. The new royal shares the best seat with a friend." },
  { id: "confetti", occasion: "celebration", adventure: "talk",
    titles: ["The Confetti Parade","Die Konfettiparade","Le défilé de confettis","O desfile de confetes","El desfile de confeti"],
    premise: "A burst of confetti startles the pet and starts a tiny birthday parade." },
  { id: "butterfly", occasion: "memorial", adventure: "golden-butterfly",
    titles: ["The Golden Butterfly","Der goldene Schmetterling","Le papillon doré","A borboleta dourada","La mariposa dorada"],
    premise: "Recall a golden butterfly that kept landing just beyond a paw on a cherished walk." },
  { id: "stars", occasion: "memorial", adventure: "by-your-side",
    titles: ["Our Little Star","Unser kleiner Stern","Notre petite étoile","Nossa estrelinha","Nuestra estrellita"],
    premise: "Remember an evening when stargazing together made an ordinary night unforgettable." },
  { id: "flower", occasion: "memorial", adventure: "my-eyes",
    titles: ["The Wildflower Run","Auf der Blumenwiese","La course dans les fleurs","Entre flores do campo","Entre flores silvestres"],
    premise: "Remember a joyful run through wildflowers and a flower caught in fur all the way home." },
  { id: "rainbow", occasion: "memorial", adventure: "by-your-side",
    titles: ["After the Rain","Nach dem Regen","Après la pluie","Depois da chuva","Después de la lluvia"],
    premise: "Recall a rainy outing that ended in a rainbow reflected in a favorite puddle." },
  { id: "sunset", occasion: "memorial", adventure: "favorite-person",
    titles: ["One More Sunset","Unser Abendrot","Un soir au soleil couchant","Nosso pôr do sol","Nuestro atardecer"],
    premise: "Recall the pet settling into a familiar spot beside a loved one as the sun sets." },
  { id: "heart", occasion: "memorial", adventure: "letter",
    titles: ["A Pawprint on My Heart","Ein Pfotenabdruck im Herzen","Une patte sur mon cœur","Patinhas no coração","Huellas en mi corazón"],
    premise: "Honor a small daily ritual with a tender memory and a paw print in soft clay." },
  { id: "home", occasion: "adoption", adventure: "found-me",
    titles: ["The Day We Met","Als wir uns trafen","Le jour de notre rencontre","O dia em que nos conhecemos","El día que nos conocimos"],
    premise: "See a first meeting through the pet’s eyes and end at the first sign of trust." },
  { id: "key", occasion: "adoption", adventure: "first-adventure",
    titles: ["The Key to Our Home","Der Schlüssel zum Glück","La clé de la maison","A chave de casa","La llave de casa"],
    premise: "A little key jingles at the new door. The pet steps in and finds a welcoming corner." },
  { id: "ball", occasion: "adoption", adventure: "my-eyes",
    titles: ["Our First Game","Unser erstes Spiel","Notre premier jeu","Nossa primeira brincadeira","Nuestro primer juego"],
    premise: "A ball rolls between two shy new friends. The pet rolls it back." },
  { id: "map", occasion: "adoption", adventure: "world",
    titles: ["The Way Home","Der Weg nach Hause","Le chemin de la maison","O caminho de casa","El camino a casa"],
    premise: "On the anniversary of adoption the pet retraces the route home with a familiar sound as a guide." },
  { id: "ribbon", occasion: "adoption", adventure: "found-me",
    titles: ["My First Collar","Mein erstes Halsband","Mon premier collier","Minha primeira coleira","Mi primer collar"],
    premise: "A new collar tag jingles. The pet learns that its new name means someone is calling it home." },
  { id: "sun", occasion: "adoption", adventure: "favorite-person",
    titles: ["The First Morning","Der erste Morgen","Le premier matin","A primeira manhã","La primera mañana"],
    premise: "Sunlight reveals a new home. After exploring, the pet settles beside a familiar person." },
  { id: "letter", occasion: "everyday", adventure: "talk",
    titles: ["If I Could Talk","Wenn ich sprechen könnte","Si je pouvais parler","Se eu pudesse falar","Si pudiera hablar"],
    premise: "A handwritten note from a pet reveals the true meaning of a daily gesture." },
  { id: "duck", occasion: "everyday", adventure: "first-adventure",
    titles: ["The Lost Duckling","Das verirrte Entlein","Le caneton perdu","O patinho perdido","El patito perdido"],
    premise: "A tiny squeak interrupts a walk. The pet leads a lost duckling back to its pond." },
  { id: "kite", occasion: "everyday", adventure: "favorite-person",
    titles: ["A Kite for Two","Ein Drachen für zwei","Un cerf-volant pour deux","Uma pipa para dois","Una cometa para dos"],
    premise: "A kite climbs out of reach. The pet catches the loose tail and brings it back to a friend." },
  { id: "bubble", occasion: "everyday", adventure: "my-eyes",
    titles: ["A World of Bubbles","Ein Meer aus Seifenblasen","Un monde de bulles","Um mundo de bolhas","Un mundo de burbujas"],
    premise: "A pet discovers its reflection in a bubble and turns a bath into a game." },
  { id: "leaf", occasion: "everyday", adventure: "secret-life",
    titles: ["The Dancing Leaf","Das tanzende Blatt","La feuille qui danse","A folha dançante","La hoja bailarina"],
    premise: "A swirling leaf seems to dance to the pet’s every move and leads a playful chase." },
  { id: "bone", occasion: "everyday", adventure: "secret-life",
    titles: ["The Missing Toy","Das verschwundene Spielzeug","Le jouet disparu","O brinquedo perdido","El juguete perdido"],
    premise: "The pet becomes a detective and discovers its favorite toy under a cushion." },
  { id: "pumpkin", occasion: "halloween", adventure: "secret-life",
    titles: ["The Pumpkin Mystery","Das Kürbisrätsel","Le mystère de la citrouille","O mistério da abóbora","El misterio de la calabaza"],
    premise: "A smiling pumpkin rolls away on Halloween. The pet tracks it to a family of hedgehogs." },
  { id: "ghost", occasion: "halloween", adventure: "first-adventure",
    titles: ["A Friendly Ghost","Ein freundlicher Geist","Un fantôme amical","Um fantasma amigo","Un fantasma amistoso"],
    premise: "The pet follows a timid little ghost through the moonlit garden to find its lost friends." },
  { id: "witch", occasion: "halloween", adventure: "royal",
    titles: ["The Magic Hat","Der Zauberhut","Le chapeau magique","O chapéu mágico","El sombrero mágico"],
    premise: "A pointy Halloween hat makes everything float until the pet sneezes the spell away." },
  { id: "bat", occasion: "halloween", adventure: "superhero",
    titles: ["The Shy Little Bat","Die schüchterne Fledermaus","La chauve-souris timide","O morceguinho tímido","El murciélago tímido"],
    premise: "A tiny bat is afraid of the dark. A brave pet helps it glide home under the moon." },
  { id: "moon", occasion: "halloween", adventure: "world",
    titles: ["Midnight Paws","Pfoten um Mitternacht","Pattes de minuit","Patinhas à meia-noite","Patitas de medianoche"],
    premise: "A moonbeam draws a secret path to a Halloween costume parade." },
  { id: "lantern", occasion: "halloween", adventure: "golden-butterfly",
    titles: ["The Lost Lantern","Die verlorene Laterne","La lanterne perdue","A lanterna perdida","El farol perdido"],
    premise: "A flickering lantern needs help finding its way through a maze of pumpkins." },
  { id: "rocket", occasion: "other", adventure: "space-explorer",
    titles: ["Rocket Paws","Raketenpfoten","Mission spatiale","Patinhas no espaço","Patitas en el espacio"],
    premise: "An explorer follows a starlit trail to repair a stranded rocket and waves goodbye." },
  { id: "treasure", occasion: "other", adventure: "pirate-treasure",
    titles: ["The Secret Treasure","Der geheime Schatz","Le trésor secret","O tesouro secreto","El tesoro escondido"],
    premise: "The pet follows clues to a treasure chest that contains a favorite toy." },
  { id: "cape", occasion: "other", adventure: "superhero",
    titles: ["The Tiny Hero","Der kleine Held","Le petit héros","O pequeno herói","Un pequeño héroe"],
    premise: "A gust of wind steals a superhero cape. The pet saves the day using an everyday habit." },
  { id: "crown", occasion: "other", adventure: "royal",
    titles: ["A Crown for a Day","Ein Tag mit Krone","La couronne d’un jour","Uma coroa por um dia","Una corona por un día"],
    premise: "A pet rules the living room and discovers that sharing the throne is better than ruling alone." },
  { id: "boat", occasion: "other", adventure: "world",
    titles: ["Across the Waves","Über die Wellen","Au fil des vagues","Entre as ondas","Entre las olas"],
    premise: "A paper boat sails out of reach. The pet races along the shore to recover it." },
  { id: "snow", occasion: "other", adventure: "my-eyes",
    titles: ["The First Snow","Der erste Schnee","La première neige","A primeira neve","La primera nevada"],
    premise: "The pet investigates tiny paw prints in fresh snow and discovers a new playmate." },
] as const satisfies readonly Concept[];
// Only these stories have an edited, species-specific film on the main shelf.
// The earlier IDs remain valid for saved projects, paid orders and additional films.
export const premieres = [
  { id: "one-more", species: "dog", occasion: "everyday", adventure: "first-adventure", portrait: false,
    titles: ["One More Throw","Noch ein Wurf","Un dernier lancer","Só mais uma vez","Otro lanzamiento","Un lanzamiento más"],
    premise: "A dog spots a red flying disc too late. For a second throw, the dog waits for the blue disc, leaps, catches it and carries it proudly across the sunny clearing." },
  { id: "pinkie-promise", species: "dog", occasion: "memorial", adventure: "by-your-side", portrait: false,
    titles: ["A Promise at the Creek","Ein Versprechen am Bach","Une promesse au ruisseau","Uma promessa no riacho","Una promesa en el río","Una promesa en el arroyo"],
    premise: "A familiar game by a shallow creek. A dog follows a person's tennis ball, splashes after the throw, retrieves it and gives a paw to seal a promise to play again." },
  { id: "last-treat", species: "dog", occasion: "celebration", adventure: "human-birthday", portrait: true,
    titles: ["The Hardest Trick","Der schwerste Trick","Le tour le plus difficile","O truque mais difícil","El truco más difícil"],
    premise: "At a birthday table, the dog in the spotlight has one difficult trick to perform. Ignore a cake, wait while a friend takes a turn, resist one last temptation, then take the earned treat gently from a hand." },
  { id: "firefly", species: "cat", occasion: "memorial", adventure: "golden-butterfly", portrait: false,
    titles: ["The Little Lantern","Das kleine Licht","La petite lanterne","A pequena lanterna","La lucecita"],
    premise: "At dusk in a grassy garden, a ginger kitten finds a lonely, glowing firefly. The kitten shelters the light between its paws, lets it take flight, and watches as its family lights up the grass." },
  { id: "bell", species: "cat", occasion: "celebration", adventure: "favorite-person", portrait: false,
    titles: ["The Garden Bells","Glöckchen im Garten","Les clochettes du jardin","Os sinos do jardim","Las campanillas del jardín"],
    premise: "A curious kitten wants to touch the highest red bell-shaped flower. It bounces out of reach. The kitten finds the stem, pulls it down and makes the whole branch of flowers dance." },
  { id: "swing", species: "cat", occasion: "everyday", adventure: "first-adventure", portrait: true,
    titles: ["The Hallway Champion","Der Flur-Champion","Le champion du couloir","O campeão do corredor","El campeón del pasillo"],
    premise: "In a hallway, a kitten takes on a swinging cardboard tube on a ribbon. The first jump misses. The kitten studies the swing, creeps forward, catches it in both paws and lets it go. The tube swings back for a playful rematch." },
] as const satisfies readonly (Concept & { species: "dog" | "cat"; portrait: boolean })[];

export type Premiere = (typeof premieres)[number];
export const films = [...additionalFilms, ...premieres] as const;

export function featuredFilms(species: Premiere["species"], occasion: GiftDetails["occasion"]) {
  const slate = premieres.filter(f => f.species === species);
  const theme = occasion === "adoption" && species === "dog" ? "memorial"
    : occasion === "halloween" ? (species === "dog" ? "celebration" : "memorial") : occasion;
  const lead = slate.find(f => f.occasion === theme) ?? slate.find(f => f.occasion === "everyday")!;
  return [lead, ...slate.filter(f => f !== lead)];
}

export function fitsPet(film: FilmConcept, species: Premiere["species"]) {
  return !("species" in film) || film.species === species;
}

export type FilmConcept = (typeof films)[number];
export type ConceptId = FilmConcept["id"];
export function findFilm(id?: string) { return films.find(film => film.id === id); }
export function filmTitle(locale: Locale, film: FilmConcept) { return translated(locale, film.titles); }
export function occasionFilms(occasion: GiftDetails["occasion"]) {
  return additionalFilms.filter(film => film.occasion === occasion);
}
