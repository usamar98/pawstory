import type { Locale } from "@/lib/core";

export const moviePath = (locale: Locale) => `/${locale}/pet-video-maker`;
export const sampleMovie = "/video/milo.mp4";
export const samplePoster = "/art/milo-movie.webp";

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
    title: "Free Pet Video Maker from Photos with Music",
    description: "Turn up to six dog or cat photos into a short video with music, your pet’s name and a personal message. Make and download it free, right in your browser.",
    headline: "Turn pet photos into a movie",
    pitch: "That midair leap. The nap that took over the sofa. Give your favorite moments a soundtrack and a closing line of your own.",
    cta: "Make a free video",
    sample: "Milo’s day in nine seconds",
    transcript: "Example video with instrumental music. Three photos show Milo the corgi running through flowers, sitting on the sofa and watching the sunset by the sea.",
    heading: "Three ways to tell their story",
    ideas: [
      ["A birthday in six photos", "Start with the earliest photo you have. Add a favorite toy, a muddy walk and that look they give you when they hear a treat bag. Finish with today’s portrait, the Confetti style and a birthday wish."],
      ["From first hello to home", "Pair a shy first-day photo with one of your pet asleep in their favorite spot. Pick the Album style and a gentle tune. Try a final line like “You took the sofa. You can keep it.”"],
      ["A little keepsake", "For a pet memorial video, choose photos of the everyday details you miss, from a paw on your knee to a familiar window seat. Try Starlight with no music, and close with a nickname only your family used."],
    ],
    questions: "Making and saving your pet video",
    answers: [
      ["How do I make a video of my dog or cat?", "Choose one to six photos and use the arrows to put them in order. Type your pet’s name, choose a look and a soundtrack, then make your video. Play the finished movie here and download it to your phone or computer. You can change any setting and make another version for free."],
      ["Can I make a movie with one photo?", "Yes. One picture gets six seconds of gentle motion. From two photos onward, each picture gets three seconds. Six photos make an 18-second movie. The original picture stays whole, including ears and tails at the edges."],
      ["Which photos and formats work best?", "Use bright JPG, PNG or WebP photos, up to 25 MB each. Choose portrait for a phone screen or square for a social post. Photos and captions become part of the exported video. You can share the file directly without sending a PawStory link."],
      ["Is the video maker private and free?", "Yes. Your video photos and message stay in this browser. No account, card or comic purchase is required. Download before closing or refreshing the page because we don’t keep a copy."],
      ["Will I get an MP4?", "PawStory makes an MP4 when your browser can encode it and uses WebM when available otherwise. If export is unavailable, try an updated browser, switch off music or use a computer. The video is a moving photo album. Your pet’s face and markings stay as you photographed them."],
    ],
  },
  de: {
    title: "Kostenloses Tiervideo aus Fotos mit Musik erstellen",
    description: "Erstelle aus bis zu sechs Hunde- oder Katzenfotos ein Video mit Musik, Namen und einer persönlichen Botschaft. Kostenlos direkt im Browser herunterladen.",
    headline: "Ein Film aus deinen Tierfotos",
    pitch: "Der Sprung über die Wiese. Das Nickerchen quer übers Sofa. Gib euren schönsten Momenten Musik und eine persönliche Schlusszeile.",
    cta: "Gratis Video erstellen",
    sample: "Milos Tag in neun Sekunden",
    transcript: "Beispielvideo mit Instrumentalmusik. Drei Fotos zeigen Corgi Milo auf einer Blumenwiese, auf dem Sofa und bei Sonnenuntergang am Meer.",
    heading: "Drei Ideen für eure Geschichte",
    ideas: [
      ["Ein Geburtstag in sechs Bildern", "Beginne mit dem ältesten Foto, das du hast. Zeige das liebste Spielzeug, einen Spaziergang und den Blick, wenn die Leckerlitüte raschelt. Schließe mit einem aktuellen Porträt, Konfetti und einem Geburtstagsgruß."],
      ["Vom ersten Blick bis nach Hause", "Kombiniere ein schüchternes Foto vom ersten Tag mit dem Lieblingsschlafplatz von heute. Wähle Album und sanfte Musik. Als letzte Zeile passt etwa „Das Sofa gehört jetzt dir.“"],
      ["Eine kleine Erinnerung", "Zeige die Dinge, die dir fehlen, etwa die Pfote auf deinem Knie oder den Platz am Fenster. Wähle Sternenlicht ohne Musik und zum Schluss einen Kosenamen, den nur ihr kennt."],
    ],
    questions: "So erstellst und speicherst du dein Tiervideo",
    answers: [
      ["Wie erstelle ich ein Video von meinem Hund oder meiner Katze?", "Wähle ein bis sechs Fotos und ordne sie mit den Pfeilen. Gib den Namen deines Tiers ein und wähle Stil und Musik. Erstelle den Film, schau ihn dir an und lade ihn auf dein Gerät herunter. Weitere Versionen sind kostenlos."],
      ["Reicht ein einziges Foto?", "Ja. Ein einzelnes Bild bewegt sich sechs Sekunden lang sanft. Ab zwei Fotos siehst du jedes Bild drei Sekunden. Sechs ergeben einen Film von 18 Sekunden. Auch Ohren und Schwanz am Bildrand bleiben sichtbar."],
      ["Welche Bilder eignen sich?", "Nutze helle JPG-, PNG- oder WebP-Fotos bis 25 MB pro Bild. Hochformat passt auf den Handybildschirm, das Quadrat in einen Beitrag. Die Botschaft wird mitgespeichert, sodass du die Datei direkt teilen kannst."],
      ["Ist mein Video privat und kostenlos?", "Ja. Die Fotos für den Film und deine Nachricht bleiben in deinem Browser. Du brauchst weder Konto noch Karte oder Comic. Speichere die Datei, bevor du die Seite schließt oder neu lädst."],
      ["Bekomme ich eine MP4-Datei?", "Wenn dein Browser es unterstützt, erhältst du MP4, sonst nach Möglichkeit WebM. Bei Problemen versuche es ohne Musik, mit einem aktuellen Browser oder am Computer. Der Film zeigt deine Originalfotos als bewegtes Album."],
    ],
  },
  fr: {
    title: "Créer une vidéo de son animal avec photos et musique",
    description: "Transformez jusqu’à six photos de votre chat ou chien en vidéo avec musique, prénom et message. Création et téléchargement gratuits dans votre navigateur.",
    headline: "Vos photos deviennent un petit film",
    pitch: "Ce saut dans les fleurs. Cette sieste en travers du canapé. Ajoutez une mélodie et quelques mots à vos moments préférés.",
    cta: "Créer ma vidéo gratuite",
    sample: "La journée de Milo en neuf secondes",
    transcript: "Exemple en musique, sans paroles. Trois photos montrent Milo le corgi dans les fleurs, sur le canapé et au bord de la mer au coucher du soleil.",
    heading: "Trois idées pour raconter son histoire",
    ideas: [
      ["Un anniversaire en six photos", "Commencez par sa première photo. Ajoutez son jouet préféré, une balade et son regard quand le sachet de friandises s’ouvre. Terminez par un portrait récent, des confettis et un petit mot."],
      ["Le premier jour à la maison", "Associez un cliché timide du premier jour à une photo où votre compagnon dort à sa place préférée. Choisissez Album et une musique douce. Finissez par « Le canapé est à toi maintenant. »"],
      ["Un souvenir précieux", "Pour un hommage, choisissez ces détails qui vous manquent, sa patte sur votre genou ou sa place à la fenêtre. Essayez le ciel étoilé sans musique, avec son petit surnom pour dernier mot."],
    ],
    questions: "Créer et enregistrer la vidéo de votre animal",
    answers: [
      ["Comment faire une vidéo de mon chat ou de mon chien ?", "Ajoutez une à six photos et changez leur ordre avec les flèches. Saisissez son prénom, choisissez un style et une mélodie. Créez votre film, regardez-le puis téléchargez-le sur votre téléphone ou ordinateur. Vous pouvez essayer plusieurs versions gratuitement."],
      ["Une seule photo suffit-elle ?", "Oui. Un seul cliché est animé en douceur pendant six secondes. À partir de deux photos, comptez trois secondes par image, soit 18 secondes pour six photos. Même les oreilles en bord de cadre restent visibles."],
      ["Quel format choisir ?", "Utilisez des images lumineuses en JPG, PNG ou WebP de 25 Mo maximum chacune. Le portrait convient au téléphone, le carré aux publications. Le message fait partie du film et le fichier se partage directement."],
      ["Est-ce gratuit et privé ?", "Oui. Les photos et le message de votre vidéo restent dans votre navigateur. Aucun compte, carte ou achat de BD nécessaire. Téléchargez votre film avant de fermer ou d’actualiser la page."],
      ["Le fichier sera-t-il en MP4 ?", "Si votre navigateur le permet, vous recevrez un MP4. Sinon, le format WebM est utilisé si disponible. En cas de souci, essayez sans musique, sur un navigateur récent ou sur ordinateur. L’album animé conserve vos photos originales."],
    ],
  },
  "pt-br": {
    title: "Criar vídeo de pet com fotos e música grátis",
    description: "Faça um vídeo com até seis fotos do seu cachorro ou gato, música, nome e mensagem. Crie e baixe de graça no navegador, sem cadastro.",
    headline: "As fotos do seu pet viram um filme",
    pitch: "Aquele pulo no jardim. A soneca que ocupou o sofá inteiro. Dê uma trilha sonora aos seus momentos favoritos e termine com um recado só seu.",
    cta: "Criar vídeo grátis",
    sample: "O dia de Milo em nove segundos",
    transcript: "Exemplo com música instrumental. Três fotos mostram Milo, o corgi, correndo entre flores, no sofá e à beira-mar ao pôr do sol.",
    heading: "Três ideias para contar a história dele",
    ideas: [
      ["Um aniversário em seis fotos", "Comece pela foto mais antiga. Mostre o brinquedo preferido, um passeio e o olhar de quem ouviu o pacote de petiscos. Termine com uma foto de hoje, confete e uma mensagem de aniversário."],
      ["Do primeiro olhar até hoje", "Junte uma foto tímida do primeiro dia com outra do seu pet dormindo no canto favorito. Escolha Álbum, uma música suave e uma frase como “O sofá agora é seu.”"],
      ["Uma lembrança especial", "Para homenagear um pet, escolha pequenos detalhes que deixam saudade, como a patinha no colo ou o cantinho na janela. Use Céu estrelado sem música e termine com o apelido que só a família conhece."],
    ],
    questions: "Como criar e salvar o vídeo do seu pet",
    answers: [
      ["Como fazer um vídeo do meu cachorro ou gato?", "Escolha de uma a seis fotos e mude a ordem com as setas. Digite o nome do pet, escolha um visual e uma música. Crie o vídeo, assista e baixe no celular ou computador. Dá para fazer outras versões de graça."],
      ["Posso usar uma foto só?", "Sim. Uma foto ganha seis segundos de movimento suave. Com duas ou mais, cada imagem dura três segundos. Seis fotos viram um vídeo de 18 segundos. Até as orelhas na beirada da foto ficam visíveis."],
      ["Qual formato devo escolher?", "Prefira fotos claras em JPG, PNG ou WebP de até 25 MB cada. Use o formato vertical para celular ou o quadrado para uma publicação. A mensagem fica no próprio vídeo, pronto para compartilhar."],
      ["É grátis e privado?", "Sim. As fotos e a mensagem do vídeo ficam no seu navegador. Você não precisa de cadastro, cartão nem de comprar um gibi. Baixe o arquivo antes de fechar ou recarregar a página."],
      ["O arquivo é MP4?", "Se o navegador aceitar, o vídeo sai em MP4. Caso contrário, usamos WebM quando disponível. Se não funcionar, tente sem música, em outro navegador atualizado ou no computador. O álbum animado mantém as fotos originais."],
    ],
  },
  es: {
    title: "Crear videos de mascotas con fotos y música gratis",
    description: "Haz un video con hasta seis fotos de tu perro o gato. Añade música, su nombre y un mensaje personal. Créalo y descárgalo gratis desde tu navegador.",
    headline: "Convierte sus fotos en una película",
    pitch: "Ese salto entre las flores. La siesta que ocupó todo el sillón. Ponle música a tus recuerdos favoritos y cierra con un mensaje tuyo.",
    cta: "Crear video gratis",
    sample: "El día de Milo en nueve segundos",
    transcript: "Ejemplo con música instrumental. Tres fotos muestran a Milo, el corgi, corriendo entre flores, en el sillón y en la playa al atardecer.",
    heading: "Tres ideas para contar su historia",
    ideas: [
      ["Un cumpleaños en seis fotos", "Empieza con su primera foto. Agrega su juguete favorito, un paseo y esa cara que pone al oír la bolsa de premios. Termina con un retrato de hoy, confeti y una felicitación."],
      ["Desde el primer día en casa", "Combina una foto tímida del día que llegó con una de tu mascota dormida en su rincón favorito. Elige Álbum y una melodía suave. Prueba con “El sillón ya es tuyo.”"],
      ["Un recuerdo especial", "Para recordar a una mascota, elige los detalles que extrañas, como su patita sobre tu rodilla o su sitio en la ventana. Prueba Noche estrellada sin música y termina con el apodo que solo usaba tu familia."],
    ],
    questions: "Cómo crear y guardar el video de tu mascota",
    answers: [
      ["¿Cómo hago un video de mi perro o gato?", "Elige de una a seis fotos y ordénalas con las flechas. Escribe el nombre de tu mascota y elige un estilo y una canción. Crea el video, míralo y descárgalo a tu celular o computadora. Puedes hacer más versiones gratis."],
      ["¿Puedo usar una sola foto?", "Sí. Con una foto tendrás seis segundos de movimiento suave. A partir de dos, cada foto dura tres segundos. Con seis fotos obtienes un video de 18 segundos. Hasta las orejas en las orillas se ven completas."],
      ["¿Qué formato me conviene?", "Usa fotos claras en JPG, PNG o WebP de hasta 25 MB cada una. El formato vertical queda bien en el celular y el cuadrado en publicaciones. Tu mensaje se guarda en el video para compartirlo directamente."],
      ["¿Es privado y gratuito?", "Sí. Las fotos y el mensaje del video permanecen en tu navegador. No necesitas cuenta, tarjeta ni comprar un cómic. Descarga el archivo antes de cerrar o actualizar la página."],
      ["¿Recibiré un MP4?", "Si tu navegador lo permite, recibirás un MP4. De lo contrario, se usa WebM cuando esté disponible. Si hay problemas, prueba sin música, con un navegador actualizado o en la computadora. El álbum animado conserva tus fotos originales."],
    ],
  },
};
