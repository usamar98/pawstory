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
    description: "Create a 1-minute 1080p pet video with music for $19.99. Add an 18-page comic for $10 or choose Premium for 2 minutes and 24 pages.",
    headline: "See your pet move in an AI video",
    sampleTitle: "See Milo in motion",
    shortCaption: "Milo’s run · 30 s",
    pitch: "Choose a move, add music and save a 1-minute MP4. Pair it with a comic to bring up to five pets together.",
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
      ["How can I animate a photo of my dog or cat?", "Choose one JPG, PNG or WebP up to 25 MB. Pick the motion, duration and music. Review the video on its own or personalize a comic too, then pay once."],
      ["What does the AI change?", "LTX-2.3 Fast animates your photo for a single pet. For several pets, each scene starts with the group illustration from your preview cover. Markings and movement can vary."],
      ["Can I download the video?", "Yes. Open the video maker from your order within 24 hours of starting. Save an MP4 with music or choose silence. Use the original browser for your custom audio."],
      ["Which video lengths are included?", "Video only and Comic + video include 1 minute. Premium includes 2 minutes. All three come in 1080p. Daily limits apply."],
      ["Where does my photo go?", "We send the resized photo and motion instructions to fal. The generated scenes are private. This browser keeps downloaded scenes until you delete them or return after seven days of inactivity."],
    ],
  },
  de: {
    title: "KI-Tiervideo aus einem Hunde- oder Katzenfoto erstellen",
    description: "Erstelle ein einminütiges Tiervideo in 1080p mit Musik für 19,99 USD. Für 10 USD mehr gibt es 18 Comicseiten dazu. Premium bietet 2 Minuten und 24 Seiten.",
    headline: "Dein Tier bewegt sich im KI-Video",
    sampleTitle: "Milo in Bewegung",
    shortCaption: "Milos Lauf · 30 s",
    pitch: "Wähle eine Bewegung und Musik für dein einminütiges MP4-Video. Mit einem Comic können bis zu fünf Tiere gemeinsam auftreten.",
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
      ["Wie animiere ich ein Hunde- oder Katzenfoto?", "Wähle ein JPG, PNG oder WebP bis 25 MB, Bewegung, Länge und Musik. Prüfe dein Video oder gestalte auch einen Comic und bezahle einmal."],
      ["Was verändert die KI?", "LTX-2.3 Fast animiert bei einem Tier dein Foto. Bei mehreren Tieren beginnt jede Szene mit dem Gruppenbild vom Vorschaucover. Fellmuster und Bewegungen können variieren."],
      ["Kann ich das Video herunterladen?", "Ja. Öffne innerhalb von 24 Stunden nach dem Start das Videostudio in deiner Bestellung. Speichere die MP4 mit oder ohne Musik. Nutze für eigene Musik denselben Browser."],
      ["Welche Videolängen sind enthalten?", "Das Einzelvideo und das Paket Comic + Video bieten 1 Minute, Premium bietet 2 Minuten. Alle Videos sind in 1080p. Es gelten Tageslimits."],
      ["Was passiert mit meinem Foto?", "Wir senden das verkleinerte Foto und deine Bewegungsangaben an fal. Die Szenen sind privat. Dieser Browser speichert sie, bis du sie löschst oder nach sieben Tagen Inaktivität zurückkehrst."],
    ],
  },
  fr: {
    title: "Générateur de vidéos IA pour chien ou chat à partir d’une photo",
    description: "Créez une vidéo de 1 minute en 1080p avec musique pour 19,99 USD. Ajoutez une BD de 18 pages pour 10 USD. Le pack Premium offre 2 minutes et 24 pages.",
    headline: "Votre animal s’anime en vidéo IA",
    sampleTitle: "Milo prend vie",
    shortCaption: "La course de Milo · 30 s",
    pitch: "Choisissez un mouvement et une musique pour votre MP4 de 1 minute. Avec une BD, réunissez jusqu’à cinq animaux dans la vidéo.",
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
      ["Comment animer une photo de mon chien ou de mon chat ?", "Choisissez un fichier JPG, PNG ou WebP de 25 Mo maximum, puis le mouvement, la durée et la musique. Vérifiez les réglages et ajoutez une BD si vous le souhaitez avant le paiement unique."],
      ["Que change l’IA ?", "LTX-2.3 Fast anime votre photo pour un seul animal. Pour plusieurs animaux, chaque scène reprend le portrait de groupe de la couverture de l’aperçu. Le pelage et les mouvements peuvent varier."],
      ["Puis-je télécharger la vidéo ?", "Oui. Ouvrez le studio depuis votre commande dans les 24 heures suivant le lancement. Téléchargez le MP4 avec ou sans musique. Gardez le même navigateur pour votre musique personnelle."],
      ["Quelles durées sont incluses ?", "La vidéo seule et le pack BD + vidéo incluent 1 minute. Le pack Premium offre 2 minutes. Toutes les vidéos sont en 1080p. Des limites quotidiennes s’appliquent."],
      ["Où va ma photo ?", "Nous transmettons la photo redimensionnée et les indications de mouvement à fal. Les scènes restent privées. Le navigateur les conserve jusqu’à leur suppression ou votre retour après sept jours d’inactivité."],
    ],
  },
  "pt-br": {
    title: "Gerador de vídeo com IA a partir de uma foto do seu pet",
    description: "Crie um vídeo de 1 minuto em 1080p com música por US$ 19,99. Adicione um gibi de 18 páginas por US$ 10. O Premium inclui 2 minutos e 24 páginas.",
    headline: "Veja seu pet em ação com IA",
    sampleTitle: "Veja o Milo em ação",
    shortCaption: "A corrida do Milo · 30 s",
    pitch: "Escolha o movimento e a música para seu MP4 de 1 minuto. Com o gibi, você pode reunir até cinco pets no vídeo.",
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
      ["Como animar uma foto do meu cachorro ou gato?", "Escolha um JPG, PNG ou WebP de até 25 MB, o movimento, a duração e a música. Confira as opções e, se quiser, personalize o gibi antes de pagar uma vez."],
      ["O que a IA muda?", "Para um pet, o LTX-2.3 Fast anima a foto. Para vários pets, cada cena começa com a ilustração do grupo na capa da prévia. A pelagem e os movimentos podem variar."],
      ["Posso baixar o vídeo?", "Sim. Abra o editor pelo pedido em até 24 horas após o início. Salve o MP4 com ou sem música. Use o mesmo navegador para manter sua música personalizada."],
      ["Quais durações estão incluídas?", "O vídeo avulso e o pacote Gibi + vídeo incluem 1 minuto. O Premium inclui 2 minutos. Todos os vídeos são em 1080p. Há limites diários."],
      ["Para onde vai a minha foto?", "Enviamos a foto redimensionada e as instruções de movimento à fal. As cenas são privadas. O navegador as mantém até você apagá-las ou voltar após sete dias de inatividade."],
    ],
  },
  es: {
    title: "Generador de videos con IA a partir de una foto de tu mascota",
    description: "Crea un video de 1 minuto en 1080p con música por 19.99 USD. Añade un cómic de 18 páginas por 10 USD. El paquete Premium incluye 2 minutos y 24 páginas.",
    headline: "Mira a tu mascota en acción con IA",
    sampleTitle: "Mira a Milo en acción",
    shortCaption: "La carrera de Milo · 30 s",
    pitch: "Elige el movimiento y la música para tu MP4 de 1 minuto. Con el cómic puedes reunir hasta cinco mascotas en el video.",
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
      ["¿Cómo animo una foto de mi perro o gato?", "Elige un JPG, PNG o WebP de hasta 25 MB, el movimiento, la duración y la música. Revisa el video y, si quieres, personaliza un cómic antes del pago único."],
      ["¿Qué cambia la IA?", "Para una mascota, LTX-2.3 Fast anima tu foto. Para varias, cada escena empieza con la ilustración de grupo de la portada de tu vista previa. El pelaje y los movimientos pueden variar."],
      ["¿Puedo descargar el video?", "Sí. Abre el editor desde tu pedido en las 24 horas siguientes al inicio. Guarda el MP4 con o sin música. Usa el navegador original para conservar tu música personalizada."],
      ["¿Qué duraciones están incluidas?", "El video individual y el paquete Cómic + video incluyen 1 minuto. El paquete Premium incluye 2 minutos. Todos los videos son en 1080p. Hay límites diarios."],
      ["¿A dónde va mi foto?", "Enviamos a fal la foto ajustada y las instrucciones de movimiento. Las escenas son privadas. Tu navegador las conserva hasta que las borres o vuelvas después de siete días de inactividad."],
    ],
  },
};
