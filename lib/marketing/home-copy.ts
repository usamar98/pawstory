import { regionalCopy, type ActiveTheme, type Style } from "../core";
import { adventures, type Adventure } from "../adventures";

type Feature = { title: string; body: string };
type StyleCopy = Feature & { alt: string };

type HomeCopy = {
  title: string;
  description: string;
  hero: [string, string];
  intro: string;
  create: string;
  watch: string;
  closeMovie: string;
  pauseReel: string;
  resumeReel: string;
  poster: string;
  more: string;
  finish: string;
  examples: string;
  guest: string;
  bookAlt: string;
  sampleStory: [string, string];
  example: string;
  galleryTitle: string;
  galleryIntro: string;
  choose: string;
  themes: Record<ActiveTheme, Adventure>;
  processTitle: string;
  steps: [Feature, Feature, Feature];
  transform: Feature & { slider: string; before: string; after: string };
  styleTitle: string;
  styles: Record<Style, StyleCopy>;
  pricingTitle: string;
  pricingHeadline: [string, string];
  pricingIntro: string;
  ordersPaused: string;
  planNames: [string, string, string];
  planTag: string;
  tax: string;
  available: string;
  unavailable: string;
  faqTitle: string;
  faq: Feature[];
  last: Feature;
  landingLinks: string;
};

export const homeCopy = regionalCopy<HomeCopy>({
  en: {
    title: "Personalized Pet Movies from Your Photos",
    description: "Create a personalized 1080p AI movie starring your dog or cat, with narration, subtitles and music. Get a free poster before you order for $49.",
    hero: ["Your pet.", "Their own movie."],
    intro: "Upload a photo and choose an occasion or write a scene. Watch your dog or cat take the lead in a lifelike AI movie.",
    watch: "Watch Milo",
    closeMovie: "Close movie",
    pauseReel: "Pause moving previews", resumeReel: "Resume moving previews",
    poster: "Free photo poster",
    more: "Explore six more adventures",
    finish: "Ready for their big scene?",
    create: "Create my pet’s movie", examples: "See Example Stories", guest: "No account needed",
    bookAlt: "An illustrated pet adventure shown as a finished comic book",
    sampleStory: [
      "From the highest rooftop in town, Milo heard a tiny squeak. Someone needed a hero.",
      "He followed the sound all the way home. One daring dive under the sofa, and his favorite rubber duck was free!",
    ],
    example: "Example", galleryTitle: "Choose a story to make yours",
    galleryIntro: "Pick an idea to start with, or tell us your own when you create your story.", choose: "Choose this story",
    themes: adventures["en"],
    processTitle: "How it works",
    steps: [
      { title: "Start with a photo", body: "Choose your dog or cat and upload one or two clear photos. Pick your favorite." },
      { title: "Give them a mission", body: "Choose a story or describe what your pet does. Add a memory and see your free poster." },
      { title: "Review your movie", body: "Choose any extras and check your total. After payment, we’ll email a private link to your order." },
    ],
    transform: { title: "Same ears. Bigger adventures.", body: "Slide to see how an example pet photo becomes an illustrated character.", slider: "Compare the pet photo with the illustrated character", before: "Pet photo", after: "Illustrated pet" },
    styleTitle: "Pick a look for their story",
    styles: {
      classic: { title: "Classic Comic", body: "Bold ink, bright colors, and plenty of action.", alt: "Example pet illustration with bold comic linework and rich primary colors" },
      cinematic: { title: "Cinematic 3D", body: "Expressive faces and soft, movie-like lighting.", alt: "Example pet in a three-dimensional animated style" },
      watercolor: { title: "Watercolor Storybook", body: "Soft washes and the warmth of a hand-painted book.", alt: "Example pet painted in soft watercolor washes" },
    },
    pricingTitle: "Choose your gift", pricingHeadline: ["Pay once.", "No subscription."],
    pricingIntro: "Preview your pet’s comic cover for free before you buy.",
    planNames: ["Basic", "Premium", "Ultimate Gift Bundle"], planTag: "Recommended",
    tax: "You’ll see the final total, including applicable tax, before you pay.", available: "Preview my cover", unavailable: "Currently unavailable",
    faqTitle: "Good to know",
    ordersPaused: "Paid comic orders are currently unavailable.",
    faq: [
      { title: "What can I try for free?", body: "Create a personalized movie poster with your pet’s photo. You can save it before deciding whether to order the movie." },
      { title: "How many pets can I add?", body: "Each movie stars one pet. Choose one or two photos of the same dog or cat, then pick your favorite for the movie." },
      { title: "What’s in the movie?", body: "Every movie comes in 1080p with narration, subtitles and music. Download your MP4 within 24 hours of generation." },
      { title: "What photos work best?", body: "Use a sharp JPG, PNG, or WebP taken in good light. Include a clear view of your cat or dog’s face. A second angle helps if your pet has distinctive patches or markings." },
      { title: "Can I give it as a gift?", body: "Yes. Use your own email at checkout. When the story is ready, you can create a private gift link and send it to the recipient. All formats are digital." },
      { title: "Who sees my photos?", body: "Your original photos stay private. Our AI providers process them to create your movie. Only share your gift link with people you want to watch it." },
    ],
    last: { title: "Let’s give them their own comic.", body: "Start with a favorite photo. See their illustrated cover before you buy." }, landingLinks: "Find your kind of pet comic",
  },
  de: {
    title: "Persönliche Tierfilme aus deinen Fotos",
    description: "Erstelle einen persönlichen KI-Film in 1080p mit deinem Hund oder deiner Katze, Erzählstimme, Untertiteln und Musik. Das Plakat ist gratis, der Film kostet 49 USD.",
    hero: ["Dein Tier.", "Sein eigener Film."],
    intro: "Lade ein Foto hoch und wähle einen Anlass oder beschreibe eine Szene. Dein Hund oder deine Katze spielt die Hauptrolle in einem realistischen KI-Film.",
    watch: "Milos Film",
    closeMovie: "Film schließen",
    pauseReel: "Vorschauen anhalten", resumeReel: "Vorschauen fortsetzen",
    poster: "Gratis Fotoposter",
    more: "Sechs weitere Abenteuer entdecken",
    finish: "Bereit für den großen Auftritt?",
    create: "Meinen Tierfilm erstellen", examples: "Beispielgeschichten ansehen", guest: "Ohne Kundenkonto",
    bookAlt: "Ein fertig gestalteter Tiercomic mit einem illustrierten Cover",
    sampleStory: [
      "Auf dem höchsten Dach der Stadt hörte Milo ein leises Quietschen. Jemand brauchte einen Helden.",
      "Er folgte dem Geräusch bis nach Hause. Ein beherzter Sprung unters Sofa und seine Lieblingsgummiente war frei!",
    ],
    example: "Beispiel", galleryTitle: "Welche Geschichte passt zu euch?",
    galleryIntro: "Wähle eine Idee aus oder erzähle uns beim Erstellen deine eigene.", choose: "Diese Geschichte wählen",
    themes: adventures["de"],
    processTitle: "So geht’s",
    steps: [
      { title: "Mit einem Foto starten", body: "Wähle Hund oder Katze und lade ein oder zwei klare Fotos hoch. Wähle deinen Favoriten." },
      { title: "Gib deinem Tier eine Aufgabe", body: "Wähle eine Geschichte oder beschreibe die Handlung. Ergänze eine Erinnerung und sieh dir dein Gratisplakat an." },
      { title: "Bestellung prüfen", body: "Wähle auf Wunsch Extras aus und prüfe die Summe. Nach der Zahlung erhältst du einen privaten Link per E-Mail." },
    ],
    transform: { title: "Die gleichen Ohren. Ein neues Abenteuer.", body: "Zieh den Regler, um das Beispielfoto mit der fertigen Comicfigur zu vergleichen.", slider: "Tierfoto und illustrierte Figur vergleichen", before: "Tierfoto", after: "Comicfigur" },
    styleTitle: "Welcher Zeichenstil passt zu euch?",
    styles: {
      classic: { title: "Klassischer Comic", body: "Kräftige Linien, leuchtende Farben und jede Menge Action.", alt: "Beispielbild eines Haustiers mit kräftigen Comiclinien und leuchtenden Farben" },
      cinematic: { title: "3D wie im Kino", body: "Ausdrucksstarke Gesichter und warmes Licht wie im Animationsfilm.", alt: "Dreidimensional illustrierte Haustierfigur" },
      watercolor: { title: "Aquarell-Bilderbuch", body: "Zarte Farbverläufe wie in einem handgemalten Bilderbuch.", alt: "Haustier in sanften Aquarellfarben" },
    },
    pricingTitle: "Wähle dein Comicpaket", pricingHeadline: ["Einmal zahlen.", "Kein Abo."],
    pricingIntro: "Sieh dir das Comiccover mit deinem Tier vor dem Kauf kostenlos an.",
    planNames: ["Basis", "Premium", "Großes Geschenkpaket"], planTag: "Empfohlen",
    tax: "Den Gesamtbetrag inklusive anfallender Steuern siehst du vor der Zahlung.", available: "Cover ansehen", unavailable: "Derzeit nicht verfügbar",
    faqTitle: "Häufige Fragen",
    ordersPaused: "Zurzeit kannst du keinen kostenpflichtigen Comic bestellen.",
    faq: [
      { title: "Was kann ich kostenlos ausprobieren?", body: "Gestalte ein persönliches Filmplakat mit deinem Tierfoto. Du kannst es speichern, bevor du dich für einen Film entscheidest." },
      { title: "Wie viele Tiere kann ich hinzufügen?", body: "Jeder Film zeigt ein Tier. Lade ein oder zwei Fotos desselben Hundes oder derselben Katze hoch und wähle dein Lieblingsfoto aus." },
      { title: "Was ist im Film enthalten?", body: "Jeder Film ist in 1080p und enthält eine Erzählstimme, Untertitel und Musik. Lade die MP4-Datei innerhalb von 24 Stunden nach der Erstellung herunter." },
      { title: "Welche Fotos eignen sich am besten?", body: "Ein gut belichtetes Bild im JPG-, PNG- oder WebP-Format eignet sich am besten. Das Gesicht sollte scharf zu sehen sein. Ein Foto aus einer anderen Perspektive hilft bei besonderen Fellzeichnungen." },
      { title: "Kann ich die Geschichte verschenken?", body: "Ja. Gib beim Bezahlen deine eigene E-Mail-Adresse an. Sobald die Geschichte fertig ist, kannst du einen privaten Geschenklink erstellen und verschicken. Alle Formate sind digital." },
      { title: "Wer sieht meine Fotos?", body: "Deine Originalfotos bleiben privat. Unsere KI-Anbieter verarbeiten sie für deinen Film. Teile den Geschenklink nur mit Personen, die den Film sehen dürfen." },
    ],
    last: { title: "Dein Tier verdient eine eigene Geschichte.", body: "Lade dein Lieblingsfoto hoch und sieh dir das Cover kostenlos an." }, landingLinks: "Weitere Ideen für deinen Tiercomic",
  },
  fr: {
    title: "Films personnalisés à partir de vos photos d’animaux",
    description: "Créez un film IA en 1080p avec votre chien ou chat, narration, sous-titres et musique. L’affiche est gratuite et le film coûte 49 USD.",
    hero: ["Votre animal,", "son propre film."],
    intro: "Ajoutez une photo et choisissez une occasion ou imaginez une scène. Votre chien ou votre chat devient la vedette d’un film IA réaliste.",
    watch: "Voir Milo",
    closeMovie: "Fermer le film",
    pauseReel: "Suspendre le défilement des aperçus", resumeReel: "Reprendre le défilement des aperçus",
    poster: "Affiche photo offerte",
    more: "Découvrir six autres aventures",
    finish: "Prêt pour son grand rôle ?",
    create: "Créer son film", examples: "Voir des exemples de BD", guest: "Sans inscription",
    bookAlt: "Une BD animalière avec sa couverture illustrée",
    sampleStory: [
      "Du haut du plus grand immeuble de la ville, Milo entendit un petit couinement. Quelqu’un avait besoin d’un héros.",
      "Le bruit le ramena jusque chez lui. Un plongeon sous le canapé et son canard en caoutchouc préféré était libre !",
    ],
    example: "Exemple", galleryTitle: "Quelle histoire lui ressemble ?",
    galleryIntro: "Choisissez une idée ou racontez la vôtre au fil de la création.", choose: "Choisir cette aventure",
    themes: adventures["fr"],
    processTitle: "Comment ça marche ?",
    steps: [
      { title: "Commencez par une photo", body: "Choisissez chien ou chat, ajoutez une ou deux photos nettes et sélectionnez votre préférée." },
      { title: "Confiez-lui une mission", body: "Choisissez une histoire ou décrivez l’action. Ajoutez un souvenir et découvrez votre affiche offerte." },
      { title: "Vérifiez votre commande", body: "Ajoutez des options si vous le souhaitez. Vérifiez le total avant de payer et recevez un lien privé par e-mail." },
    ],
    transform: { title: "Les mêmes oreilles, une toute nouvelle histoire", body: "Déplacez le curseur pour passer de la photo d’exemple au personnage illustré.", slider: "Comparer la photo et le personnage illustré", before: "Photo de l’animal", after: "Animal illustré" },
    styleTitle: "À chaque histoire son coup de crayon",
    styles: {
      classic: { title: "BD classique", body: "Des traits francs, des couleurs vives et des scènes pleines d’action.", alt: "Animal dessiné avec des contours marqués et des couleurs vives" },
      cinematic: { title: "Animation 3D", body: "Des regards expressifs et la lumière douce d’un film d’animation.", alt: "Personnage animal illustré dans un style d’animation 3D" },
      watercolor: { title: "Album à l’aquarelle", body: "Des touches de couleur légères, comme dans un album peint à la main.", alt: "Animal illustré à l’aquarelle avec des couleurs douces" },
    },
    pricingTitle: "Choisissez votre formule", pricingHeadline: ["Un seul paiement.", "Sans abonnement."],
    pricingIntro: "Découvrez gratuitement la couverture de la BD de votre animal avant d’acheter.",
    planNames: ["Essentiel", "Premium", "Coffret cadeau"], planTag: "Recommandé",
    tax: "Le montant total, taxes applicables comprises, s’affiche avant le paiement.", available: "Voir ma couverture", unavailable: "Indisponible pour le moment",
    faqTitle: "Vos questions",
    ordersPaused: "Les commandes de BD payantes sont indisponibles pour le moment.",
    faq: [
      { title: "Que puis-je essayer gratuitement ?", body: "Créez une affiche personnalisée avec la photo de votre animal. Vous pouvez la télécharger avant de décider de commander le film." },
      { title: "Combien d’animaux puis-je ajouter ?", body: "Chaque film met en scène un seul animal. Ajoutez une ou deux photos du même chien ou chat et choisissez votre préférée." },
      { title: "Que contient le film ?", body: "Chaque film est en 1080p avec narration, sous-titres et musique. Téléchargez le MP4 dans les 24 heures suivant sa création." },
      { title: "Quelles photos dois-je choisir ?", body: "Privilégiez une photo JPG, PNG ou WebP bien éclairée, avec un visage net. Un deuxième angle peut aider à reproduire les taches particulières du pelage." },
      { title: "Puis-je offrir l’histoire ?", body: "Oui. Saisissez votre propre adresse e-mail lors du paiement. Une fois l’histoire prête, vous pouvez créer un lien cadeau privé et l’envoyer à la personne de votre choix. Tous les formats sont numériques." },
      { title: "Qui peut voir mes photos ?", body: "Vos photos originales restent privées. Nos prestataires d’IA les traitent pour créer le film. Partagez le lien cadeau uniquement avec les personnes de votre choix." },
    ],
    last: { title: "Il est temps de lui donner le premier rôle.", body: "Choisissez une photo que vous aimez et découvrez sa couverture avant l’achat." }, landingLinks: "Trouvez la BD qui lui correspond",
  },
  "pt-br": {
    title: "Filmes personalizados com fotos do seu pet",
    description: "Crie um filme com IA em 1080p do seu cão ou gato, com narração, legendas e música. O pôster é grátis e o filme custa US$ 49.",
    hero: ["Seu pet,", "o filme dele."],
    intro: "Envie uma foto e escolha uma ocasião ou escreva uma cena. Seu cão ou gato ganha o papel principal em um filme realista com IA.",
    watch: "Ver o Milo",
    closeMovie: "Fechar filme",
    pauseReel: "Pausar movimento das prévias", resumeReel: "Retomar movimento das prévias",
    poster: "Pôster com foto grátis",
    more: "Ver mais seis aventuras",
    finish: "Vamos gravar essa aventura?",
    create: "Criar o filme do meu pet", examples: "Ver exemplos de histórias", guest: "Sem cadastro",
    bookAlt: "Gibi de aventura de um pet com capa ilustrada",
    sampleStory: [
      "Do telhado mais alto da cidade, Milo ouviu um guincho bem baixinho. Alguém precisava de um herói.",
      "O som levou Milo de volta para casa. Com um mergulho corajoso debaixo do sofá, ele libertou seu patinho de borracha favorito!",
    ],
    example: "Exemplo", galleryTitle: "Qual história tem a cara do seu pet?",
    galleryIntro: "Escolha uma ideia ou conte a sua durante a criação.", choose: "Escolher essa história",
    themes: adventures["pt-br"],
    processTitle: "Como funciona",
    steps: [
      { title: "Comece com uma foto", body: "Escolha cão ou gato, envie uma ou duas fotos nítidas e selecione a favorita." },
      { title: "Dê uma missão ao seu pet", body: "Escolha uma história ou descreva a ação. Acrescente uma lembrança e veja seu pôster grátis." },
      { title: "Confira o pedido", body: "Escolha os extras que quiser e confira o total. Após o pagamento, você recebe um link privado por e-mail." },
    ],
    transform: { title: "As mesmas orelhas, outra aventura", body: "Arraste para comparar a foto de exemplo com o personagem ilustrado.", slider: "Comparar a foto do pet com o desenho", before: "Foto do pet", after: "Personagem ilustrado" },
    styleTitle: "Escolha o traço da história",
    styles: {
      classic: { title: "Quadrinho Clássico", body: "Contornos marcantes, cores fortes e muita ação.", alt: "Exemplo de pet com traço de quadrinho e cores fortes" },
      cinematic: { title: "Animação 3D", body: "Expressões cheias de vida e luz suave de filme.", alt: "Exemplo de personagem pet em estilo de animação 3D" },
      watercolor: { title: "Livro em Aquarela", body: "Cores suaves com o encanto de um livro pintado à mão.", alt: "Exemplo de pet ilustrado em tons suaves de aquarela" },
    },
    pricingTitle: "Escolha seu pacote", pricingHeadline: ["Pague uma vez.", "Sem assinatura."],
    pricingIntro: "Veja grátis a capa do gibi do seu pet antes de comprar.",
    planNames: ["Básico", "Premium", "Pacote Presente"], planTag: "Recomendado",
    tax: "O total com os impostos aplicáveis aparece antes do pagamento.", available: "Ver minha capa", unavailable: "Indisponível no momento",
    faqTitle: "Perguntas frequentes",
    ordersPaused: "No momento, os pedidos de gibis pagos estão indisponíveis.",
    faq: [
      { title: "O que posso experimentar de graça?", body: "Crie um pôster personalizado com a foto do seu pet. Você pode baixá-lo antes de decidir se quer comprar o filme." },
      { title: "Quantos pets posso incluir?", body: "Cada filme tem um único pet. Adicione uma ou duas fotos do mesmo cão ou gato e escolha a sua favorita." },
      { title: "O que vem no filme?", body: "Todos os filmes são em 1080p, com narração, legendas e música. Baixe o MP4 em até 24 horas após a criação." },
      { title: "Quais fotos posso enviar?", body: "Use uma foto JPG, PNG ou WebP, em boa luz e com o rosto do seu cachorro ou gato em foco. Uma segunda foto de outro ângulo ajuda a mostrar as marquinhas dele." },
      { title: "Posso dar a história de presente?", body: "Sim. Use seu próprio e-mail na hora de pagar. Quando a história ficar pronta, você poderá criar um link privado de presente e enviá-lo a quem quiser. Todos os formatos são digitais." },
      { title: "Quem vê minhas fotos?", body: "As fotos originais ficam privadas. Nossos provedores de IA as processam para criar o filme. Compartilhe o link de presente apenas com quem quiser." },
    ],
    last: { title: "Bora colocar seu pet na capa?", body: "Escolha uma foto favorita e veja a capa personalizada antes de comprar." }, landingLinks: "Encontre o gibi ideal para seu pet",
  },
  es: {
    title: "Películas personalizadas con fotos de tu mascota",
    description: "Crea una película con IA de tu perro o gato en 1080p con narración, subtítulos y música. El póster es gratis y la película cuesta 49 USD.",
    hero: ["Tu mascota,", "su propia película."],
    intro: "Sube una foto y elige una ocasión o escribe una escena. Tu perro o gato protagonizará una película realista con IA.",
    watch: "Ver a Milo",
    closeMovie: "Cerrar película",
    pauseReel: "Pausar el movimiento de las vistas previas", resumeReel: "Reanudar el movimiento de las vistas previas",
    poster: "Póster con foto gratis",
    more: "Descubrir seis aventuras más",
    finish: "¿Lista para su gran estreno?",
    create: "Crear su película", examples: "Ver historias de ejemplo", guest: "Sin crear una cuenta",
    bookAlt: "Cómic terminado con una mascota en la portada ilustrada",
    sampleStory: [
      "Desde la azotea más alta de la ciudad, Milo oyó un pequeño chillido. Alguien necesitaba un héroe.",
      "Siguió el sonido hasta su casa. ¡Un salto audaz debajo del sofá y su patito de hule favorito quedó libre!",
    ],
    example: "Ejemplo", galleryTitle: "¿Qué historia va con tu mascota?",
    galleryIntro: "Elige una idea o cuéntanos la tuya durante la creación.", choose: "Elegir esta historia",
    themes: adventures["es"],
    processTitle: "Cómo funciona",
    steps: [
      { title: "Empieza con una foto", body: "Elige perro o gato, sube una o dos fotos claras y selecciona tu favorita." },
      { title: "Dale una misión", body: "Elige una historia o describe la acción. Añade un recuerdo y descubre tu póster gratis." },
      { title: "Revisa tu pedido", body: "Elige los extras que quieras y revisa el total. Tras el pago, recibirás un enlace privado por correo electrónico." },
    ],
    transform: { title: "Las mismas orejas, una aventura nueva", body: "Desliza para comparar la foto de ejemplo con el personaje ilustrado.", slider: "Comparar la foto con el personaje ilustrado", before: "Foto de la mascota", after: "Versión ilustrada" },
    styleTitle: "Elige cómo quieres que se vea su historia",
    styles: {
      classic: { title: "Cómic Clásico", body: "Trazos firmes, colores vivos y mucha acción.", alt: "Mascota de ejemplo con líneas de cómic y colores intensos" },
      cinematic: { title: "Animación 3D", body: "Caritas expresivas y la luz cálida de una película animada.", alt: "Personaje animal dibujado con estilo de animación 3D" },
      watercolor: { title: "Cuento en Acuarela", body: "Tonos suaves como los de un álbum pintado a mano.", alt: "Mascota de ejemplo ilustrada con tonos suaves de acuarela" },
    },
    pricingTitle: "Elige tu paquete", pricingHeadline: ["Paga una vez.", "Sin suscripción."],
    pricingIntro: "Mira gratis la portada del cómic de tu mascota antes de comprar.",
    planNames: ["Básico", "Premium", "Paquete de Regalo"], planTag: "Recomendado",
    tax: "Verás el total con los impuestos aplicables antes de pagar.", available: "Ver mi portada", unavailable: "Por ahora no está disponible",
    faqTitle: "Preguntas frecuentes",
    ordersPaused: "Por el momento no se pueden comprar cómics.",
    faq: [
      { title: "¿Qué puedo probar gratis?", body: "Crea un póster personalizado con la foto de tu mascota. Puedes guardarlo antes de decidir si quieres comprar la película." },
      { title: "¿Cuántas mascotas puedo incluir?", body: "Cada película tiene una sola mascota. Sube una o dos fotos del mismo perro o gato y elige tu favorita." },
      { title: "¿Qué incluye la película?", body: "Todas las películas se entregan en 1080p con narración, subtítulos y música. Descarga el MP4 en las 24 horas siguientes a su creación." },
      { title: "¿Qué fotos funcionan mejor?", body: "Sube una foto JPG, PNG o WebP bien iluminada, con la cara de tu perro o gato en foco. Un segundo ángulo ayuda si tiene manchas o marcas particulares." },
      { title: "¿Puedo regalar la historia?", body: "Sí. Usa tu propio correo al pagar. Cuando la historia esté lista, podrás crear un enlace privado de regalo y enviárselo a quien quieras. Todos los formatos son digitales." },
      { title: "¿Quién puede ver mis fotos?", body: "Tus fotos originales se mantienen privadas. Nuestros proveedores de IA las procesan para crear tu película. Comparte el enlace de regalo solo con quien quieras." },
    ],
    last: { title: "Dale a tu mascota el papel principal.", body: "Elige tu foto favorita y mira su portada antes de pagar." }, landingLinks: "Encuentra el cómic ideal para tu mascota",
  },
}, es => ({
  ...es,
  title: "Una película personalizada para tu mascota",
  description: "Crea una película de tu perro o gato con IA en 1080p con narración, subtítulos y música. El cartel es gratis y la película cuesta 49 USD.",
  hero: ["Tu mascota.", "Su propia película."],
  intro: "Sube una foto y elige una ocasión o inventa una escena. Tu perro o gato protagonizará una película realista con IA.",
  guest: "Sin registro", pauseReel: "Pausar las vistas previas", resumeReel: "Reanudar las vistas previas",
  poster: "Cartel de cine gratis", more: "Ver otras seis aventuras", finish: "¿Todo listo para el estreno?",
  sampleStory: [es.sampleStory[0], "Siguió el sonido hasta casa. De un salto bajo el sofá, ¡rescató a su patito de goma favorito!"],
  galleryTitle: "¿Qué historia le pega a tu mascota?",
  themes: adventures["es-es"],
  steps: [
    { title: "Empieza con una foto", body: "Elige perro o gato, sube una o dos fotos nítidas y escoge tu favorita." },
    { title: "Dale una misión", body: "Elige una historia o describe la acción. Añade un recuerdo y descubre tu cartel gratis." },
    { title: "Revisa tu pedido", body: "Elige los extras que quieras y comprueba el total. Tras pagar, recibirás un enlace privado por correo electrónico." },
  ],
  faq: [
    { title: "¿Qué puedo probar gratis?", body: "Crea y descarga un cartel de cine con la foto de tu mascota antes de decidir si quieres comprar la película." },
    { title: "¿Cuántas mascotas puedo incluir?", body: "Cada película tiene una sola mascota. Sube una o dos fotos del mismo perro o gato y elige tu favorita." },
    es.faq[2],
    { title: "¿Qué fotos quedan mejor?", body: "Elige una foto JPG, PNG o WebP bien iluminada y con la cara de tu mascota enfocada. Una segunda foto desde otro ángulo ayuda a distinguir sus manchas." },
    ...es.faq.slice(4),
  ],
}));
