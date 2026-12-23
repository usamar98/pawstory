import { adventures } from "../adventures";
import type { Locale } from "@/lib/core";

export const moviePath = (locale: Locale) => `/${locale}/pet-video-maker`;
export const sampleMovie = (locale: Locale) => `/video/milo-story-${locale}.mp4`;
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

export const videoCopy: Record<Locale, VideoPage> = {
  en: {
    title: "AI Pet Video Generator from a Dog or Cat Photo",
    description: "Create a 1-minute 1080p pet movie with AI narration, subtitles and music for $19.99. Add an 18-page comic for $10 or choose Premium for 2 minutes and 24 pages.",
    headline: "Give your pet a starring role",
    sampleTitle: "Milo’s slowest race",
    shortCaption: "Story movie · 1 min",
    pitch: "Turn a photo and a favorite memory into a short film with AI narration, subtitles and music. Add a comic to tell the same story on the page.",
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
      ["What does the AI change?", "LTX-2.3 Fast animates six scenes per minute of your story. A bundle movie uses the finished comic’s title, plot and illustrations. You can also choose simple movement. Appearance and motion can vary."],
      ["Can I download the video?", "Yes. Open the video maker from your order within 24 hours of starting. Save an MP4 with music or choose silence. Use the original browser for your custom audio."],
      ["Which video lengths are included?", "Video only and Comic + video include 1 minute. Premium includes 2 minutes. All three come in 1080p. Daily limits apply."],
      ["Where does my photo go?", "We send the photo or artwork to fal. OpenAI adapts story details and fal creates the optional AI voice. Custom music stays on your device."],
    ],
  },
  de: {
    title: "KI-Tiervideo aus einem Hunde- oder Katzenfoto erstellen",
    description: "Erstelle einen einminütigen Tierfilm in 1080p mit KI-Stimme, Untertiteln und Musik für 19,99 USD. Für 10 USD mehr gibt es 18 Comicseiten dazu. Premium bietet 2 Minuten und 24 Seiten.",
    headline: "Dein Tier spielt die Hauptrolle",
    sampleTitle: "Milos langsamstes Rennen",
    shortCaption: "Kurzfilm · 1 Min.",
    pitch: "Aus einem Foto und deiner Lieblingserinnerung entsteht ein Kurzfilm mit KI-Stimme, Untertiteln und Musik. Im Paket erzählt der Comic dieselbe Geschichte.",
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
      ["Was verändert die KI?", "LTX-2.3 Fast animiert sechs Szenen pro Minute deiner Geschichte. Im Paket übernimmt der Film Titel, Handlung und Bilder des fertigen Comics. Auch einfache Bewegungen sind möglich. Aussehen und Bewegung können variieren."],
      ["Kann ich das Video herunterladen?", "Ja. Öffne innerhalb von 24 Stunden nach dem Start das Videostudio in deiner Bestellung. Speichere die MP4 mit oder ohne Musik. Nutze für eigene Musik denselben Browser."],
      ["Welche Videolängen sind enthalten?", "Das Einzelvideo und das Paket Comic + Video bieten 1 Minute, Premium bietet 2 Minuten. Alle Videos sind in 1080p. Es gelten Tageslimits."],
      ["Was passiert mit meinem Foto?", "Foto oder Bilder gehen an fal. OpenAI bearbeitet die Geschichte, fal erzeugt die optionale KI-Stimme. Eigene Musik bleibt auf deinem Gerät."],
    ],
  },
  fr: {
    title: "Générateur de vidéos IA pour chien ou chat à partir d’une photo",
    description: "Créez un film de 1 minute en 1080p avec narration IA, sous-titres et musique pour 19,99 USD. Ajoutez une BD de 18 pages pour 10 USD. Le pack Premium offre 2 minutes et 24 pages.",
    headline: "Votre animal joue le premier rôle",
    sampleTitle: "La course la plus lente de Milo",
    shortCaption: "Court métrage · 1 min",
    pitch: "Une photo et un souvenir deviennent un court métrage avec narration IA, sous-titres et musique. En pack, la BD raconte la même histoire.",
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
      ["Que change l’IA ?", "LTX-2.3 Fast anime six scènes par minute de récit. En pack, le film reprend le titre, l’intrigue et les images de la BD terminée. Vous pouvez aussi choisir un mouvement simple. Le rendu peut varier."],
      ["Puis-je télécharger la vidéo ?", "Oui. Ouvrez le studio depuis votre commande dans les 24 heures suivant le lancement. Téléchargez le MP4 avec ou sans musique. Gardez le même navigateur pour votre musique personnelle."],
      ["Quelles durées sont incluses ?", "La vidéo seule et le pack BD + vidéo incluent 1 minute. Le pack Premium offre 2 minutes. Toutes les vidéos sont en 1080p. Des limites quotidiennes s’appliquent."],
      ["Où va ma photo ?", "La photo ou les illustrations vont à fal. OpenAI adapte le récit et fal produit la voix IA en option. Votre musique reste sur votre appareil."],
    ],
  },
  "pt-br": {
    title: "Gerador de vídeo com IA a partir de uma foto do seu pet",
    description: "Crie um filme de 1 minuto em 1080p com narração por IA, legendas e música por US$ 19,99. Adicione um gibi de 18 páginas por US$ 10. O Premium inclui 2 minutos e 24 páginas.",
    headline: "Seu pet é a estrela do filme",
    sampleTitle: "A corrida mais lenta do Milo",
    shortCaption: "Curta · 1 min",
    pitch: "Transforme uma foto e uma lembrança em um curta com narração por IA, legendas e música. No pacote, o gibi conta a mesma história.",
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
      ["O que a IA muda?", "O LTX-2.3 Fast anima seis cenas por minuto da história. No pacote, o filme usa o título, a trama e as ilustrações do gibi pronto. Você também pode escolher um movimento simples. O resultado pode variar."],
      ["Posso baixar o vídeo?", "Sim. Abra o editor pelo pedido em até 24 horas após o início. Salve o MP4 com ou sem música. Use o mesmo navegador para manter sua música personalizada."],
      ["Quais durações estão incluídas?", "O vídeo avulso e o pacote Gibi + vídeo incluem 1 minuto. O Premium inclui 2 minutos. Todos os vídeos são em 1080p. Há limites diários."],
      ["Para onde vai a minha foto?", "Enviamos a foto ou as ilustrações à fal. A OpenAI adapta a história e a fal gera a voz de IA opcional. Sua música fica no dispositivo."],
    ],
  },
  es: {
    title: "Generador de videos con IA a partir de una foto de tu mascota",
    description: "Crea una película de 1 minuto en 1080p con narración por IA, subtítulos y música por 19.99 USD. Añade un cómic de 18 páginas por 10 USD. El paquete Premium incluye 2 minutos y 24 páginas.",
    headline: "Tu mascota protagoniza su película",
    sampleTitle: "La carrera más lenta de Milo",
    shortCaption: "Cortometraje · 1 min",
    pitch: "Convierte una foto y un recuerdo en un corto con narración por IA, subtítulos y música. En el paquete, el cómic cuenta la misma historia.",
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
      ["¿Qué cambia la IA?", "LTX-2.3 Fast anima seis escenas por minuto de tu historia. En el paquete, la película usa el título, la trama y las ilustraciones del cómic terminado. También puedes elegir un movimiento sencillo. El resultado puede variar."],
      ["¿Puedo descargar el video?", "Sí. Abre el editor desde tu pedido en las 24 horas siguientes al inicio. Guarda el MP4 con o sin música. Usa el navegador original para conservar tu música personalizada."],
      ["¿Qué duraciones están incluidas?", "El video individual y el paquete Cómic + video incluyen 1 minuto. El paquete Premium incluye 2 minutos. Todos los videos son en 1080p. Hay límites diarios."],
      ["¿A dónde va mi foto?", "Enviamos la foto o las ilustraciones a fal. OpenAI adapta la historia y fal genera la voz de IA opcional. Tu música se queda en tu dispositivo."],
    ],
  },
};
