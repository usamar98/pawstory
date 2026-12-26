import { adventures } from "../adventures";
import { baseLocale, regionalCopy, type Locale } from "@/lib/core";

export const moviePath = (locale: Locale) => `/${locale}/pet-video-maker`;
export const sampleMovie = (locale: Locale) => `/video/milo-story-${baseLocale(locale)}.mp4`;
export const movieSocialImage = (locale: Locale) => `/art/video-${baseLocale(locale)}.jpg`;
export const sampleSeconds = 60;
export const samplePoster = "/art/milo-story.webp";
export const sampleDate = "2026-12-23T20:04:00Z";

type VideoPage = {
  title: string;
  description: string;
  headline: string;
  sampleTitle: string;
  shortCaption: string;
  pitch: string;
  cta: string;
  sample: string;
  soundOn: string;
  soundOff: string;
  sampleSummary: string;
  transcript: string;
  heading: string;
  ideas: [string, string][];
  questions: string;
  answers: [string, string][];
};

export const ideaThemes = ["superhero", "space-explorer", "the-day-i-found-you"] as const;
function storyIdeas(locale: Locale): VideoPage["ideas"] {
  return ideaThemes.map(theme => {
    const { title, body } = adventures[locale][theme];
    return [title, body];
  });
}

export const videoCopy = regionalCopy<VideoPage>({
  en: {
    title: "AI Pet Video Generator from a Dog or Cat Photo",
    description: "Create a personalized AI pet movie in 1080p with narration, subtitles and music. Choose 30 seconds for $19, one minute for $29 or two minutes for $49.",
    headline: "Give your pet a starring role",
    sampleTitle: "Milo’s slowest race",
    shortCaption: "Story movie · 1 min",
    pitch: "Turn your dog or cat’s photo into a personal story with narration, subtitles and music.",
    cta: "Make an AI video",
    sample: "Milo’s slowest race · 1 min",
    soundOn: "Hear the story", soundOff: "Mute sound",
    sampleSummary: "Milo, a corgi in a red bandana, helps a lost duckling find the pond. A one-minute AI story with English narration, subtitles and music.",
    transcript: "Milo always won the race across the meadow. Until one morning, he heard a tiny peep. A little duckling had lost its family. The pond? I know a shortcut! Off he flew, straight through the daisies. Past the oak. Over the hill. Milo glanced back. Where was that little peep? He raced all the way back to the start. His new friend had only made it three steps. So Milo made up a brand new race. One big paw. Two little feet. Side by side, they reached the pond. There was Mama! For once, Milo came last. And he loved it.",
    heading: "Which story suits your pet?",
    ideas: storyIdeas("en"),
    questions: "Making and saving your AI pet video",
    answers: [
      ["Can I use my own music?", "Choose Custom music and select an MP3, M4A or WAV up to 25 MB and 10 minutes. Set the start and volume. Short selections repeat. You can change the music on a finished video without generating the scenes again."],
      ["How can I animate a photo of my dog or cat?", "Upload a JPG, PNG or WebP up to 25 MB. Write a prompt, pick an adventure, or combine both. Choose a narrator, subtitles and music. Review your idea before paying."],
      ["What does the AI change?", "AI brings your photos and story to life in six scenes per minute. Each pet’s appearance and movement can vary."],
      ["Can I download the video?", "Yes. Open the video maker from your order within 24 hours of starting. Save an MP4 with music or choose silence. Use the original browser for your custom audio."],
      ["Which video lengths are included?", "Choose Mini (30 seconds) or Standard (one minute) for one pet. Premium includes two minutes for up to five pets. All movies are 1080p MP4s. Daily limits apply."],
      ["Where does my photo go?", "We send the photo or artwork to fal. OpenAI adapts story details and fal creates the optional AI voice. Custom music stays on your device."],
    ],
  },
  de: {
    title: "KI-Tiervideo aus einem Hunde- oder Katzenfoto erstellen",
    description: "Erstelle einen persönlichen KI-Tierfilm in 1080p mit Erzählstimme, Untertiteln und Musik. 30 Sekunden für 19 USD, eine Minute für 29 USD oder zwei Minuten für 49 USD.",
    headline: "Dein Tier spielt die Hauptrolle",
    sampleTitle: "Milos langsamstes Rennen",
    shortCaption: "Kurzfilm · 1 Min.",
    pitch: "Aus einem Foto deines Hundes oder deiner Katze wird eine persönliche Geschichte mit Erzählstimme, Untertiteln und Musik.",
    cta: "KI-Video erstellen",
    sample: "Milos langsamstes Rennen · 1 Min.",
    soundOn: "Geschichte hören", soundOff: "Ton aus",
    sampleSummary: "Milo, ein Corgi mit rotem Halstuch, hilft einem verirrten Entenküken zurück zum Teich. Ein einminütiger KI-Film mit deutscher Erzählstimme, Untertiteln und Musik.",
    transcript: "Milo war der Schnellste auf der Wiese. Bis er eines Morgens ein leises Piepsen hörte. Ein Entenküken hatte seine Familie verloren. Zum Teich? Ich kenne eine Abkürzung! Schon sauste er durch die Gänseblümchen. An der Eiche vorbei, über den Hügel. Milo sah sich um. Wo war das Piepsen geblieben? So schnell er konnte, lief er zurück zum Start. Sein kleiner Freund war erst drei Schritte weit gekommen. Da dachte sich Milo ein neues Rennen aus. Eine große Pfote. Zwei kleine Füße. Seite an Seite kamen sie zum Teich. Da war die Entenmama! Zum ersten Mal war Milo Letzter. Und er strahlte.",
    heading: "Welche Geschichte passt zu deinem Tier?",
    ideas: storyIdeas("de"),
    questions: "Dein KI-Tiervideo erstellen und speichern",
    answers: [
      ["Kann ich eigene Musik verwenden?", "Wähle „Eigene Musik“ und eine MP3-, M4A- oder WAV-Datei bis 25 MB und 10 Minuten. Stelle Start und Lautstärke ein. Kurze Ausschnitte wiederholen sich. Auch im fertigen Video kannst du die Musik wechseln, ohne Szenen neu zu erstellen."],
      ["Wie animiere ich ein Hunde- oder Katzenfoto?", "Lade ein JPG, PNG oder WebP bis 25 MB hoch. Beschreibe deine Idee, wähle ein Abenteuer oder kombiniere beides. Prüfe Stimme, Untertitel und Musik vor der Zahlung."],
      ["Was verändert die KI?", "Die KI macht aus deinen Fotos und deiner Geschichte sechs Szenen pro Minute. Aussehen und Bewegungen können variieren."],
      ["Kann ich das Video herunterladen?", "Ja. Öffne innerhalb von 24 Stunden nach dem Start das Videostudio in deiner Bestellung. Speichere die MP4 mit oder ohne Musik. Nutze für eigene Musik denselben Browser."],
      ["Welche Videolängen sind enthalten?", "Für ein Tier gibt es Mini (30 Sekunden) und Standard (eine Minute). Mit Premium erhältst du zwei Minuten für bis zu fünf Tiere. Alle Filme erhältst du als MP4 in 1080p. Es gelten Tageslimits."],
      ["Was passiert mit meinem Foto?", "Foto oder Bilder gehen an fal. OpenAI bearbeitet die Geschichte, fal erzeugt die optionale KI-Stimme. Eigene Musik bleibt auf deinem Gerät."],
    ],
  },
  fr: {
    title: "Générateur de vidéos IA pour chien ou chat à partir d’une photo",
    description: "Créez un film personnalisé en 1080p avec narration IA, sous-titres et musique. 30 secondes à 19 USD, une minute à 29 USD ou deux minutes à 49 USD.",
    headline: "Votre animal joue le premier rôle",
    sampleTitle: "La course la plus lente de Milo",
    shortCaption: "Court métrage · 1 min",
    pitch: "Une photo de votre chien ou de votre chat devient une histoire personnalisée avec narration, sous-titres et musique.",
    cta: "Créer ma vidéo IA",
    sample: "La course la plus lente de Milo · 1 min",
    soundOn: "Écouter l’histoire", soundOff: "Couper le son",
    sampleSummary: "Milo, un corgi au foulard rouge, aide un caneton perdu à retrouver la mare. Un film d’une minute créé avec l’IA, avec narration en français, sous-titres et musique.",
    transcript: "Dans le pré, Milo gagnait toutes les courses. Mais un matin, il entendit un tout petit cri. Un petit caneton avait perdu sa famille. La mare ? Je connais un raccourci ! Et le voilà parti à travers les marguerites. Il longea le chêne et franchit la colline. Milo se retourna. Et le petit cri ? Il repartit en courant jusqu’au départ. Son nouvel ami n’avait fait que trois pas. Alors Milo inventa une nouvelle course. Une grosse patte. Deux petits pieds. Côte à côte, ils arrivèrent à la mare. Maman était là ! Pour une fois, Milo arriva dernier. Quel bonheur !",
    heading: "Quel récit pour votre animal ?",
    ideas: storyIdeas("fr"),
    questions: "Créer et enregistrer votre vidéo IA",
    answers: [
      ["Puis-je ajouter ma propre musique ?", "Choisissez « Ma musique » et un fichier MP3, M4A ou WAV de 25 Mo et 10 minutes maximum. Réglez le début et le volume. Les extraits courts se répètent. Vous pouvez changer la musique du film sans recréer les scènes."],
      ["Comment animer une photo de mon chien ou de mon chat ?", "Importez un JPG, PNG ou WebP de 25 Mo maximum. Décrivez votre idée, choisissez une aventure ou combinez les deux. Vérifiez la voix, les sous-titres et la musique avant de payer."],
      ["Que change l’IA ?", "L’IA anime vos photos et votre histoire en six scènes par minute. L’apparence et les mouvements peuvent varier."],
      ["Puis-je télécharger la vidéo ?", "Oui. Ouvrez le studio depuis votre commande dans les 24 heures suivant le lancement. Téléchargez le MP4 avec ou sans musique. Gardez le même navigateur pour votre musique personnelle."],
      ["Quelles durées sont incluses ?", "Pour un animal, choisissez Mini (30 secondes) ou Standard (une minute). Premium inclut deux minutes pour cinq animaux maximum. Tous les films sont au format MP4 en 1080p. Des limites quotidiennes s’appliquent."],
      ["Où va ma photo ?", "La photo ou les illustrations vont à fal. OpenAI adapte le récit et fal produit la voix IA en option. Votre musique reste sur votre appareil."],
    ],
  },
  "pt-br": {
    title: "Gerador de vídeo com IA a partir de uma foto do seu pet",
    description: "Crie um filme do seu pet em 1080p com narração por IA, legendas e música. 30 segundos por US$ 19, um minuto por US$ 29 ou dois minutos por US$ 49.",
    headline: "Seu pet é a estrela do filme",
    sampleTitle: "A corrida mais lenta do Milo",
    shortCaption: "Curta · 1 min",
    pitch: "Transforme uma foto do seu cão ou gato em uma história personalizada com narração, legendas e música.",
    cta: "Criar vídeo com IA",
    sample: "A corrida mais lenta do Milo · 1 min",
    soundOn: "Ouvir a história", soundOff: "Silenciar",
    sampleSummary: "Milo, um corgi de bandana vermelha, ajuda um patinho perdido a voltar ao lago. Um filme de um minuto feito com IA, com narração em português, legendas e música.",
    transcript: "Milo sempre ganhava as corridas pelo campo. Até que, certa manhã, ouviu um piado baixinho. Um patinho tinha se perdido da família. O lago? Eu conheço um atalho! E lá foi ele, voando entre as margaridas. Passou pelo carvalho e subiu o morro. Milo olhou para trás. Cadê aquele piadinho? Ele correu de volta até o começo. O amiguinho só tinha dado três passos. Então Milo inventou uma corrida diferente. Uma pata grande. Dois pezinhos. Lado a lado, chegaram ao lago. Olha a mamãe! Milo chegou em último. E adorou!",
    heading: "Que história combina com seu pet?",
    ideas: storyIdeas("pt-br"),
    questions: "Criar e salvar o vídeo do seu pet",
    answers: [
      ["Posso usar minha própria música?", "Escolha Minha música e selecione um MP3, M4A ou WAV de até 25 MB e 10 minutos. Ajuste o início e o volume. Trechos curtos se repetem. Você pode trocar a trilha do vídeo pronto sem gerar as cenas de novo."],
      ["Como animar uma foto do meu cachorro ou gato?", "Envie um JPG, PNG ou WebP de até 25 MB. Descreva sua ideia, escolha uma aventura ou combine as duas opções. Confira a voz, as legendas e a música antes de pagar."],
      ["O que a IA muda?", "A IA cria seis cenas por minuto com suas fotos e sua história. A aparência e os movimentos podem variar."],
      ["Posso baixar o vídeo?", "Sim. Abra o editor pelo pedido em até 24 horas após o início. Salve o MP4 com ou sem música. Use o mesmo navegador para manter sua música personalizada."],
      ["Quais durações estão incluídas?", "Para um pet, escolha Mini (30 segundos) ou Padrão (um minuto). O Premium inclui dois minutos para até cinco pets. Todos os filmes são em MP4 e 1080p. Há limites diários."],
      ["Para onde vai a minha foto?", "Enviamos a foto ou as ilustrações à fal. A OpenAI adapta a história e a fal gera a voz de IA opcional. Sua música fica no dispositivo."],
    ],
  },
  es: {
    title: "Generador de videos con IA a partir de una foto de tu mascota",
    description: "Crea una película de tu mascota en 1080p con narración por IA, subtítulos y música. 30 segundos por 19 USD, un minuto por 29 USD o dos minutos por 49 USD.",
    headline: "Tu mascota protagoniza su película",
    sampleTitle: "La carrera más lenta de Milo",
    shortCaption: "Cortometraje · 1 min",
    pitch: "Convierte una foto de tu perro o gato en una historia personalizada con narración, subtítulos y música.",
    cta: "Crear video con IA",
    sample: "La carrera más lenta de Milo · 1 min",
    soundOn: "Oír la historia", soundOff: "Silenciar",
    sampleSummary: "Milo, un corgi con un pañuelo rojo, ayuda a un patito perdido a volver al estanque. Una historia de un minuto creada con IA, con narración en español, subtítulos y música.",
    transcript: "Milo siempre ganaba las carreras por el prado. Hasta que una mañana oyó un pequeño pío. Un patito se había perdido de su familia. ¿Al estanque? ¡Conozco un atajo! Y salió disparado entre las margaritas. Pasó el roble y subió la colina. Milo miró hacia atrás. ¿Y ese pequeño pío? Corrió de vuelta al punto de partida. Su amiguito apenas había dado tres pasos. Entonces Milo inventó una nueva carrera. Una pata grande. Dos patitas. Juntos llegaron al estanque. ¡Ahí estaba mamá! Milo llegó en último lugar. ¡Y le encantó!",
    heading: "¿Qué historia va con tu mascota?",
    ideas: storyIdeas("es"),
    questions: "Cómo crear y guardar tu video con IA",
    answers: [
      ["¿Puedo usar mi propia música?", "Elige Mi música y selecciona un archivo MP3, M4A o WAV de hasta 25 MB y 10 minutos. Ajusta el inicio y el volumen. Los fragmentos cortos se repiten. Puedes cambiar la música del video final sin volver a generar las escenas."],
      ["¿Cómo animo una foto de mi perro o gato?", "Sube un JPG, PNG o WebP de hasta 25 MB. Describe tu idea, elige una aventura o combina ambas opciones. Revisa la voz, los subtítulos y la música antes de pagar."],
      ["¿Qué cambia la IA?", "La IA transforma tus fotos e historia en seis escenas por minuto. El aspecto y los movimientos pueden variar."],
      ["¿Puedo descargar el video?", "Sí. Abre el editor desde tu pedido en las 24 horas siguientes al inicio. Guarda el MP4 con o sin música. Usa el navegador original para conservar tu música personalizada."],
      ["¿Qué duraciones están incluidas?", "Para una mascota, elige Mini (30 segundos) o Estándar (un minuto). Premium incluye dos minutos para hasta cinco mascotas. Todas las películas son MP4 en 1080p. Se aplican límites diarios."],
      ["¿A dónde va mi foto?", "Enviamos la foto o las ilustraciones a fal. OpenAI adapta la historia y fal genera la voz de IA opcional. Tu música se queda en tu dispositivo."],
    ],
  },
}, es => ({
  ...es,
  title: "Crea un vídeo con IA a partir de una foto de tu mascota",
  headline: "Tu mascota, protagonista de su propia película",
  pitch: "Sube una foto de tu perro o gato y cuéntanos un recuerdo. Lo convertiremos en una película con narración, subtítulos y música.",
  cta: "Crear vídeo con IA", soundOn: "Escuchar la historia",
  heading: "Elige una historia para tu mascota",
  ideas: storyIdeas("es-es"),
  questions: "Cómo crear y guardar tu vídeo con IA",
  answers: [
    ["¿Puedo usar mi propia música?", "Elige Mi música y selecciona un MP3, M4A o WAV de hasta 25 MB y 10 minutos. Ajusta el inicio y el volumen. Los fragmentos cortos se repiten. Puedes cambiar la música del vídeo sin generar de nuevo las escenas."],
    es.answers[1], es.answers[2],
    ["¿Puedo descargar el vídeo?", "Sí. Abre el editor desde tu pedido durante las primeras 24 horas. Guarda el MP4 con o sin música. Usa el mismo navegador para conservar tu música personalizada."],
    ...es.answers.slice(4),
  ],
}));
