import { brandName } from "../brand";
import { plans, type ActiveTheme, type Locale, type Style } from "../core";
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
  poster: string;
  more: string;
  finish: string;
  examples: string;
  guest: string;
  heroAlt: string;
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

export const homeCopy: Record<Locale, HomeCopy> = {
  en: {
    title: "Personalized Pet Comics & AI Pet Videos",
    description: `Turn a favorite pet photo into a personalized comic book and AI pet video with ${brandName}. Preview your pet’s illustrated comic cover for free.`,
    hero: ["Give your pet", "a story of their own."],
    intro: "Turn a photo of your dog or cat into a personalized comic, a narrated movie, or both.",
    watch: "Watch Milo",
    closeMovie: "Close movie",
    poster: "Free photo poster",
    more: "Explore six more adventures",
    finish: "Ready to tell their story?",
    create: "Create my pet’s story", examples: "See Example Stories", guest: "No account needed",
    heroAlt: "A corgi in a teal bandana beside a tablet showing the same dog in a comic",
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
      { title: "Choose a story", body: "Pick an adventure and who it’s for. You can make it for yourself, too." },
      { title: "Make it personal", body: "Add a photo, their name and a favorite memory. See your free poster." },
      { title: "Choose your format", body: "Order the comic, movie or both. We’ll email a private link to your order." },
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
      { title: "What can I try for free?", body: "Create a personalized poster with your photo before buying. For comics, you can also preview the illustrated cover. You only pay when you order." },
      { title: "How many pages are in a personalized pet comic?", body: `The ${plans.basic.pages}-page comic stars one pet. The standard bundle includes the same page count for up to two pets, and Premium includes ${plans.premium.pages} pages for up to five. In both bundles, all your pets appear together in the story and video. Every comic comes with online reading, PDF and EPUB downloads.` },
      { title: "What’s in the movie?", body: "Your pet stars in a one-minute story with narration, subtitles and music. Premium includes a two-minute movie in 1080p. Download your MP4 within 24 hours of generation." },
      { title: "What photos work best?", body: "Use a sharp JPG, PNG, or WebP taken in good light. Include a clear view of your cat or dog’s face. A second angle helps if your pet has distinctive patches or markings." },
      { title: "Can I give it as a gift?", body: "Yes. Use your own email at checkout. When the story is ready, you can create a private gift link and send it to the recipient. All formats are digital." },
      { title: "Who can see the pet photos I upload?", body: "Your photos are stored privately and used to make your comic. A public sharing page only appears if you choose to publish an illustration. It contains the artwork you approve and keeps the original photos private." },
    ],
    last: { title: "Let’s give them their own comic.", body: "Start with a favorite photo. See their illustrated cover before you buy." }, landingLinks: "Find your kind of pet comic",
  },
  de: {
    title: "Persönliche Tiercomics und KI-Tiervideos",
    description: `Mach mit ${brandName} aus deinem Lieblingsfoto einen persönlichen Tiercomic oder ein KI-Tiervideo. Sieh dir das illustrierte Cover kostenlos an.`,
    hero: ["Dein Tier.", "Seine Geschichte."],
    intro: "Mach aus deinem Tierfoto einen persönlichen Comic, einen Film mit Erzählstimme oder beides.",
    watch: "Milos Film",
    closeMovie: "Film schließen",
    poster: "Gratis Fotoposter",
    more: "Sechs weitere Abenteuer entdecken",
    finish: "Wie beginnt eure Geschichte?",
    create: "Geschichte erstellen", examples: "Beispielgeschichten ansehen", guest: "Ohne Kundenkonto",
    heroAlt: "Ein Corgi mit blaugrünem Halstuch neben einem Tablet, auf dem er als Comicfigur zu sehen ist",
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
      { title: "Geschichte auswählen", body: "Wähle ein Abenteuer und entscheide, wem du es schenken möchtest. Auch dir selbst." },
      { title: "Persönlich gestalten", body: "Ergänze ein Foto, den Namen und eine Erinnerung. Dein Fotoposter ist kostenlos." },
      { title: "Format wählen", body: "Bestelle den Comic, den Film oder beides. Du bekommst einen privaten Link per E-Mail." },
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
      { title: "Was kann ich kostenlos ausprobieren?", body: "Erstelle aus deinem Foto ein persönliches Poster. Beim Comic kannst du auch das gezeichnete Cover vorab ansehen. Erst bei der Bestellung zahlst du." },
      { title: "Wie viele Seiten hat mein Tiercomic?", body: `Der Einzelcomic zeigt ein Tier auf ${plans.basic.pages} Seiten. Das Kombipaket bietet ebenso viele Seiten für bis zu zwei Tiere, Premium ${plans.premium.pages} Seiten für bis zu fünf. In beiden Paketen treten alle Tiere gemeinsam im Comic und im Video auf. Alle Comics sind online sowie zum Download als PDF und EPUB verfügbar.` },
      { title: "Was ist im Film enthalten?", body: "Dein Tier spielt die Hauptrolle in einem einminütigen Film mit Erzählstimme, Untertiteln und Musik. Mit Premium erhältst du zwei Minuten in 1080p. Lade die MP4-Datei innerhalb von 24 Stunden nach der Erstellung herunter." },
      { title: "Welche Fotos eignen sich am besten?", body: "Ein gut belichtetes Bild im JPG-, PNG- oder WebP-Format eignet sich am besten. Das Gesicht sollte scharf zu sehen sein. Ein Foto aus einer anderen Perspektive hilft bei besonderen Fellzeichnungen." },
      { title: "Kann ich die Geschichte verschenken?", body: "Ja. Gib beim Bezahlen deine eigene E-Mail-Adresse an. Sobald die Geschichte fertig ist, kannst du einen privaten Geschenklink erstellen und verschicken. Alle Formate sind digital." },
      { title: "Wer sieht meine hochgeladenen Fotos?", body: "Wir speichern deine Fotos privat und verwenden sie zur Erstellung deines Comics. Du entscheidest selbst, ob du eine freigegebene Illustration über eine öffentliche Seite teilen möchtest. Die Originalfotos bleiben privat." },
    ],
    last: { title: "Dein Tier verdient eine eigene Geschichte.", body: "Lade dein Lieblingsfoto hoch und sieh dir das Cover kostenlos an." }, landingLinks: "Weitere Ideen für deinen Tiercomic",
  },
  fr: {
    title: "BD personnalisées et vidéos IA de chiens et chats",
    description: `Avec ${brandName}, transformez une photo de votre animal en BD personnalisée ou en vidéo IA. Découvrez gratuitement la couverture illustrée de votre BD.`,
    hero: ["Votre compagnon,", "sa propre histoire."],
    intro: "Une photo de votre chien ou de votre chat devient une BD personnalisée, un film raconté ou les deux.",
    watch: "Voir Milo",
    closeMovie: "Fermer le film",
    poster: "Affiche photo offerte",
    more: "Découvrir six autres aventures",
    finish: "Et si on racontait son histoire ?",
    create: "Créer son histoire", examples: "Voir des exemples de BD", guest: "Sans inscription",
    heroAlt: "Un corgi au foulard bleu-vert à côté d’une tablette qui le montre en personnage de BD",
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
      { title: "Choisissez une histoire", body: "Choisissez une aventure et la personne à qui l’offrir. Vous pouvez aussi la garder pour vous." },
      { title: "Ajoutez vos souvenirs", body: "Ajoutez une photo, son nom et un souvenir. Découvrez votre affiche offerte." },
      { title: "Choisissez le format", body: "Commandez la BD, le film ou les deux. Vous recevrez un lien privé par e-mail." },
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
      { title: "Que puis-je essayer gratuitement ?", body: "Créez une affiche personnalisée avec votre photo. Pour la BD, vous pouvez aussi voir la couverture illustrée. Vous ne payez qu’à la commande." },
      { title: "Combien de pages contient ma BD personnalisée ?", body: `La BD seule raconte l’aventure d’un animal en ${plans.basic.pages} pages. Le pack standard garde ce format pour deux animaux maximum. Le pack Premium offre ${plans.premium.pages} pages pour cinq animaux maximum. Dans les deux packs, tous vos animaux partagent la BD et la vidéo. Chaque BD est disponible en ligne et en téléchargement aux formats PDF et EPUB.` },
      { title: "Que contient le film ?", body: "Votre animal joue dans un film d’une minute avec narration, sous-titres et musique. La formule Premium inclut deux minutes en 1080p. Téléchargez le MP4 dans les 24 heures suivant sa création." },
      { title: "Quelles photos dois-je choisir ?", body: "Privilégiez une photo JPG, PNG ou WebP bien éclairée, avec un visage net. Un deuxième angle peut aider à reproduire les taches particulières du pelage." },
      { title: "Puis-je offrir l’histoire ?", body: "Oui. Saisissez votre propre adresse e-mail lors du paiement. Une fois l’histoire prête, vous pouvez créer un lien cadeau privé et l’envoyer à la personne de votre choix. Tous les formats sont numériques." },
      { title: "Qui peut voir mes photos ?", body: "Les photos sont conservées dans un espace privé pour créer votre BD. Une page publique n’est créée que si vous décidez de partager l’illustration de votre choix. Les photos d’origine restent privées." },
    ],
    last: { title: "Il est temps de lui donner le premier rôle.", body: "Choisissez une photo que vous aimez et découvrez sa couverture avant l’achat." }, landingLinks: "Trouvez la BD qui lui correspond",
  },
  "pt-br": {
    title: "Quadrinhos personalizados e vídeos de pets com IA",
    description: `Com a ${brandName}, transforme a foto do seu pet em um gibi personalizado ou em um vídeo de IA. Veja grátis a prévia da capa ilustrada do seu gibi.`,
    hero: ["Uma história", "só do seu pet."],
    intro: "Uma foto do seu cão ou gato vira um gibi personalizado, um filme com narração ou os dois.",
    watch: "Ver o Milo",
    closeMovie: "Fechar filme",
    poster: "Pôster com foto grátis",
    more: "Ver mais seis aventuras",
    finish: "Vamos contar a história dele?",
    create: "Criar a história do meu pet", examples: "Ver exemplos de histórias", guest: "Sem cadastro",
    heroAlt: "Um corgi com lenço azul-petróleo ao lado de um tablet que mostra o mesmo cão em quadrinhos",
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
      { title: "Escolha uma história", body: "Escolha uma aventura e quem vai ganhar o presente. Pode ser você também." },
      { title: "Dê seu toque", body: "Adicione uma foto, o nome do pet e uma lembrança. Veja seu pôster grátis." },
      { title: "Escolha o formato", body: "Peça o gibi, o filme ou os dois. Você recebe um link privado por e-mail." },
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
      { title: "O que posso experimentar de graça?", body: "Crie um pôster personalizado com sua foto. Para o gibi, veja também a prévia da capa ilustrada. Você só paga ao fazer o pedido." },
      { title: "Quantas páginas tem o gibi personalizado?", body: `O gibi avulso tem ${plans.basic.pages} páginas para um pet. O pacote padrão tem o mesmo número de páginas para até dois pets. O Premium tem ${plans.premium.pages} páginas para até cinco. Nos dois pacotes, todos aparecem juntos no gibi e no vídeo. Todo gibi pode ser lido online e baixado em PDF e EPUB.` },
      { title: "O que vem no filme?", body: "Seu pet estrela um filme de um minuto com narração, legendas e música. O Premium inclui dois minutos em 1080p. Baixe o MP4 em até 24 horas após a criação." },
      { title: "Quais fotos posso enviar?", body: "Use uma foto JPG, PNG ou WebP, em boa luz e com o rosto do seu cachorro ou gato em foco. Uma segunda foto de outro ângulo ajuda a mostrar as marquinhas dele." },
      { title: "Posso dar a história de presente?", body: "Sim. Use seu próprio e-mail na hora de pagar. Quando a história ficar pronta, você poderá criar um link privado de presente e enviá-lo a quem quiser. Todos os formatos são digitais." },
      { title: "Quem pode ver as fotos que eu enviar?", body: "As fotos ficam em um espaço privado e servem para criar seu gibi. Uma página pública só é criada se você decidir compartilhar um desenho. As fotos originais continuam privadas." },
    ],
    last: { title: "Bora colocar seu pet na capa?", body: "Escolha uma foto favorita e veja a capa personalizada antes de comprar." }, landingLinks: "Encontre o gibi ideal para seu pet",
  },
  es: {
    title: "Cómics personalizados y videos de mascotas con IA",
    description: `Con ${brandName}, convierte la foto de tu mascota en un cómic personalizado o en un video de IA. Mira gratis la portada ilustrada de tu cómic.`,
    hero: ["Tu mascota,", "su propia historia."],
    intro: "Convierte una foto de tu perro o gato en un cómic personalizado, una película narrada o ambos.",
    watch: "Ver a Milo",
    closeMovie: "Cerrar película",
    poster: "Póster con foto gratis",
    more: "Descubrir seis aventuras más",
    finish: "¿Contamos su historia?",
    create: "Crear su historia", examples: "Ver historias de ejemplo", guest: "Sin crear una cuenta",
    heroAlt: "Un corgi con un pañuelo verde azulado al lado de una tableta que lo muestra como personaje de cómic",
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
      { title: "Elige una historia", body: "Elige una aventura y para quién será el regalo. También puede ser para ti." },
      { title: "Dale tu toque", body: "Añade una foto, su nombre y un recuerdo. Descubre tu póster gratis." },
      { title: "Elige el formato", body: "Pide el cómic, la película o ambos. Te enviaremos un enlace privado por correo." },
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
      { title: "¿Qué puedo probar gratis?", body: "Crea un póster personalizado con tu foto. Si eliges el cómic, también puedes ver la portada ilustrada. Solo pagas al hacer el pedido." },
      { title: "¿Cuántas páginas tiene el cómic personalizado?", body: `El cómic individual tiene ${plans.basic.pages} páginas para una mascota. El paquete estándar ofrece las mismas páginas para hasta dos mascotas y el Premium incluye ${plans.premium.pages} páginas para hasta cinco. En ambos paquetes, tus mascotas aparecen juntas en el cómic y el video. Todos los cómics se pueden leer en línea y descargar en PDF y EPUB.` },
      { title: "¿Qué incluye la película?", body: "Tu mascota protagoniza una historia de un minuto con narración, subtítulos y música. Premium incluye dos minutos en 1080p. Descarga el MP4 en las 24 horas siguientes a su creación." },
      { title: "¿Qué fotos funcionan mejor?", body: "Sube una foto JPG, PNG o WebP bien iluminada, con la cara de tu perro o gato en foco. Un segundo ángulo ayuda si tiene manchas o marcas particulares." },
      { title: "¿Puedo regalar la historia?", body: "Sí. Usa tu propio correo al pagar. Cuando la historia esté lista, podrás crear un enlace privado de regalo y enviárselo a quien quieras. Todos los formatos son digitales." },
      { title: "¿Quién puede ver mis fotos?", body: "Guardamos tus fotos en un espacio privado y las usamos para hacer tu cómic. La página pública solo se crea si decides compartir una ilustración. Las fotos originales se quedan privadas." },
    ],
    last: { title: "Dale a tu mascota el papel principal.", body: "Elige tu foto favorita y mira su portada antes de pagar." }, landingLinks: "Encuentra el cómic ideal para tu mascota",
  },
};
