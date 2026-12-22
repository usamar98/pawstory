import type { Locale } from "@/lib/core";

export const moviePath = (locale: Locale) => `/${locale}/pet-video-maker`;
export const sampleMovie = "/video/milo-30.mp4";
export const samplePoster = "/art/milo-movie.webp";
export const sampleDate = "2026-12-20T16:43:38Z";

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
  transcript: string;
  heading: string;
  ideas: [string, string][];
  questions: string;
  answers: [string, string][];
};

export const videoCopy: Record<Locale, VideoPage> = {
  en: {
    title: "AI Pet Video Generator from a Dog or Cat Photo",
    description: "Turn a pet photo into an AI video with music. Basic includes 30 seconds at 720p. Premium includes 1 or 2 minutes at 1080p.",
    headline: "See your pet move in an AI video",
    sampleTitle: "See Milo in motion",
    shortCaption: "Milo’s run · 30 s",
    pitch: "Every paid comic includes one AI video with music. Choose Basic for 30 seconds at 720p or Premium for 1 or 2 minutes at 1080p.",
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
      ["How can I animate a photo of my dog or cat?", "Choose one JPG, PNG or WebP up to 25 MB, then pick movement, length and music. Personalize your book and review both before paying once. Confirm your video to start both after payment, or make the video later from your private order link."],
      ["What does the AI change?", "Wan 2.2 Turbo for Basic and LTX-2.3 Fast for Premium animate the same photo in each scene. Markings, paws and scenery can vary slightly. Use a sharp photo of just one pet."],
      ["Can I download the video?", "Yes. Open the video maker from your order within 24 hours of starting. Save an MP4 with music or choose silence. Use the original browser for your custom audio."],
      ["Which video lengths are included?", "Each order includes one video. Basic includes 30 seconds at 720p. Premium includes 1 or 2 minutes at 1080p. Daily limits apply."],
      ["Where does my photo go?", "We send the resized photo and motion instructions to fal. The generated scenes are private. This browser keeps downloaded scenes until you delete them or return after seven days of inactivity."],
    ],
  },
  de: {
    title: "KI-Tiervideo aus einem Hunde- oder Katzenfoto erstellen",
    description: "Erstelle aus einem Tierfoto ein KI-Video mit Musik. Basis enthält 30 Sekunden in 720p, Premium 1 oder 2 Minuten in 1080p.",
    headline: "Dein Tier bewegt sich im KI-Video",
    sampleTitle: "Milo in Bewegung",
    shortCaption: "Milos Lauf · 30 s",
    pitch: "Zu jedem gekauften Comic gehört ein KI-Video mit Musik. Basis bietet 30 Sekunden in 720p, Premium 1 oder 2 Minuten in 1080p.",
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
      ["Wie animiere ich ein Hunde- oder Katzenfoto?", "Wähle ein JPG, PNG oder WebP bis 25 MB, dann Bewegung, Länge und Musik. Gestalte dein Buch und prüfe beides vor der einmaligen Zahlung. Bestätige dein Video, damit beides nach der Zahlung startet, oder erstelle es später über deinen privaten Bestelllink."],
      ["Was verändert die KI?", "Wan 2.2 Turbo bei Basis und LTX-2.3 Fast bei Premium nutzen dasselbe Foto für jede Szene. Fellmuster, Pfoten und Umgebung können leicht abweichen. Wähle ein scharfes Foto von nur einem Tier."],
      ["Kann ich das Video herunterladen?", "Ja. Öffne innerhalb von 24 Stunden nach dem Start das Videostudio in deiner Bestellung. Speichere die MP4 mit oder ohne Musik. Nutze für eigene Musik denselben Browser."],
      ["Welche Videolängen sind enthalten?", "Jede Bestellung enthält ein Video. Basis bietet 30 Sekunden in 720p, Premium 1 oder 2 Minuten in 1080p. Es gelten Tageslimits."],
      ["Was passiert mit meinem Foto?", "Wir senden das verkleinerte Foto und deine Bewegungsangaben an fal. Die Szenen sind privat. Dieser Browser speichert sie, bis du sie löschst oder nach sieben Tagen Inaktivität zurückkehrst."],
    ],
  },
  fr: {
    title: "Générateur de vidéos IA pour chien ou chat à partir d’une photo",
    description: "Créez une vidéo IA en musique à partir d’une photo. Essentiel inclut 30 secondes en 720p et Premium 1 ou 2 minutes en 1080p.",
    headline: "Votre animal s’anime en vidéo IA",
    sampleTitle: "Milo prend vie",
    shortCaption: "La course de Milo · 30 s",
    pitch: "Chaque BD achetée inclut une vidéo IA en musique. Essentiel offre 30 secondes en 720p et Premium 1 ou 2 minutes en 1080p.",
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
      ["Comment animer une photo de mon chien ou de mon chat ?", "Choisissez un JPG, PNG ou WebP de 25 Mo maximum, puis le mouvement, la durée et la musique. Personnalisez votre livre et vérifiez les deux créations avant de payer en une fois. Confirmez la vidéo pour lancer les deux après paiement ou créez-la plus tard depuis le lien privé de votre commande."],
      ["Que change l’IA ?", "Wan 2.2 Turbo pour Essentiel et LTX-2.3 Fast pour Premium animent la même photo à chaque scène. Le pelage, les pattes et le décor peuvent varier. Choisissez une photo nette d’un seul animal."],
      ["Puis-je télécharger la vidéo ?", "Oui. Ouvrez le studio depuis votre commande dans les 24 heures suivant le lancement. Téléchargez le MP4 avec ou sans musique. Gardez le même navigateur pour votre musique personnelle."],
      ["Quelles durées sont incluses ?", "Chaque commande inclut une vidéo. Essentiel offre 30 secondes en 720p et Premium 1 ou 2 minutes en 1080p. Des limites quotidiennes s’appliquent."],
      ["Où va ma photo ?", "Nous transmettons la photo redimensionnée et les indications de mouvement à fal. Les scènes restent privées. Le navigateur les conserve jusqu’à leur suppression ou votre retour après sept jours d’inactivité."],
    ],
  },
  "pt-br": {
    title: "Gerador de vídeo com IA a partir de uma foto do seu pet",
    description: "Crie um vídeo com IA e música a partir de uma foto. O Básico inclui 30 segundos em 720p e o Premium inclui 1 ou 2 minutos em 1080p.",
    headline: "Veja seu pet em ação com IA",
    sampleTitle: "Veja o Milo em ação",
    shortCaption: "A corrida do Milo · 30 s",
    pitch: "Cada gibi pago inclui um vídeo com IA e música. São 30 segundos em 720p no Básico ou 1 ou 2 minutos em 1080p no Premium.",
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
      ["Como animar uma foto do meu cachorro ou gato?", "Escolha um JPG, PNG ou WebP de até 25 MB, o movimento, a duração e a música. Personalize o livro e confira os dois antes de pagar uma única vez. Confirme o vídeo para iniciar os dois após o pagamento ou crie o vídeo depois pelo link privado do pedido."],
      ["O que a IA muda?", "O Wan 2.2 Turbo no Básico e o LTX-2.3 Fast no Premium animam a mesma foto em cada cena. Pelagem, patas e cenário podem variar um pouco. Escolha uma foto nítida de apenas um pet."],
      ["Posso baixar o vídeo?", "Sim. Abra o editor pelo pedido em até 24 horas após o início. Salve o MP4 com ou sem música. Use o mesmo navegador para manter sua música personalizada."],
      ["Quais durações estão incluídas?", "Cada pedido inclui um vídeo. O Básico inclui 30 segundos em 720p e o Premium inclui 1 ou 2 minutos em 1080p. Há limites diários."],
      ["Para onde vai a minha foto?", "Enviamos a foto redimensionada e as instruções de movimento à fal. As cenas são privadas. O navegador as mantém até você apagá-las ou voltar após sete dias de inatividade."],
    ],
  },
  es: {
    title: "Generador de videos con IA a partir de una foto de tu mascota",
    description: "Crea un video con IA y música a partir de una foto. Básico incluye 30 segundos en 720p y Premium 1 o 2 minutos en 1080p.",
    headline: "Mira a tu mascota en acción con IA",
    sampleTitle: "Mira a Milo en acción",
    shortCaption: "La carrera de Milo · 30 s",
    pitch: "Cada cómic de pago incluye un video con IA y música. Básico ofrece 30 segundos en 720p y Premium 1 o 2 minutos en 1080p.",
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
      ["¿Cómo animo una foto de mi perro o gato?", "Elige un JPG, PNG o WebP de hasta 25 MB, el movimiento, la duración y la música. Personaliza el libro y revisa ambos antes de hacer un solo pago. Confirma el video para iniciar ambos después del pago o créalo más tarde desde el enlace privado de tu pedido."],
      ["¿Qué cambia la IA?", "Wan 2.2 Turbo en Básico y LTX-2.3 Fast en Premium animan la misma foto en cada escena. El pelaje, las patas y el entorno pueden variar. Elige una foto nítida de una sola mascota."],
      ["¿Puedo descargar el video?", "Sí. Abre el editor desde tu pedido en las 24 horas siguientes al inicio. Guarda el MP4 con o sin música. Usa el navegador original para conservar tu música personalizada."],
      ["¿Qué duraciones están incluidas?", "Cada pedido incluye un video. Básico ofrece 30 segundos en 720p y Premium 1 o 2 minutos en 1080p. Hay límites diarios."],
      ["¿A dónde va mi foto?", "Enviamos a fal la foto ajustada y las instrucciones de movimiento. Las escenas son privadas. Tu navegador las conserva hasta que las borres o vuelvas después de siete días de inactividad."],
    ],
  },
};
