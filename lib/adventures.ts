import { regionalCopy, type ActiveTheme } from "./core";

export type Adventure = { title: string; sample: string; body: string; alt: string };

export const adventures = regionalCopy<Record<ActiveTheme, Adventure>>({
  en: {
    superhero: { title: "My Pet Is a Superhero", sample: "Captain Corgi Saves the Day", body: "Your pet puts on a cape and becomes the neighborhood’s smallest, bravest hero.", alt: "Colorful sample comic artwork of a pet superhero" },
    "secret-life": { title: "The Secret Life of My Pet", sample: "The Great Snack Heist", body: "Find out what your little troublemaker gets up to while the house is empty.", alt: "Sample illustration of a pet on a secret mission at home" },
    "birthday": { title: "Birthday Adventure", sample: "Bailey’s Big Surprise", body: "Your pet plans a surprise party. Can they keep it a secret when the doorbell rings?", alt: "Golden retriever in a party hat with a birthday cake" },
    "space-explorer": { title: "Space Explorer", sample: "Luna’s Lucky Star", body: "A tiny signal reaches your pet from a faraway planet. Time to put those ears to work.", alt: "Tabby astronaut reaching for a star above a purple planet" },
    "pirate-treasure": { title: "Pirate Treasure", sample: "Captain Pip’s Map", body: "Your pet sails for a hidden island with a map, a hunch and a nose for treasure.", alt: "Ginger cat captain holding a treasure map by a sailing ship" },
    "the-day-i-found-you": { title: "The Day I Found You", sample: "Scout’s First Hello", body: "Tell the story of how you met, from the other end of the leash or the sunny side of the windowsill.", alt: "Collie puppy lifting a paw to meet a new friend by the garden gate" },
  },
  de: {
    superhero: { title: "Mein Tier hat Superkräfte", sample: "Captain Corgi rettet den Tag", body: "Mit einem Umhang und einer großen Portion Mut rettet dein Tier die Nachbarschaft.", alt: "Farbenfrohe Comiczeichnung eines tierischen Superhelden" },
    "secret-life": { title: "Das geheime Leben meines Tiers", sample: "Der große Leckerli-Coup", body: "Was macht dein kleiner Wirbelwind eigentlich, wenn niemand zu Hause ist?", alt: "Beispielillustration eines Haustiers auf geheimer Mission zu Hause" },
    "birthday": { title: "Geburtstagsabenteuer", sample: "Baileys große Feier", body: "Dein Tier plant eine Überraschungsparty. Ob es das Geheimnis bewahren kann, wenn es klingelt?", alt: "Golden Retriever mit Partyhut und Geburtstagstorte" },
    "space-explorer": { title: "Auf ins Weltall", sample: "Lunas Glücksstern", body: "Ein leises Signal von einem fernen Planeten erreicht dein Tier. Jetzt heißt es Ohren spitzen!", alt: "Getigerte Katze im Raumanzug greift nach einem Stern" },
    "pirate-treasure": { title: "Der Piratenschatz", sample: "Kapitän Pips Karte", body: "Mit einer alten Karte und einer feinen Nase segelt dein Tier zu einer verborgenen Schatzinsel.", alt: "Roter Kater mit Piratenhut und Schatzkarte am Strand" },
    "the-day-i-found-you": { title: "Als ich dich fand", sample: "Scouts erstes Hallo", body: "Wie habt ihr euch kennengelernt? Dein Tier erzählt von eurem ersten Blick und den kleinen Dingen, die euch heute verbinden.", alt: "Colliewelpe hebt am Gartentor die Pfote zur Begrüßung" },
  },
  fr: {
    superhero: { title: "Mon animal a des super-pouvoirs", sample: "Capitaine Corgi à la rescousse", body: "Avec une cape et beaucoup de courage, votre compagnon vient en aide à tout le quartier.", alt: "Illustration colorée d’un animal en super-héros" },
    "secret-life": { title: "La vie secrète de mon animal", sample: "Le Casse des croquettes", body: "Que fait votre petit filou quand la maison est vide ? L’enquête commence.", alt: "Exemple d’illustration d’un animal en mission secrète dans une maison" },
    "birthday": { title: "Un anniversaire surprise", sample: "La fête de Bailey", body: "Votre compagnon prépare une fête en secret. Saura-t-il rester discret quand on sonnera à la porte ?", alt: "Golden retriever coiffé d’un chapeau de fête devant un gâteau" },
    "space-explorer": { title: "En route pour l’espace", sample: "L’étoile de Luna", body: "Un signal venu d’une planète lointaine fait dresser les oreilles de votre compagnon. Qui l’appelle ?", alt: "Chaton tigré en combinaison spatiale tendant la patte vers une étoile" },
    "pirate-treasure": { title: "Le trésor des pirates", sample: "La carte de Pip", body: "Une vieille carte, un peu de flair et voilà votre animal en mer, en quête d’une île au trésor.", alt: "Chat roux en pirate avec une carte au trésor et un voilier" },
    "the-day-i-found-you": { title: "Le jour de notre rencontre", sample: "Le bonjour de Scout", body: "Racontez votre premier regard et vos petits rituels d’aujourd’hui à travers les yeux de votre compagnon.", alt: "Chiot noir et blanc levant la patte devant le portail du jardin" },
  },
  "pt-br": {
    superhero: { title: "Meu Pet é um Super-Herói", sample: "Capitão Corgi Salva o Dia", body: "Com uma capa e coragem de sobra, seu pet salva o dia na vizinhança.", alt: "Ilustração colorida em quadrinhos de um pet super-herói" },
    "secret-life": { title: "A Vida Secreta do Meu Pet", sample: "O Grande Roubo dos Petiscos", body: "Será que a casa fica mesmo em silêncio quando você sai? Seu pet tem outros planos.", alt: "Exemplo de ilustração de um pet em missão secreta dentro de casa" },
    "birthday": { title: "Aventura de aniversário", sample: "A festa de Bailey", body: "Seu pet prepara uma festa surpresa. Será que ele guarda o segredo quando toca a campainha?", alt: "Golden retriever de chapéu de festa diante do bolo de aniversário" },
    "space-explorer": { title: "Explorador espacial", sample: "A estrela de Luna", body: "Um sinal de um planeta distante faz seu pet levantar as orelhas. Quem será que está chamando?", alt: "Gatinha astronauta esticando a pata para alcançar uma estrela" },
    "pirate-treasure": { title: "Tesouro pirata", sample: "O mapa de Pip", body: "Com um mapa antigo e um ótimo faro, seu pet parte de navio em busca da ilha do tesouro.", alt: "Gato ruivo de chapéu de pirata com um mapa do tesouro na praia" },
    "the-day-i-found-you": { title: "O dia em que te encontrei", sample: "O primeiro oi de Scout", body: "Do primeiro olhar às pequenas manias que vocês compartilham, seu pet conta como vocês se conheceram.", alt: "Filhote de collie levantando a pata no portão do jardim" },
  },
  es: {
    superhero: { title: "Mi Mascota es un Superhéroe", sample: "Capitán Corgi al Rescate", body: "Una capa y mucho valor para salvar a los amigos de la colonia.", alt: "Ilustración colorida de una mascota con una capa de superhéroe" },
    "secret-life": { title: "La Vida Secreta de Mi Mascota", sample: "El Gran Robo de las Croquetas", body: "Descubre qué planea tu pequeño travieso cuando se queda solo en casa.", alt: "Ilustración de ejemplo de una mascota en una misión secreta en casa" },
    "birthday": { title: "Aventura de cumpleaños", sample: "La fiesta de Bailey", body: "Tu mascota prepara una fiesta sorpresa. ¿Podrá guardar el secreto cuando suene el timbre?", alt: "Golden retriever con gorrito de fiesta frente a un pastel de cumpleaños" },
    "space-explorer": { title: "Explorador espacial", sample: "La estrella de Luna", body: "Una señal de un planeta lejano hace que tu mascota levante las orejas. ¿Quién la está llamando?", alt: "Gatita astronauta que estira la pata para alcanzar una estrella" },
    "pirate-treasure": { title: "El tesoro pirata", sample: "El mapa de Pip", body: "Con un viejo mapa y un gran olfato, tu mascota se hace a la mar rumbo a la isla del tesoro.", alt: "Gato naranja con sombrero pirata y un mapa del tesoro junto al mar" },
    "the-day-i-found-you": { title: "El día que te encontré", sample: "El primer hola de Scout", body: "Tu mascota cuenta cómo se conocieron, desde aquella primera mirada hasta las costumbres que hoy comparten.", alt: "Cachorro de collie que levanta la pata junto a la puerta del jardín" },
  },
}, es => ({
  ...es,
  superhero: {
    ...es.superhero, title: "Mi mascota es un superhéroe", sample: "El capitán Corgi al rescate",
    body: "Una capa y mucho valor para echar una pata a los amigos del barrio.",
  },
  "secret-life": {
    ...es["secret-life"], title: "La vida secreta de mi mascota", sample: "El gran robo del pienso",
    body: "¿Qué trama tu mascota cuando se queda sola en casa?",
  },
  birthday: { ...es.birthday, alt: "Golden retriever con un gorro de fiesta frente a una tarta de cumpleaños" },
  "the-day-i-found-you": {
    ...es["the-day-i-found-you"], body: "Tu mascota cuenta cómo os conocisteis, desde la primera mirada hasta las pequeñas rutinas que compartís.",
  },
}));
