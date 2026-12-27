import { translated, type Translations, type Locale } from "./core";
import { themeName } from "./messages";
import { isGiftStory, type Adventure, type MovieProfile } from "./movie";

const words = {
  "found-me": ["The Day You Found Me","Als du mich gefunden hast","Le jour où tu m’as trouvé","O dia em que você me encontrou","El día que me encontraste"],
  "golden-butterfly": ["The Golden Butterfly","Der goldene Schmetterling","Le papillon doré","A borboleta dourada","La mariposa dorada"],
  "human-birthday": ["Happy Birthday, Human","Alles Gute zum Geburtstag, mein Mensch","Joyeux anniversaire, mon humain","Feliz aniversário, humano","Feliz cumpleaños, humano"],
  "favorite-person": ["My Favorite Person","Mein Lieblingsmensch","Ma personne préférée","Minha pessoa favorita","Mi persona favorita"],
  "first-adventure": ["Our First Adventure","Unser erstes Abenteuer","Notre première aventure","Nossa primeira aventura","Nuestra primera aventura"],
  talk: ["If I Could Talk","Wenn ich sprechen könnte","Si je pouvais parler","Se eu pudesse falar","Si pudiera hablar"],
  "my-eyes": ["The World Through My Eyes","Die Welt durch meine Augen","Le monde à travers mes yeux","O mundo pelos meus olhos","El mundo a través de mis ojos"],
  "by-your-side": ["Forever By Your Side","Für immer an deiner Seite","Pour toujours à tes côtés","Para sempre ao seu lado","Siempre a tu lado"],
  story: ["Story movie","Abenteuerfilm","Film narratif","Filme com história","Película con historia"],
  choose: ["Choose your adventure","Wähle dein Abenteuer","Choisis ton aventure","Escolha sua aventura","Elige tu aventura"],
  classic: ["Simple movement","Einfache Bewegung","Mouvement simple","Movimento simples","Movimiento sencillo"],
  real: ["Cinematic realism","Realistischer Kinolook","Réalisme cinématographique","Realismo cinematográfico","Realismo cinematográfico"],
  toy: ["Favorite toy","Lieblingsspielzeug","Jouet préféré","Brinquedo favorito","Juguete favorito"],
  owner: ["Your first name","Dein Vorname","Ton prénom","Seu primeiro nome","Tu nombre"],
  voice: ["AI narration","KI-Erzählstimme","Narration par IA","Narração por IA","Narración por IA"],
  warm: ["Warm female voice","Warme Frauenstimme","Voix féminine chaleureuse","Voz feminina acolhedora","Voz femenina cálida"],
  deep: ["Deep male voice","Tiefe Männerstimme","Voix masculine grave","Voz masculina grave","Voz masculina grave"],
  off: ["No narration","Ohne Erzählstimme","Sans narration","Sem narração","Sin narración"],
  subtitles: ["Include subtitles in the MP4","Untertitel im MP4 anzeigen","Incruster les sous-titres dans le MP4","Incluir legendas no MP4","Incluir subtítulos en el MP4"],
  prompt: ["Story prompt","Idee für die Geschichte","Idée d’histoire","Ideia para a história","Idea para la historia"],
  promptOnly: ["Use prompt only","Nur meine Idee verwenden","Utiliser mon idée seule","Usar só a minha ideia","Usar solo mi idea"],
  promptHelp: ["Write at least {min} characters or choose an adventure below.",
    "Schreib mindestens {min} Zeichen oder wähle unten ein Abenteuer.",
    "Écris au moins {min} caractères ou choisis une aventure ci-dessous.",
    "Escreva pelo menos {min} caracteres ou escolha uma aventura abaixo.",
    "Escribe al menos {min} caracteres o elige una aventura abajo.", "Escribe al menos {min} caracteres o elige una de las aventuras."],
  promptReady: ["Your prompt sets the plot. You can also add an adventure below.",
    "Deine Idee bestimmt die Handlung. Unten kannst du zusätzlich ein Abenteuer wählen.",
    "Ton idée guide le récit. Tu peux aussi choisir une aventure ci-dessous.",
    "Sua ideia define a história. Se quiser, escolha também uma aventura abaixo.",
    "Tu idea guía la historia. Si quieres, también puedes elegir una aventura abajo."],
  promptExtra: ["Your idea will be woven into the selected adventure.",
    "Deine Idee fließt in das gewählte Abenteuer ein.",
    "Ton idée sera intégrée à l’aventure choisie.",
    "Sua ideia vai fazer parte da aventura escolhida.",
    "Tu idea formará parte de la aventura elegida."],
  promptExample: ["Milo finds a lost duckling by a pond, slows down and leads it back to its mother.",
    "Milo entdeckt ein verirrtes Entenküken am Teich, wird langsamer und führt es zurück zu seiner Mutter.",
    "Milo trouve un caneton égaré au bord de l’étang, ralentit et le ramène à sa maman.",
    "Milo encontra um patinho perdido à beira do lago, diminui o passo e o leva de volta à mãe.",
    "Milo encuentra un patito perdido junto al estanque, baja el paso y lo guía hasta su mamá.",
    "Milo encuentra un patito perdido junto al estanque, reduce el paso y lo acompaña hasta su madre."],
  shared: ["Your movie follows the same adventure, with the title and artwork from your comic. The book is created first.",
    "Dein Film erzählt dieselbe Geschichte mit Titel und Bildern aus deinem Comic. Das Buch entsteht zuerst.",
    "Le film reprend l’histoire, le titre et les illustrations de ta BD. Le livre est créé en premier.",
    "O filme usa a história, o título e as ilustrações do seu quadrinho. O livro é criado primeiro.",
    "La película usa la historia, el título y las ilustraciones de tu cómic. Primero se crea el libro."],
  waiting: ["Your comic is still in production. Come back when it’s ready to turn its pages into a movie.",
    "Dein Comic entsteht gerade. Sobald er fertig ist, kannst du ihn verfilmen.",
    "Ta BD est en cours de création. Reviens quand elle sera prête pour en faire un film.",
    "Seu quadrinho está em produção. Volte quando estiver pronto para criar o filme.",
    "Tu cómic está en proceso. Vuelve cuando esté listo para crear la película."],
  superhero: ["Secret superhero","Geheime Superkraft","Super-héros secret","Herói secreto","Héroe secreto"],
  birthday: ["Birthday surprise","Geburtstagsfest","La surprise","Festa surpresa","Fiesta sorpresa"],
  "secret-life": ["A secret life","Doppelleben","Une double vie","Vida secreta","Una vida secreta"],
  royal: ["Ruler of the house","Ein Königreich zu Hause","Le royaume du salon","O trono da casa","El reino de la casa"],
  world: ["Around the world","Einmal um die Welt","Le tour du monde","A volta ao mundo","La vuelta al mundo"],
  letter: ["A letter from your pet","Ein Brief von deinem Tier","Une lettre de ton animal","Uma carta do seu pet","Una carta de tu mascota"],
  original: ["Your own story","Deine eigene Geschichte","Ton histoire","Sua própria história","Tu propia historia"],
  end: ["The end","Ende","Fin","Fim","Fin"],
  poster: ["Your movie concept","Deine Filmidee","Ton projet de film","Sua ideia de filme","Tu idea de película", "Tu idea para la película"],
  credit: ["AI voice","KI-Stimme","Voix IA","Voz de IA","Voz de IA", "Narración por IA"],
  saved: ["Your movie will use the art style you approve for the comic.", "Der Film übernimmt den gewählten Comicstil.", "Le film reprend le style choisi pour la BD.", "O filme usa o estilo escolhido para o gibi.", "La película usa el estilo que elijas para el cómic."],
  format: ["Movie type","Filmtyp","Type de film","Tipo de filme","Tipo de película"],
  browser: ["For movie export, use a recent browser with H.264 and AAC encoding, such as Chrome on desktop.",
    "Nutze für den Filmexport einen aktuellen Browser mit H.264- und AAC-Kodierung, z. B. Chrome am Computer.",
    "Pour exporter le film, utilise un navigateur récent avec encodage H.264 et AAC, comme Chrome sur ordinateur.",
    "Para exportar o filme, use um navegador recente com codificação H.264 e AAC, como o Chrome no computador.",
    "Para exportar usa un navegador reciente con codificación H.264 y AAC, como Chrome en una computadora.", "Para exportar la película, usa un navegador actualizado con H.264 y AAC, como Chrome en un ordenador."],
} satisfies Record<string, Translations>;

export function movieWord(locale: Locale, key: keyof typeof words) {
  return translated(locale, words[key]);
}
export function adventureName(locale: Locale, key: Adventure) {
  // A queued movie must keep the title its buyer chose.
  if (key === "heaven") return translated(locale, ["A Letter From Heaven","Ein Brief aus dem Himmel","Une lettre du ciel","Uma carta do céu","Una carta desde el cielo"]);
  return isGiftStory(key) || key === "world" || key === "letter" || key === "royal" || key === "original" || key === "superhero" || key === "birthday" || key === "secret-life"
    ? movieWord(locale, key) : themeName(locale, key);
}
import { filmTitle, findFilm } from "./occasion-films";

export function movieTitle(profile: MovieProfile) {
  const film = findFilm(profile.concept);
  if (film) return filmTitle(profile.locale, film);
  const cast = [profile.name.trim(), ...(profile.companions ?? []).map(pet => pet.name)].filter(Boolean);
  return [cast.join(", "), adventureName(profile.locale, profile.adventure)].filter(Boolean).join(" · ");
}

const synopses: Record<Exclude<Adventure, "original" | "heaven">, Translations> = {
  "found-me": ["A shy hello becomes a place called home.","Aus einem schüchternen Hallo wird ein Zuhause.","Un bonjour timide, puis le bonheur d’être chez soi.","Um oi tímido vira um lar.","Un saludo tímido se convierte en un hogar."],
  "golden-butterfly": ["A golden butterfly leads your pet to a garden that blooms with every paw print.","Ein goldener Schmetterling zeigt deinem Tier einen Garten, der mit jedem Pfotenschritt aufblüht.","Un papillon doré guide ton animal vers un jardin qui fleurit à chaque pas.","Uma borboleta dourada guia seu pet até um jardim que floresce a cada pegada.","Una mariposa dorada guía a tu mascota a un jardín que florece con cada huellita."],
  "human-birthday": ["A secret birthday plan, complete with paw prints.","Ein geheimer Geburtstagsplan mit Pfotenabdrücken.","Un anniversaire surprise et des traces de pattes.","Uma surpresa de aniversário com marcas de patinhas.","Una sorpresa de cumpleaños con huellitas."],
  "favorite-person": ["A small daily ritual becomes a thank-you.","Ein kleines Ritual wird zum Dankeschön.","Un petit rituel devient un merci.","Um pequeno ritual vira um gesto de gratidão.","Un pequeño ritual se convierte en un agradecimiento."],
  "first-adventure": ["Two new friends brave a big first together.","Zwei neue Freunde wagen gemeinsam etwas Neues.","Deux amis relèvent leur premier défi ensemble.","Dois amigos encaram o primeiro desafio juntos.","Dos amigos superan juntos su primer reto."],
  talk: ["The words behind a familiar look, at last.","Was dieser vertraute Blick wirklich sagt.","Ce que dit enfin ce regard familier.","O que aquele olhar sempre quis dizer.","Lo que siempre quiso decir esa mirada."],
  "my-eyes": ["An ordinary day becomes a world of scents and sounds.","Ein Alltag voller Gerüche und Geräusche.","Une journée pleine de sons et de parfums.","Um dia cheio de cheiros e sons.","Un día lleno de aromas y sonidos."],
  "by-your-side": ["Through changing seasons, one constant companion.","Die Jahreszeiten wechseln, die Freundschaft bleibt.","Les saisons passent, la tendresse reste.","As estações mudam, a amizade fica.","Las estaciones cambian, la amistad permanece."],
  superhero: ["A tiny act of courage saves the neighborhood.","Eine kleine Mutprobe rettet das Viertel.","Un petit geste de courage sauve le quartier.","Um pequeno ato de coragem salva o bairro.","Un pequeño gesto de valor salva al barrio."],
  "secret-life": ["A familiar habit gives away a double life.","Eine Gewohnheit verrät ein Doppelleben.","Une petite manie révèle une double vie.","Uma mania revela uma vida dupla.","Una costumbre revela una doble vida."],
  birthday: ["One little slip nearly spoils a surprise party.","Fast fliegt die Überraschungsparty auf.","Une gaffe menace la fête surprise.","Um deslize quase estraga a festa surpresa.","Un despiste casi arruina la fiesta sorpresa."],
  "space-explorer": ["A signal from a distant planet leads to a new friend.","Ein Signal aus dem All führt zu einem neuen Freund.","Un signal venu de loin mène à une belle amitié.","Um sinal de outro planeta leva a uma nova amizade.","Una señal de otro planeta lleva a una nueva amistad."],
  "pirate-treasure": ["The last clue hides on a sunlit island.","Der letzte Hinweis wartet auf einer sonnigen Insel.","Le dernier indice se cache sur une île ensoleillée.","A última pista está numa ilha ensolarada.","La última pista se esconde en una isla soleada."],
  "the-day-i-found-you": ["Your first meeting, through your pet’s eyes.","Euer erstes Treffen aus der Sicht deines Tieres.","Votre rencontre vue par ton animal.","O primeiro encontro pelos olhos do seu pet.","Su primer encuentro a través de sus ojos."],
  royal: ["Who gets to sit on the softest throne?","Wer darf auf den weichsten Thron?","Qui aura le trône le plus douillet ?","Quem vai ficar com o trono mais macio?","¿Quién se quedará con el trono más cómodo?"],
  world: ["Three stops, three clues and a surprise back home.","Drei Orte, drei Hinweise und eine Überraschung zu Hause.","Trois escales, trois indices et une surprise à la maison.","Três paradas, três pistas e uma surpresa em casa.","Tres destinos, tres pistas y una sorpresa en casa."],
  letter: ["The little everyday things your pet would thank you for.","Wofür dir dein Tier jeden Tag danken würde.","Ces petits gestes pour lesquels ton animal te remercierait.","As pequenas coisas que seu pet agradeceria.","Las pequeñas cosas que tu mascota te agradecería."],
};
const liveSynopses: Partial<Record<Adventure, Translations>> = {
  "golden-butterfly": ["A butterfly caught between two stems needs a gentle paw.", "Ein Schmetterling steckt zwischen zwei Halmen fest. Eine sanfte Pfote hilft.", "Un papillon pris entre deux tiges attend un petit coup de patte.", "Uma borboleta presa entre dois galhos precisa de uma patinha amiga.", "Una mariposa atrapada entre dos tallos necesita una patita amiga."],
  "by-your-side": ["A favorite toy brings two old friends closer.", "Ein Lieblingsspielzeug bringt zwei alte Freunde zusammen.", "Un jouet préféré rapproche deux vieux amis.", "Um brinquedo querido aproxima dois velhos amigos.", "Un juguete favorito acerca a dos viejos amigos."],
  "space-explorer": ["A little toy rocket is missing a passenger.", "Einer kleinen Spielzeugrakete fehlt ein Passagier.", "Il manque un passager à la fusée miniature.", "Falta um passageiro no foguete de brinquedo.", "Al cohete de juguete le falta un pasajero."],
  world: ["A tiny globe rolls past a hidden treasure.", "Ein kleiner Globus rollt an einem versteckten Schatz vorbei.", "Un petit globe roule près d’un trésor caché.", "Um pequeno globo rola perto de um tesouro escondido.", "Un pequeño globo terráqueo rueda junto a un tesoro escondido."],
};
export function synopsis(profile: MovieProfile) {
  const { adventure, idea, locale, style } = profile;
  if (idea.trim() || adventure === "original" || adventure === "heaven") return idea.trim();
  const live = style === "realistic" && liveSynopses[adventure];
  return translated(locale, live || synopses[adventure]);
}
