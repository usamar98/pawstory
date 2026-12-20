import { brandName } from "../brand";
import type { Locale } from "@/lib/core";

export const moviePath = (locale: Locale) => `/${locale}/pet-video-maker`;
export const sampleMovie = "/video/milo-30.mp4";
export const samplePoster = "/art/milo-movie.webp";
export const sampleDate = "2026-12-20T16:43:38Z";

type VideoPage = {
  title: string;
  description: string;
  headline: string;
  pitch: string;
  cta: string;
  sample: string;
  soundOn: string;
  soundOff: string;
  transcript: string;
  heading: string;
  ideas: [string, string][];
  questions: string;
  answers: [string, string][];
};

export const videoCopy: Record<Locale, VideoPage> = {
  en: {
    title: "AI Pet Video Generator from a Dog or Cat Photo",
    description: "Turn one dog or cat photo into a 720p AI video with music. Every paid comic order includes one video, up to 1 minute with Basic or 3 minutes with Premium.",
    headline: "See your pet move in an AI video",
    pitch: "Every paid comic comes with one AI video. Make your pet dance, wave a paw or try your own move. Add music and download the 720p MP4.",
    cta: "Make an AI video",
    sample: "Milo’s run · 30 seconds · AI video",
    soundOn: "Play music", soundOff: "Mute music",
    transcript: "Milo, a corgi in a red bandana, runs through a sunny meadow, bounds toward the camera and slows to a stop. A lively instrumental plays throughout.",
    heading: "Which photo works best?",
    ideas: [
      ["A curious head tilt", "Choose a portrait with both eyes in focus and space around the ears. That little tilt looks most natural when your pet is already looking at you."],
      ["A playful run", "Try an outdoor shot at paw level. Keep all four legs in view and leave some open ground in front of your pet."],
      ["A slow blink", "Use a relaxed close-up by a window. Soft light makes the small movements around the eyes and whiskers easier to see."],
    ],
    questions: "Making and saving your AI pet video",
    answers: [
      ["Can I use my own music?", "Choose Custom music and select an MP3, M4A or WAV up to 25 MB and 10 minutes. Set the start and volume. Short selections repeat. You can change the music on a finished video without generating the scenes again."],
      ["How can I animate a photo of my dog or cat?", "Choose a single JPG, PNG or WebP up to 25 MB. Pick a movement and a format, confirm permission to use the photo and start generation. Keep the tab open while fal creates the video."],
      ["What does the AI change?", "Wan 2.2 Turbo on fal uses your photo as the first frame and generates the movement that follows. Markings, paws and scenery may change slightly. For best results, choose a clear picture of one pet without people."],
      ["Can I download the video?", "Yes. Your 720p MP4 includes the background music you select, or you can choose no music. Portrait, square and landscape formats can crop the edges."],
      ["Which video lengths are included?", "Each paid comic order includes one video. Basic offers 5 to 30 seconds in five-second steps or 1 minute. Premium and Ultimate also offer 2 and 3 minutes. Daily limits can pause longer videos. Resume in the same browser after midnight UTC."],
      ["Where does my photo go?", `${brandName} sends the resized photo and selected frames to fal to continue the motion. Completed scenes stay in this browser. Delete your saved video to remove them. We also clear them when you return after seven days of inactivity. We never publish your video.`],
    ],
  },
  de: {
    title: "KI-Tiervideo aus einem Hunde- oder Katzenfoto erstellen",
    description: "Mit jedem gekauften Comic erhältst du ein KI-Tiervideo in 720p mit Musik. Bei Basis ist es bis zu 1 Minute lang, bei Premium bis zu 3 Minuten.",
    headline: "Dein Tier bewegt sich im KI-Video",
    pitch: "Jeder gekaufte Comic enthält ein KI-Video. Lass dein Tier tanzen, winken oder eine eigene Bewegung machen. Wähle Musik und lade die MP4 in 720p herunter.",
    cta: "KI-Video erstellen",
    sample: "Milos Lauf · 30 Sekunden · KI-Video",
    soundOn: "Musik an", soundOff: "Musik aus",
    transcript: "Corgi Milo mit rotem Halstuch läuft über eine sonnige Wiese, springt auf die Kamera zu und bleibt stehen. Dazu spielt fröhliche Instrumentalmusik.",
    heading: "Welches Foto passt am besten?",
    ideas: [
      ["Neugierig den Kopf neigen", "Wähle ein Porträt mit scharfen Augen und etwas Platz um die Ohren. Der Blick in die Kamera wirkt besonders natürlich."],
      ["Fröhlich losflitzen", "Fotografiere draußen auf Pfotenhöhe. Alle vier Beine sollten zu sehen sein, mit Platz zum Laufen vor deinem Tier."],
      ["Langsam blinzeln", "Eine entspannte Nahaufnahme am Fenster ist ideal. Weiches Licht macht feine Bewegungen an Augen und Schnurrhaaren sichtbar."],
    ],
    questions: "Dein KI-Tiervideo erstellen und speichern",
    answers: [
      ["Kann ich eigene Musik verwenden?", "Wähle „Eigene Musik“ und eine MP3-, M4A- oder WAV-Datei bis 25 MB und 10 Minuten. Stelle Start und Lautstärke ein. Kurze Ausschnitte wiederholen sich. Auch im fertigen Video kannst du die Musik wechseln, ohne Szenen neu zu erstellen."],
      ["Wie animiere ich ein Hunde- oder Katzenfoto?", "Wähle ein JPG, PNG oder WebP bis 25 MB, eine Bewegung und ein Format. Bestätige, dass du das Foto verwenden darfst. Starte die Erstellung und lass den Tab offen, während fal das Video erzeugt."],
      ["Was verändert die KI?", "Wan 2.2 Turbo auf fal nutzt dein Foto als erstes Bild und erzeugt die Bewegung. Fellzeichnung, Pfoten und Umgebung können leicht abweichen. Nimm ein klares Bild eines einzelnen Tiers ohne Menschen."],
      ["Kann ich das Video herunterladen?", "Ja. Die MP4 in 720p enthält auf Wunsch Hintergrundmusik. Hochformat, Quadrat und Querformat können die Bildränder beschneiden."],
      ["Welche Videolängen sind enthalten?", "Pro bezahlter Bestellung gibt es ein Video. Bei Basis kannst du 5 bis 30 Sekunden in Fünferschritten oder 1 Minute wählen. Premium und das große Geschenkpaket bieten auch 2 und 3 Minuten. Bei einem Tageslimit kannst du ab Mitternacht UTC im selben Browser fortfahren."],
      ["Was passiert mit meinem Foto?", `${brandName} sendet das verkleinerte Foto und einzelne Videobilder für die nächste Szene an fal. Fertige Szenen bleiben in diesem Browser. Beim Löschen deines Videos oder beim nächsten Besuch nach sieben Tagen Inaktivität löschen wir sie. Dein Video bleibt privat.`],
    ],
  },
  fr: {
    title: "Générateur de vidéos IA pour chien ou chat à partir d’une photo",
    description: "Avec chaque BD achetée, créez une vidéo IA de votre animal en musique au format MP4 720p. Jusqu’à 1 minute en Essentiel et 3 minutes en Premium.",
    headline: "Votre animal s’anime en vidéo IA",
    pitch: "Chaque BD achetée inclut une vidéo IA. Faites danser votre animal ou décrivez son mouvement. Ajoutez votre musique et téléchargez le MP4 en 720p.",
    cta: "Créer ma vidéo IA",
    sample: "La course de Milo · 30 secondes · Vidéo IA",
    soundOn: "Activer la musique", soundOff: "Couper la musique",
    transcript: "Milo, un corgi au foulard rouge, traverse un pré ensoleillé, bondit vers la caméra et s’arrête sur une musique instrumentale enjouée.",
    heading: "Quelle photo choisir ?",
    ideas: [
      ["La tête penchée", "Choisissez un portrait avec les deux yeux bien nets et de la place autour des oreilles. Le regard vers l’objectif rend le mouvement plus naturel."],
      ["Une course joyeuse", "Photographiez votre animal dehors, à hauteur de pattes. Gardez les quatre pattes dans le cadre et laissez du terrain devant lui."],
      ["Un clignement lent", "Essayez un gros plan près d’une fenêtre. La lumière douce révèle les petits mouvements des yeux et des moustaches."],
    ],
    questions: "Créer et enregistrer votre vidéo IA",
    answers: [
      ["Puis-je ajouter ma propre musique ?", "Choisissez « Ma musique » et un fichier MP3, M4A ou WAV de 25 Mo et 10 minutes maximum. Réglez le début et le volume. Les extraits courts se répètent. Vous pouvez changer la musique du film sans recréer les scènes."],
      ["Comment animer une photo de mon chien ou de mon chat ?", "Choisissez un seul fichier JPG, PNG ou WebP de 25 Mo maximum, un mouvement et un format. Confirmez vos droits sur la photo et lancez la création. Gardez l’onglet ouvert pendant que fal génère la vidéo."],
      ["Que change l’IA ?", "Wan 2.2 Turbo sur fal utilise la photo comme première image et génère la suite du mouvement. Le pelage, les pattes et le décor peuvent varier légèrement. Préférez une photo nette d’un seul animal sans personne dans le cadre."],
      ["Puis-je télécharger la vidéo ?", "Oui. Le fichier MP4 720p inclut la musique choisie si vous le souhaitez. Les formats portrait, carré et paysage peuvent rogner les bords."],
      ["Quelles durées sont incluses ?", "Une vidéo par commande payée. Essentiel propose de 5 à 30 secondes par pas de 5 secondes ou 1 minute. Premium et le Coffret cadeau proposent aussi 2 ou 3 minutes. Si le quota du jour est atteint, reprenez après minuit UTC dans le même navigateur."],
      ["Où va ma photo ?", `${brandName} transmet à fal la photo redimensionnée et certaines images pour enchaîner les scènes. Les scènes restent dans ce navigateur. Elles sont effacées si vous supprimez la vidéo ou revenez après sept jours d’inactivité. La vidéo reste privée.`],
    ],
  },
  "pt-br": {
    title: "Gerador de vídeo com IA a partir de uma foto do seu pet",
    description: "Cada gibi pago inclui um vídeo com IA e música em MP4 720p a partir de uma foto do seu pet. Até 1 minuto no Básico e 3 minutos no Premium.",
    headline: "Veja seu pet em ação com IA",
    pitch: "Cada gibi pago vem com um vídeo de IA. Faça seu pet dançar, dar a pata ou seguir um movimento que você descrever. Escolha a música e baixe o MP4 em 720p.",
    cta: "Criar vídeo com IA",
    sample: "A corrida do Milo · 30 segundos · Vídeo com IA",
    soundOn: "Ativar música", soundOff: "Silenciar música",
    transcript: "Milo, um corgi de bandana vermelha, corre por um campo ensolarado, salta em direção à câmera e para ao som de uma música instrumental alegre.",
    heading: "Qual foto funciona melhor?",
    ideas: [
      ["Cabeça inclinada", "Escolha um retrato com os olhos em foco e espaço ao redor das orelhas. O movimento fica natural quando o pet olha para a câmera."],
      ["Corrida divertida", "Tire uma foto ao ar livre na altura das patas. Mostre as quatro patas e deixe espaço livre à frente do pet."],
      ["Piscada tranquila", "Use uma foto de perto, ao lado da janela. A luz suave destaca os movimentos dos olhos e dos bigodes."],
    ],
    questions: "Criar e salvar o vídeo do seu pet",
    answers: [
      ["Posso usar minha própria música?", "Escolha Minha música e selecione um MP3, M4A ou WAV de até 25 MB e 10 minutos. Ajuste o início e o volume. Trechos curtos se repetem. Você pode trocar a trilha do vídeo pronto sem gerar as cenas de novo."],
      ["Como animar uma foto do meu cachorro ou gato?", "Escolha uma imagem JPG, PNG ou WebP de até 25 MB, um movimento e um formato. Confirme a autorização para usar a foto e comece. Deixe a aba aberta enquanto a fal gera o vídeo."],
      ["O que a IA muda?", "O Wan 2.2 Turbo da fal usa a foto como primeiro quadro e cria os movimentos seguintes. A pelagem, as patas e o cenário podem variar um pouco. Prefira uma foto nítida de um pet só, sem pessoas."],
      ["Posso baixar o vídeo?", "Sim. O MP4 em 720p inclui a música de fundo se você quiser. Os formatos vertical, quadrado e horizontal podem cortar as bordas."],
      ["Quais durações estão incluídas?", "Cada pedido pago inclui um vídeo. No Básico, escolha de 5 a 30 segundos em intervalos de 5 segundos ou 1 minuto. O Premium e o Pacote Presente também oferecem 2 e 3 minutos. Se atingir o limite diário, continue no mesmo navegador após a meia-noite UTC."],
      ["Para onde vai a minha foto?", `A ${brandName} envia a foto redimensionada e alguns quadros à fal para continuar o movimento. As cenas ficam neste navegador até você apagar o vídeo ou voltar após sete dias de inatividade. Seu vídeo é privado.`],
    ],
  },
  es: {
    title: "Generador de videos con IA a partir de una foto de tu mascota",
    description: "Cada cómic de pago incluye un video de tu mascota con IA y música en MP4 720p. Hasta 1 minuto en el plan Básico y 3 minutos en Premium.",
    headline: "Mira a tu mascota en acción con IA",
    pitch: "Cada cómic de pago incluye un video con IA. Haz que tu mascota baile, salude o haga el movimiento que describas. Elige la música y descarga el MP4 en 720p.",
    cta: "Crear video con IA",
    sample: "La carrera de Milo · 30 segundos · Video con IA",
    soundOn: "Activar música", soundOff: "Silenciar música",
    transcript: "Milo, un corgi con pañuelo rojo, corre por un campo soleado, salta hacia la cámara y se detiene al ritmo de una alegre melodía instrumental.",
    heading: "¿Qué foto funciona mejor?",
    ideas: [
      ["Cabeza ladeada", "Elige un retrato donde los ojos se vean nítidos y haya espacio alrededor de las orejas. El gesto se ve natural si tu mascota mira a la cámara."],
      ["Una carrera alegre", "Toma una foto al aire libre a la altura de las patas. Incluye las cuatro patas y deja espacio frente a tu mascota."],
      ["Un parpadeo lento", "Prueba un primer plano cerca de una ventana. La luz suave resalta los pequeños movimientos de los ojos y los bigotes."],
    ],
    questions: "Cómo crear y guardar tu video con IA",
    answers: [
      ["¿Puedo usar mi propia música?", "Elige Mi música y selecciona un archivo MP3, M4A o WAV de hasta 25 MB y 10 minutos. Ajusta el inicio y el volumen. Los fragmentos cortos se repiten. Puedes cambiar la música del video final sin volver a generar las escenas."],
      ["¿Cómo animo una foto de mi perro o gato?", "Elige una sola imagen JPG, PNG o WebP de hasta 25 MB, un movimiento y un formato. Confirma que puedes usar la foto y empieza a crear. Deja abierta la pestaña mientras fal genera el video."],
      ["¿Qué cambia la IA?", "Wan 2.2 Turbo en fal usa la foto como primer cuadro y genera el movimiento que sigue. El pelaje, las patas y el entorno pueden variar un poco. Usa una foto clara de una sola mascota, sin personas."],
      ["¿Puedo descargar el video?", "Sí. El MP4 a 720p incluye la música de fondo si quieres. Los formatos vertical, cuadrado y horizontal pueden recortar los bordes."],
      ["¿Qué duraciones están incluidas?", "Cada pedido de pago incluye un video. El plan Básico ofrece de 5 a 30 segundos en intervalos de 5 segundos o 1 minuto. Premium y el Paquete de Regalo también incluyen 2 y 3 minutos. Si llegas al límite diario, continúa en el mismo navegador después de la medianoche UTC."],
      ["¿A dónde va mi foto?", `${brandName} envía a fal la foto ajustada y algunos fotogramas para continuar el movimiento. Las escenas se guardan en este navegador hasta que borres el video o regreses tras siete días de inactividad. Tu video es privado.`],
    ],
  },
};
