import type { Locale } from "@/lib/core";

export const moviePath = (locale: Locale) => `/${locale}/pet-video-maker`;
export const sampleMovie = "/video/milo.mp4";
export const samplePoster = "/art/milo-movie.webp";
export const sampleDate = "2026-12-20T14:30:49Z";

type VideoPage = {
  title: string;
  description: string;
  headline: string;
  pitch: string;
  cta: string;
  sample: string;
  transcript: string;
  heading: string;
  ideas: [string, string][];
  questions: string;
  answers: [string, string][];
};

export const videoCopy: Record<Locale, VideoPage> = {
  en: {
    title: "AI Pet Video Generator from a Dog or Cat Photo",
    description: "Turn one photo of your dog or cat into a five-second AI video. Choose a head tilt, a playful run or a slow blink, then download a silent 720p MP4.",
    headline: "See your pet move in an AI video",
    pitch: "One photo is enough. Pick the curious tilt of a head, a run straight to you or a sleepy blink. AI creates the movement, and you can save the clip to your phone.",
    cta: "Make an AI video",
    sample: "Milo’s run · AI video from one photo",
    transcript: "A silent AI video of Milo, a corgi in a red bandana, running toward the camera through a sunny meadow of yellow and white flowers.",
    heading: "Which photo works best?",
    ideas: [
      ["A curious head tilt", "Choose a portrait with both eyes in focus and space around the ears. That little tilt looks most natural when your pet is already looking at you."],
      ["A playful run", "Try an outdoor shot at paw level. Keep all four legs in view and leave some open ground in front of your pet."],
      ["A slow blink", "Use a relaxed close-up by a window. Soft light makes the small movements around the eyes and whiskers easier to see."],
    ],
    questions: "Making and saving your AI pet video",
    answers: [
      ["How can I animate a photo of my dog or cat?", "Choose a single JPG, PNG or WebP up to 25 MB. Pick a movement and a format, confirm permission to use the photo and start generation. Keep the tab open while fal creates the video."],
      ["What does the AI change?", "Wan 2.2 Turbo on fal uses your photo as the first frame and generates the movement that follows. Markings, paws and scenery may change slightly. For best results, choose a clear picture of one pet without people."],
      ["Can I download the video?", "Yes. You get a silent 720p MP4 about five seconds long. Choose portrait for stories, square for posts or landscape for wide screens. A different shape can crop the edges. Save the MP4 before you leave."],
      ["Is it free?", "Yes, while daily slots last. No signup, card or comic purchase is required. There are also limits per browser and network. Watching Milo’s example uses no slots."],
      ["Where does my photo go?", "PawStory resizes your photo and sends it to fal for this clip. We don’t add the photo to your comic library or publish the video. This tab can retrieve the result for up to 30 minutes after you start."],
    ],
  },
  de: {
    title: "KI-Tiervideo aus einem Hunde- oder Katzenfoto erstellen",
    description: "Erstelle aus einem Foto deines Hundes oder deiner Katze ein fünfsekündiges KI-Video. Wähle eine Bewegung und lade den stummen Clip als MP4 in 720p herunter.",
    headline: "Dein Tier bewegt sich im KI-Video",
    pitch: "Ein Foto genügt. Dein Tier neigt neugierig den Kopf, flitzt auf dich zu oder blinzelt verschlafen. Wähle die Bewegung und speichere das KI-Video auf deinem Handy.",
    cta: "KI-Video erstellen",
    sample: "Milos Lauf · KI-Video aus einem Foto",
    transcript: "In diesem stummen KI-Video läuft Corgi Milo mit einem roten Halstuch über eine sonnige Wiese voller gelber und weißer Blumen auf die Kamera zu.",
    heading: "Welches Foto passt am besten?",
    ideas: [
      ["Neugierig den Kopf neigen", "Wähle ein Porträt mit scharfen Augen und etwas Platz um die Ohren. Der Blick in die Kamera wirkt besonders natürlich."],
      ["Fröhlich losflitzen", "Fotografiere draußen auf Pfotenhöhe. Alle vier Beine sollten zu sehen sein, mit Platz zum Laufen vor deinem Tier."],
      ["Langsam blinzeln", "Eine entspannte Nahaufnahme am Fenster ist ideal. Weiches Licht macht feine Bewegungen an Augen und Schnurrhaaren sichtbar."],
    ],
    questions: "Dein KI-Tiervideo erstellen und speichern",
    answers: [
      ["Wie animiere ich ein Hunde- oder Katzenfoto?", "Wähle ein JPG, PNG oder WebP bis 25 MB, eine Bewegung und ein Format. Bestätige, dass du das Foto verwenden darfst. Starte die Erstellung und lass den Tab offen, während fal das Video erzeugt."],
      ["Was verändert die KI?", "Wan 2.2 Turbo auf fal nutzt dein Foto als erstes Bild und erzeugt die Bewegung. Fellzeichnung, Pfoten und Umgebung können leicht abweichen. Nimm ein klares Bild eines einzelnen Tiers ohne Menschen."],
      ["Kann ich das Video herunterladen?", "Ja, als stumme MP4 in 720p mit etwa fünf Sekunden Länge. Hochformat passt zu Storys, ein Quadrat zu Beiträgen und Querformat zu breiten Bildschirmen. Ein Formatwechsel kann den Rand beschneiden. Speichere den Clip vor dem Verlassen der Seite."],
      ["Ist es kostenlos?", "Ja, solange das Tageskontingent reicht. Du brauchst weder Konto noch Karte oder Comic. Pro Browser und Netzwerk gelten zusätzliche Grenzen. Milos Beispiel kannst du jederzeit ansehen."],
      ["Was passiert mit meinem Foto?", "PawStory verkleinert das Foto und sendet es für den Clip an fal. Es kommt nicht in deine Comic-Sammlung. Das Video bleibt privat und lässt sich in diesem Tab bis zu 30 Minuten nach dem Start abrufen."],
    ],
  },
  fr: {
    title: "Générateur de vidéos IA pour chien ou chat à partir d’une photo",
    description: "Animez une photo de votre chien ou chat avec l’IA. Choisissez un mouvement et téléchargez une vidéo silencieuse de cinq secondes en MP4 720p.",
    headline: "Votre animal s’anime en vidéo IA",
    pitch: "Une seule photo suffit. Une tête qui se penche, une course vers vous ou un regard endormi… Choisissez le mouvement et enregistrez la vidéo sur votre téléphone.",
    cta: "Créer ma vidéo IA",
    sample: "La course de Milo · Vidéo IA à partir d’une photo",
    transcript: "Dans cette vidéo IA sans son, Milo, un corgi au foulard rouge, court vers la caméra dans un pré ensoleillé parsemé de fleurs jaunes et blanches.",
    heading: "Quelle photo choisir ?",
    ideas: [
      ["La tête penchée", "Choisissez un portrait avec les deux yeux bien nets et de la place autour des oreilles. Le regard vers l’objectif rend le mouvement plus naturel."],
      ["Une course joyeuse", "Photographiez votre animal dehors, à hauteur de pattes. Gardez les quatre pattes dans le cadre et laissez du terrain devant lui."],
      ["Un clignement lent", "Essayez un gros plan près d’une fenêtre. La lumière douce révèle les petits mouvements des yeux et des moustaches."],
    ],
    questions: "Créer et enregistrer votre vidéo IA",
    answers: [
      ["Comment animer une photo de mon chien ou de mon chat ?", "Choisissez un seul fichier JPG, PNG ou WebP de 25 Mo maximum, un mouvement et un format. Confirmez vos droits sur la photo et lancez la création. Gardez l’onglet ouvert pendant que fal génère la vidéo."],
      ["Que change l’IA ?", "Wan 2.2 Turbo sur fal utilise la photo comme première image et génère la suite du mouvement. Le pelage, les pattes et le décor peuvent varier légèrement. Préférez une photo nette d’un seul animal sans personne dans le cadre."],
      ["Puis-je télécharger la vidéo ?", "Oui, au format MP4 720p, sans son, pour environ cinq secondes. Choisissez le portrait pour une story, le carré pour une publication ou le paysage pour un grand écran. Un changement de format peut rogner les bords. Enregistrez la vidéo avant de partir."],
      ["Est-ce gratuit ?", "Oui, dans la limite du quota quotidien. Aucun compte, carte ou achat de BD nécessaire. Des limites s’appliquent aussi par navigateur et par réseau. Regarder Milo ne consomme aucun crédit."],
      ["Où va ma photo ?", "PawStory redimensionne la photo et l’envoie à fal pour cette vidéo. La photo n’est pas ajoutée à votre collection de BD et la vidéo reste privée. Cet onglet permet de récupérer la vidéo pendant les 30 minutes qui suivent le lancement."],
    ],
  },
  "pt-br": {
    title: "Gerador de vídeo com IA a partir de uma foto do seu pet",
    description: "Anime uma foto do seu cachorro ou gato com IA. Escolha o movimento e baixe um vídeo de cinco segundos em MP4, sem som, com resolução de 720p.",
    headline: "Veja seu pet em ação com IA",
    pitch: "Basta uma foto. Seu pet pode inclinar a cabeça, correr até você ou piscar com sono. Escolha o movimento e salve o vídeo no celular.",
    cta: "Criar vídeo com IA",
    sample: "A corrida do Milo · Vídeo com IA a partir de uma foto",
    transcript: "Neste vídeo sem som gerado por IA, Milo, um corgi de bandana vermelha, corre em direção à câmera por um campo ensolarado com flores amarelas e brancas.",
    heading: "Qual foto funciona melhor?",
    ideas: [
      ["Cabeça inclinada", "Escolha um retrato com os olhos em foco e espaço ao redor das orelhas. O movimento fica natural quando o pet olha para a câmera."],
      ["Corrida divertida", "Tire uma foto ao ar livre na altura das patas. Mostre as quatro patas e deixe espaço livre à frente do pet."],
      ["Piscada tranquila", "Use uma foto de perto, ao lado da janela. A luz suave destaca os movimentos dos olhos e dos bigodes."],
    ],
    questions: "Criar e salvar o vídeo do seu pet",
    answers: [
      ["Como animar uma foto do meu cachorro ou gato?", "Escolha uma imagem JPG, PNG ou WebP de até 25 MB, um movimento e um formato. Confirme a autorização para usar a foto e comece. Deixe a aba aberta enquanto a fal gera o vídeo."],
      ["O que a IA muda?", "O Wan 2.2 Turbo da fal usa a foto como primeiro quadro e cria os movimentos seguintes. A pelagem, as patas e o cenário podem variar um pouco. Prefira uma foto nítida de um pet só, sem pessoas."],
      ["Posso baixar o vídeo?", "Sim. É um MP4 em 720p, sem som, de cerca de cinco segundos. Use o formato vertical para stories, o quadrado para posts ou o horizontal para telas largas. A troca de formato pode cortar as bordas. Salve antes de sair."],
      ["É grátis?", "Sim, enquanto houver vagas no dia. Dispensa cadastro, cartão ou compra de gibi. Há limites por navegador e por rede. Ver o exemplo do Milo não usa uma vaga."],
      ["Para onde vai a minha foto?", "A PawStory redimensiona a foto e a envia à fal para criar o vídeo. A foto fica fora da sua biblioteca de gibis e o vídeo permanece privado. Esta aba permite recuperar o vídeo por até 30 minutos após o início."],
    ],
  },
  es: {
    title: "Generador de videos con IA a partir de una foto de tu mascota",
    description: "Anima una foto de tu perro o gato con IA. Elige el movimiento y descarga un video de cinco segundos en MP4, sin sonido y con resolución de 720p.",
    headline: "Mira a tu mascota en acción con IA",
    pitch: "Una foto basta. Tu mascota puede ladear la cabeza, correr hacia ti o parpadear con sueño. Elige el movimiento y guarda el video en tu celular.",
    cta: "Crear video con IA",
    sample: "La carrera de Milo · Video con IA a partir de una foto",
    transcript: "En este video sin sonido creado con IA, Milo, un corgi con pañuelo rojo, corre hacia la cámara en un campo soleado con flores amarillas y blancas.",
    heading: "¿Qué foto funciona mejor?",
    ideas: [
      ["Cabeza ladeada", "Elige un retrato donde los ojos se vean nítidos y haya espacio alrededor de las orejas. El gesto se ve natural si tu mascota mira a la cámara."],
      ["Una carrera alegre", "Toma una foto al aire libre a la altura de las patas. Incluye las cuatro patas y deja espacio frente a tu mascota."],
      ["Un parpadeo lento", "Prueba un primer plano cerca de una ventana. La luz suave resalta los pequeños movimientos de los ojos y los bigotes."],
    ],
    questions: "Cómo crear y guardar tu video con IA",
    answers: [
      ["¿Cómo animo una foto de mi perro o gato?", "Elige una sola imagen JPG, PNG o WebP de hasta 25 MB, un movimiento y un formato. Confirma que puedes usar la foto y empieza a crear. Deja abierta la pestaña mientras fal genera el video."],
      ["¿Qué cambia la IA?", "Wan 2.2 Turbo en fal usa la foto como primer cuadro y genera el movimiento que sigue. El pelaje, las patas y el entorno pueden variar un poco. Usa una foto clara de una sola mascota, sin personas."],
      ["¿Puedo descargar el video?", "Sí. Recibes un MP4 en 720p de unos cinco segundos sin sonido. Usa el formato vertical para historias, el cuadrado para publicaciones o el horizontal para pantallas anchas. Cambiar el formato puede recortar los bordes. Guárdalo antes de salir."],
      ["¿Es gratis?", "Sí, mientras haya lugares disponibles ese día. No necesitas cuenta, tarjeta ni compra de un cómic. También hay límites por navegador y por red. Ver el ejemplo de Milo no usa un turno."],
      ["¿A dónde va mi foto?", "PawStory ajusta el tamaño de la foto y la envía a fal para crear el video. La foto queda fuera de tu biblioteca de cómics y el video sigue siendo privado. Puedes recuperarlo en esta pestaña hasta 30 minutos después de empezar."],
    ],
  },
};
