import { adventures } from "../adventures";
import { baseLocale, regionalCopy, type Locale } from "@/lib/core";

export const moviePath = (locale: Locale) => `/${locale}/pet-video-maker`;
export const sampleMovie = "/cinema/pond.mp4";
export const movieSocialImage = (locale: Locale) => `/art/video-${baseLocale(locale)}.jpg`;
export const sampleSeconds = 20;
export const samplePoster = "/cinema/pond.webp";
export const sampleDate = "2026-12-27T14:15:00Z";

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
    description: "Create a personalized 1080p AI movie starring your dog or cat, with narration, subtitles and music. Get a free poster before you order for $49.",
    headline: "Give your pet a starring role",
    sampleTitle: "Milo and the duckling",
    shortCaption: "Movie example · 0:20",
    pitch: "Upload a photo and choose an occasion or write a scene. Watch your dog or cat take the lead in a lifelike AI movie.",
    cta: "Make an AI video",
    sample: "Milo and the duckling · 0:20",
    soundOn: "Play music", soundOff: "Mute sound",
    sampleSummary: "In a meadow by the pond, Milo slows down for a lost duckling. Watch the two find their way back to its mother in this AI film example.",
    transcript: "Milo was flying through the daisies. Then he heard a tiny peep. One little duckling was all alone. Milo slowed to two tiny steps at a time. There was Mum, waiting in the pond. For once, Milo was happy to come last.",
    heading: "Which story suits your pet?",
    ideas: storyIdeas("en"),
    questions: "Making and saving your AI pet video",
    answers: [
      ["Can I use my own music?", "Choose Custom music and select an MP3, M4A or WAV up to 25 MB and 10 minutes. Set the start and volume. Short selections repeat. You can change the music on a finished video without generating the scenes again."],
      ["How can I animate a photo of my dog or cat?", "Upload a JPG, PNG or WebP up to 25 MB. Write a prompt, pick an adventure, or combine both. Choose a narrator, subtitles and music. Review your idea before paying."],
      ["What does the AI change?", "AI turns the selected photo and your story into moving scenes. Your pet’s appearance and movements may vary."],
      ["Can I download the video?", "Yes. Open the video maker from your order within 24 hours of starting. Save an MP4 1080p with music or choose silence. Use the original browser for your custom audio."],
      ["How many pets can I add?", "Each movie stars one pet. Choose one or two photos of the same dog or cat, then pick your favorite for the movie."],
      ["Where does my photo go?", "We send the photo or artwork to fal. OpenAI adapts story details and fal creates the optional AI voice. Custom music stays on your device."],
    ],
  },
  de: {
    title: "KI-Tiervideo aus einem Hunde- oder Katzenfoto erstellen",
    description: "Erstelle einen persönlichen KI-Film in 1080p mit deinem Hund oder deiner Katze, Erzählstimme, Untertiteln und Musik. Das Plakat ist gratis, der Film kostet 49 USD.",
    headline: "Dein Tier spielt die Hauptrolle",
    sampleTitle: "Milo und das Entenküken",
    shortCaption: "Filmbeispiel · 0:20",
    pitch: "Lade ein Foto hoch und wähle einen Anlass oder beschreibe eine Szene. Dein Hund oder deine Katze spielt die Hauptrolle in einem realistischen KI-Film.",
    cta: "KI-Video erstellen",
    sample: "Milo und das Entenküken · 0:20",
    soundOn: "Musik abspielen", soundOff: "Ton aus",
    sampleSummary: "Am Teich entdeckt Milo ein verirrtes Entenküken. In diesem KI-Beispielfilm zeigt er ihm Schritt für Schritt den Weg zu seiner Mutter.",
    transcript: "Milo flitzte durch die Blumenwiese. Dann hörte er ein leises Piepsen. Ein Entenküken war ganz allein. Milo passte sich den kleinen Schritten an. Im Teich wartete schon die Entenmama. Zum ersten Mal war Milo gern der Letzte.",
    heading: "Welche Geschichte passt zu deinem Tier?",
    ideas: storyIdeas("de"),
    questions: "Dein KI-Tiervideo erstellen und speichern",
    answers: [
      ["Kann ich eigene Musik verwenden?", "Wähle „Eigene Musik“ und eine MP3-, M4A- oder WAV-Datei bis 25 MB und 10 Minuten. Stelle Start und Lautstärke ein. Kurze Ausschnitte wiederholen sich. Auch im fertigen Video kannst du die Musik wechseln, ohne Szenen neu zu erstellen."],
      ["Wie animiere ich ein Hunde- oder Katzenfoto?", "Lade ein JPG, PNG oder WebP bis 25 MB hoch. Beschreibe deine Idee, wähle ein Abenteuer oder kombiniere beides. Prüfe Stimme, Untertitel und Musik vor der Zahlung."],
      ["Was verändert die KI?", "Die KI macht aus deinem ausgewählten Foto und deiner Geschichte bewegte Szenen. Aussehen und Bewegungen deines Tiers können abweichen."],
      ["Kann ich das Video herunterladen?", "Ja. Öffne innerhalb von 24 Stunden nach dem Start das Videostudio in deiner Bestellung. Speichere die MP4 1080p mit oder ohne Musik. Nutze für eigene Musik denselben Browser."],
      ["Wie viele Tiere kann ich hinzufügen?", "Jeder Film zeigt ein Tier. Lade ein oder zwei Fotos desselben Hundes oder derselben Katze hoch und wähle dein Lieblingsfoto aus."],
      ["Was passiert mit meinem Foto?", "Foto oder Bilder gehen an fal. OpenAI bearbeitet die Geschichte, fal erzeugt die optionale KI-Stimme. Eigene Musik bleibt auf deinem Gerät."],
    ],
  },
  fr: {
    title: "Générateur de vidéos IA pour chien ou chat à partir d’une photo",
    description: "Créez un film IA en 1080p avec votre chien ou chat, narration, sous-titres et musique. L’affiche est gratuite et le film coûte 49 USD.",
    headline: "Votre animal joue le premier rôle",
    sampleTitle: "Milo et le caneton",
    shortCaption: "Exemple de film · 0:20",
    pitch: "Ajoutez une photo et choisissez une occasion ou imaginez une scène. Votre chien ou votre chat devient la vedette d’un film IA réaliste.",
    cta: "Créer ma vidéo IA",
    sample: "Milo et le caneton · 0:20",
    soundOn: "Écouter la musique", soundOff: "Couper le son",
    sampleSummary: "Dans ce court exemple créé par IA, Milo ralentit pour guider un caneton égaré jusqu’à sa maman, qui l’attend sur l’étang.",
    transcript: "Milo filait entre les marguerites. Soudain, un tout petit cri. Un caneton était seul dans l’herbe. Milo a ralenti pour suivre ses petits pas. Maman cane attendait sur l’étang. Pour une fois, Milo était ravi d’arriver dernier.",
    heading: "Quel récit pour votre animal ?",
    ideas: storyIdeas("fr"),
    questions: "Créer et enregistrer votre vidéo IA",
    answers: [
      ["Puis-je ajouter ma propre musique ?", "Choisissez « Ma musique » et un fichier MP3, M4A ou WAV de 25 Mo et 10 minutes maximum. Réglez le début et le volume. Les extraits courts se répètent. Vous pouvez changer la musique du film sans recréer les scènes."],
      ["Comment animer une photo de mon chien ou de mon chat ?", "Importez un JPG, PNG ou WebP de 25 Mo maximum. Décrivez votre idée, choisissez une aventure ou combinez les deux. Vérifiez la voix, les sous-titres et la musique avant de payer."],
      ["Que change l’IA ?", "L’IA anime la photo choisie pour raconter votre histoire. L’apparence et les mouvements de votre animal peuvent varier."],
      ["Puis-je télécharger la vidéo ?", "Oui. Ouvrez le studio depuis votre commande dans les 24 heures suivant le lancement. Téléchargez le MP4 1080p avec ou sans musique. Gardez le même navigateur pour votre musique personnelle."],
      ["Combien d’animaux puis-je ajouter ?", "Chaque film met en scène un seul animal. Ajoutez une ou deux photos du même chien ou chat et choisissez votre préférée."],
      ["Où va ma photo ?", "La photo ou les illustrations vont à fal. OpenAI adapte le récit et fal produit la voix IA en option. Votre musique reste sur votre appareil."],
    ],
  },
  "pt-br": {
    title: "Gerador de vídeo com IA a partir de uma foto do seu pet",
    description: "Crie um filme com IA em 1080p do seu cão ou gato, com narração, legendas e música. O pôster é grátis e o filme custa US$ 49.",
    headline: "Seu pet é a estrela do filme",
    sampleTitle: "Milo e o patinho",
    shortCaption: "Filme de exemplo · 0:20",
    pitch: "Envie uma foto e escolha uma ocasião ou escreva uma cena. Seu cão ou gato ganha o papel principal em um filme realista com IA.",
    cta: "Criar vídeo com IA",
    sample: "Milo e o patinho · 0:20",
    soundOn: "Ouvir música", soundOff: "Silenciar",
    sampleSummary: "Neste exemplo de filme com IA, Milo encontra um patinho perdido entre as flores. Bem devagar, ele o guia até a mãe no lago.",
    transcript: "Milo corria entre as margaridas. De repente, ouviu um piado. Um patinho estava sozinho na grama. Milo foi no ritmo daqueles pezinhos. A mamãe pata esperava no lago. Milo adorou chegar em último dessa vez.",
    heading: "Que história combina com seu pet?",
    ideas: storyIdeas("pt-br"),
    questions: "Criar e salvar o vídeo do seu pet",
    answers: [
      ["Posso usar minha própria música?", "Escolha Minha música e selecione um MP3, M4A ou WAV de até 25 MB e 10 minutos. Ajuste o início e o volume. Trechos curtos se repetem. Você pode trocar a trilha do vídeo pronto sem gerar as cenas de novo."],
      ["Como animar uma foto do meu cachorro ou gato?", "Envie um JPG, PNG ou WebP de até 25 MB. Descreva sua ideia, escolha uma aventura ou combine as duas opções. Confira a voz, as legendas e a música antes de pagar."],
      ["O que a IA muda?", "A IA transforma a foto escolhida e sua história em cenas animadas. A aparência e os movimentos do pet podem variar."],
      ["Posso baixar o vídeo?", "Sim. Abra o editor pelo pedido em até 24 horas após o início. Salve o MP4 1080p com ou sem música. Use o mesmo navegador para manter sua música personalizada."],
      ["Quantos pets posso incluir?", "Cada filme tem um único pet. Adicione uma ou duas fotos do mesmo cão ou gato e escolha a sua favorita."],
      ["Para onde vai a minha foto?", "Enviamos a foto ou as ilustrações à fal. A OpenAI adapta a história e a fal gera a voz de IA opcional. Sua música fica no dispositivo."],
    ],
  },
  es: {
    title: "Generador de videos con IA a partir de una foto de tu mascota",
    description: "Crea una película con IA de tu perro o gato en 1080p con narración, subtítulos y música. El póster es gratis y la película cuesta 49 USD.",
    headline: "Tu mascota protagoniza su película",
    sampleTitle: "Milo y el patito",
    shortCaption: "Película de ejemplo · 0:20",
    pitch: "Sube una foto y elige una ocasión o escribe una escena. Tu perro o gato protagonizará una película realista con IA.",
    cta: "Crear video con IA",
    sample: "Milo y el patito · 0:20",
    soundOn: "Escuchar música", soundOff: "Silenciar",
    sampleSummary: "En este ejemplo de película con IA, Milo encuentra un patito perdido en el prado. Paso a paso, lo guía hasta su mamá en el estanque.",
    transcript: "Milo corría entre las margaritas. De pronto, oyó un pequeño pío. Un patito estaba solo entre las flores. Milo siguió el ritmo de sus pasitos. ¡Ahí estaba mamá, en el estanque! Por una vez, Milo disfrutó llegar al final.",
    heading: "¿Qué historia va con tu mascota?",
    ideas: storyIdeas("es"),
    questions: "Cómo crear y guardar tu video con IA",
    answers: [
      ["¿Puedo usar mi propia música?", "Elige Mi música y selecciona un archivo MP3, M4A o WAV de hasta 25 MB y 10 minutos. Ajusta el inicio y el volumen. Los fragmentos cortos se repiten. Puedes cambiar la música del video final sin volver a generar las escenas."],
      ["¿Cómo animo una foto de mi perro o gato?", "Sube un JPG, PNG o WebP de hasta 25 MB. Describe tu idea, elige una aventura o combina ambas opciones. Revisa la voz, los subtítulos y la música antes de pagar."],
      ["¿Qué cambia la IA?", "La IA convierte tu historia y la foto elegida en escenas animadas. El aspecto y los movimientos de tu mascota pueden variar."],
      ["¿Puedo descargar el video?", "Sí. Abre el editor desde tu pedido en las 24 horas siguientes al inicio. Guarda el MP4 1080p con o sin música. Usa el navegador original para conservar tu música personalizada."],
      ["¿Cuántas mascotas puedo incluir?", "Cada película tiene una sola mascota. Sube una o dos fotos del mismo perro o gato y elige tu favorita."],
      ["¿A dónde va mi foto?", "Enviamos la foto o las ilustraciones a fal. OpenAI adapta la historia y fal genera la voz de IA opcional. Tu música se queda en tu dispositivo."],
    ],
  },
}, es => ({
  ...es,
  sampleSummary: "En este ejemplo de película con IA, Milo encuentra un patito perdido en el prado. Paso a paso, lo acompaña hasta su madre en el estanque.",
  transcript: "Milo corría entre las margaritas. De pronto, oyó un pequeño pío. Un patito estaba solo entre las flores. Milo redujo el paso para acompañarlo. ¡Allí estaba su madre, en el estanque! Por una vez, a Milo le encantó llegar el último.",
  title: "Crea un vídeo con IA a partir de una foto de tu mascota",
  headline: "Tu mascota, protagonista de su propia película",
  pitch: "Sube una foto y elige una ocasión o inventa una escena. Tu perro o gato protagonizará una película realista con IA.",
  cta: "Crear vídeo con IA", soundOn: "Escuchar música",
  heading: "Elige una historia para tu mascota",
  ideas: storyIdeas("es-es"),
  questions: "Cómo crear y guardar tu vídeo con IA",
  answers: [
    ["¿Puedo usar mi propia música?", "Elige Mi música y selecciona un MP3, M4A o WAV de hasta 25 MB y 10 minutos. Ajusta el inicio y el volumen. Los fragmentos cortos se repiten. Puedes cambiar la música del vídeo sin generar de nuevo las escenas."],
    es.answers[1], es.answers[2],
    ["¿Puedo descargar el vídeo?", "Sí. Abre el editor desde tu pedido durante las primeras 24 horas. Guarda el MP4 1080p con o sin música. Usa el mismo navegador para conservar tu música personalizada."],
    ...es.answers.slice(4),
  ],
}));
