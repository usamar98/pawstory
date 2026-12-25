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
  examples: string;
  free: string;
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
  styleIntro: string;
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
  trust: [Feature, Feature, Feature];
  privacyLink: string;
  last: Feature;
  landingLinks: string;
};

export const homeCopy: Record<Locale, HomeCopy> = {
  en: {
    title: "Personalized Pet Comics & AI Pet Videos",
    description: `Turn a favorite pet photo into a personalized comic book and AI pet video with ${brandName}. Preview your pet’s illustrated comic cover for free.`,
    hero: ["Your Pet.", "Their Adventure."],
    intro: "Turn your favorite pet photo into a personalized comic, an AI video or both. Watch that familiar head tilt come to life.",
    create: "Create My Pet’s Comic", examples: "See Example Stories", free: "Free cover preview", guest: "No account needed",
    heroAlt: "A corgi in a teal bandana beside a tablet showing the same dog in a comic",
    bookAlt: "An illustrated pet adventure shown as a finished comic book",
    sampleStory: [
      "From the highest rooftop in town, Milo heard a tiny squeak. Someone needed a hero.",
      "He followed the sound all the way home. One daring dive under the sofa, and his favorite rubber duck was free!",
    ],
    example: "Example", galleryTitle: "What adventure suits your pet?",
    galleryIntro: "Take a look at the stories we can make from your pet’s quirks and favorite things.", choose: "Choose this story",
    themes: adventures["en"],
    processTitle: "From pet photo to personal gift",
    steps: [
      { title: "Choose a story", body: "Who will open it? Pick an occasion, then choose a story or write an idea of your own." },
      { title: "Make a free poster", body: "Choose up to 10 photos. Your device picks up to five clear views. Add names and a memory, then download the photo poster." },
      { title: "Give them the story", body: "Choose a movie, a comic or both. After payment, open the private order link in your email to collect your story and create a gift link." },
    ],
    transform: { title: "Same ears. Bigger adventures.", body: "Slide to see how an example pet photo becomes an illustrated character.", slider: "Compare the pet photo with the illustrated character", before: "Pet photo", after: "Illustrated pet" },
    styleTitle: "Pick a look for their story", styleIntro: "These examples show how the same idea can feel different in each style.",
    styles: {
      classic: { title: "Classic Comic", body: "Bold ink, bright colors, and plenty of action.", alt: "Example pet illustration with bold comic linework and rich primary colors" },
      cinematic: { title: "Cinematic 3D", body: "Expressive faces and soft, movie-like lighting.", alt: "Example pet in a three-dimensional animated style" },
      watercolor: { title: "Watercolor Storybook", body: "Soft washes and the warmth of a hand-painted book.", alt: "Example pet painted in soft watercolor washes" },
    },
    pricingTitle: "Choose your gift", pricingHeadline: ["Pay once.", "No subscription."],
    pricingIntro: "Preview your pet’s comic cover for free before you buy.",
    planNames: ["Basic", "Premium", "Ultimate Gift Bundle"], planTag: "Recommended",
    tax: "You’ll see the final total, including applicable tax, before you pay.", available: "Preview my cover", unavailable: "Currently unavailable",
    faqTitle: "A few things you might be wondering",
    ordersPaused: "Paid comic orders are currently unavailable.",
    faq: [
      { title: "How do I turn a pet photo into a comic book?", body: `Start with one clear photo of your dog or cat. Choose up to 10 photos in total, with at least one per pet. Your device selects up to five to send for the preview. Add a favorite habit, choose an adventure and pick an art style. ${brandName} creates an illustrated cover you can preview for free.` },
      { title: "How many pages are in a personalized pet comic?", body: `The ${plans.basic.pages}-page comic stars one pet. The standard bundle includes the same page count for up to two pets, and Premium includes ${plans.premium.pages} pages for up to five. In both bundles, all your pets appear together in the story and video. Every comic comes with online reading, PDF and EPUB downloads.` },
      { title: "Will the comic look like my pet?", body: "We use your own photos to guide the illustrations, including the colors, ears, and markings. Artwork is AI-assisted and stylized. The free cover lets you see how your pet comes out before you decide to buy." },
      { title: "What photos work best?", body: "Use a sharp JPG, PNG, or WebP taken in good light. Include a clear view of your cat or dog’s face. A second angle helps if your pet has distinctive patches or markings." },
      { title: "What exactly will I receive?", body: "Read online or download a book PDF with facing pages, an EPUB for your ebook app or a single-page PDF for printing. You also get square and vertical cover images. Premium adds higher-resolution artwork and an optional dedication. Delivery is digital only." },
      { title: "Do I have to stay on the site?", body: "After confirmed payment, we make your illustrations and assemble the pages. You can close this tab. Use the secure link in your email to return to your order, check progress, and download the PDF when it’s ready." },
      { title: "Can I make one as a gift?", body: "Yes. Order with your own email and share the finished PDF with the recipient. Make sure you have permission to use the photographs. Premium includes a dedication for a personal note." },
      { title: "Who can see the pet photos I upload?", body: "Your photos are stored privately and used to make your comic. A public sharing page only appears if you choose to publish an illustration. It contains the artwork you approve and keeps the original photos private." },
    ],
    trust: [{ title: "Private photo storage", body: "You choose whether to share any finished artwork." }, { title: "Secure payment", body: "Stripe processes your payment." }, { title: "Digital delivery", body: "Get your comic through a secure email link." }],
    privacyLink: "Read our privacy policy", last: { title: "Let’s give them their own comic.", body: "Start with a favorite photo. See their illustrated cover before you buy." }, landingLinks: "Find your kind of pet comic",
  },
  de: {
    title: "Persönliche Tiercomics und KI-Tiervideos",
    description: `Mach mit ${brandName} aus deinem Lieblingsfoto einen persönlichen Tiercomic oder ein KI-Tiervideo. Sieh dir das illustrierte Cover kostenlos an.`,
    hero: ["Dein Tier.", "Sein Abenteuer."],
    intro: "Mach aus deinem Lieblingsfoto einen persönlichen Comic, ein KI-Video oder beides. Sieh zu, wie dein Tier neugierig den Kopf neigt.",
    create: "Comic für mein Tier erstellen", examples: "Beispielgeschichten ansehen", free: "Kostenlose Covervorschau", guest: "Ohne Kundenkonto",
    heroAlt: "Ein Corgi mit blaugrünem Halstuch neben einem Tablet, auf dem er als Comicfigur zu sehen ist",
    bookAlt: "Ein fertig gestalteter Tiercomic mit einem illustrierten Cover",
    sampleStory: [
      "Auf dem höchsten Dach der Stadt hörte Milo ein leises Quietschen. Jemand brauchte einen Helden.",
      "Er folgte dem Geräusch bis nach Hause. Ein beherzter Sprung unters Sofa und seine Lieblingsgummiente war frei!",
    ],
    example: "Beispiel", galleryTitle: "Welches Abenteuer passt zu deinem Tier?",
    galleryIntro: "Entdecke, welche Geschichten aus den Eigenheiten und Lieblingsbeschäftigungen deines Tiers entstehen können.", choose: "Diese Geschichte wählen",
    themes: adventures["de"],
    processTitle: "Vom Tierfoto zum persönlichen Geschenk",
    steps: [
      { title: "Eine Geschichte wählen", body: "Für wen ist das Geschenk? Wähle einen Anlass und eine Geschichte oder erzähle uns deine eigene Idee." },
      { title: "Ein kostenloses Plakat gestalten", body: "Wähle bis zu 10 Fotos. Dein Gerät wählt bis zu fünf klare Ansichten aus. Ergänze Namen und eine Erinnerung und lade das Plakat herunter." },
      { title: "Die Geschichte verschenken", body: "Wähle Film, Comic oder beides. Nach der Zahlung bekommst du per E-Mail einen privaten Link zu deiner Bestellung. Dort kannst du einen Geschenklink erstellen." },
    ],
    transform: { title: "Die gleichen Ohren. Ein neues Abenteuer.", body: "Zieh den Regler, um das Beispielfoto mit der fertigen Comicfigur zu vergleichen.", slider: "Tierfoto und illustrierte Figur vergleichen", before: "Tierfoto", after: "Comicfigur" },
    styleTitle: "Welcher Zeichenstil passt zu euch?", styleIntro: "Entdecke dieselbe Idee in drei unterschiedlichen Illustrationsstilen.",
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
      { title: "Wie wird aus einem Haustierfoto ein Comic?", body: `Ein klares Foto deines Hundes oder deiner Katze reicht aus. Wähle insgesamt bis zu 10 Fotos, mindestens eines pro Tier. Dein Gerät wählt bis zu fünf für die Vorschau aus. Erzähl uns von einer typischen Eigenheit und wähle ein Abenteuer und einen Zeichenstil. ${brandName} zeigt dir das illustrierte Cover kostenlos.` },
      { title: "Wie viele Seiten hat mein Tiercomic?", body: `Der Einzelcomic zeigt ein Tier auf ${plans.basic.pages} Seiten. Das Kombipaket bietet ebenso viele Seiten für bis zu zwei Tiere, Premium ${plans.premium.pages} Seiten für bis zu fünf. In beiden Paketen treten alle Tiere gemeinsam im Comic und im Video auf. Alle Comics sind online sowie zum Download als PDF und EPUB verfügbar.` },
      { title: "Erkenne ich mein Tier im Comic wieder?", body: "Wir nutzen deine Fotos als Vorlage für Fellfarben, Ohren und besondere Merkmale. Die Illustrationen entstehen mit KI-Unterstützung. In der kostenlosen Covervorschau siehst du vor dem Kauf, wie die Figur aussieht." },
      { title: "Welche Fotos eignen sich am besten?", body: "Ein gut belichtetes Bild im JPG-, PNG- oder WebP-Format eignet sich am besten. Das Gesicht sollte scharf zu sehen sein. Ein Foto aus einer anderen Perspektive hilft bei besonderen Fellzeichnungen." },
      { title: "Was bekomme ich nach dem Kauf?", body: "Du kannst online lesen oder deinen Comic herunterladen. Das Buch-PDF zeigt Doppelseiten, die EPUB-Datei ist für deine Lese-App und das PDF mit Einzelseiten zum Ausdrucken. Das Cover gibt es im Quadrat- und Hochformat. Premium bietet höher aufgelöste Bilder und auf Wunsch eine Widmung. Alle Ausgaben sind digital." },
      { title: "Muss ich auf der Seite bleiben?", body: "Nach bestätigter Zahlung erstellen wir deinen Comic. Du kannst die Seite schließen und später über den sicheren E-Mail-Link den Stand prüfen und das fertige PDF herunterladen." },
      { title: "Kann ich den Comic verschenken?", body: "Ja. Bestelle mit deiner eigenen E-Mail-Adresse und verschenke das fertige PDF. Achte darauf, dass du die Fotos verwenden darfst. Mit Premium kannst du eine persönliche Widmung hinzufügen." },
      { title: "Wer sieht meine hochgeladenen Fotos?", body: "Wir speichern deine Fotos privat und verwenden sie zur Erstellung deines Comics. Du entscheidest selbst, ob du eine freigegebene Illustration über eine öffentliche Seite teilen möchtest. Die Originalfotos bleiben privat." },
    ],
    trust: [{ title: "Deine Fotos bleiben privat", body: "Du entscheidest, welche fertigen Illustrationen du teilst." }, { title: "Sichere Zahlung", body: "Die Zahlung läuft über Stripe." }, { title: "Digitale Lieferung", body: "Du bekommst einen sicheren Link per E-Mail." }],
    privacyLink: "Zur Datenschutzerklärung", last: { title: "Dein Tier verdient eine eigene Geschichte.", body: "Lade dein Lieblingsfoto hoch und sieh dir das Cover kostenlos an." }, landingLinks: "Weitere Ideen für deinen Tiercomic",
  },
  fr: {
    title: "BD personnalisées et vidéos IA de chiens et chats",
    description: `Avec ${brandName}, transformez une photo de votre animal en BD personnalisée ou en vidéo IA. Découvrez gratuitement la couverture illustrée de votre BD.`,
    hero: ["Votre animal.", "Son aventure."],
    intro: "Faites de votre animal la vedette d’une BD personnalisée, d’une vidéo IA ou des deux. Retrouvez sa façon de pencher la tête à partir d’une seule photo.",
    create: "Créer la BD de mon animal", examples: "Voir des exemples de BD", free: "Couverture gratuite à découvrir", guest: "Sans création de compte",
    heroAlt: "Un corgi au foulard bleu-vert à côté d’une tablette qui le montre en personnage de BD",
    bookAlt: "Une BD animalière avec sa couverture illustrée",
    sampleStory: [
      "Du haut du plus grand immeuble de la ville, Milo entendit un petit couinement. Quelqu’un avait besoin d’un héros.",
      "Le bruit le ramena jusque chez lui. Un plongeon sous le canapé et son canard en caoutchouc préféré était libre !",
    ],
    example: "Exemple", galleryTitle: "Quelle histoire lui ressemble ?",
    galleryIntro: "Imaginez votre compagnon en héros du quartier ou en petit filou qui mène une double vie.", choose: "Choisir cette aventure",
    themes: adventures["fr"],
    processTitle: "De la photo au cadeau personnalisé",
    steps: [
      { title: "Choisissez une histoire", body: "À qui souhaitez-vous faire plaisir ? Choisissez une occasion et une histoire ou proposez votre propre idée." },
      { title: "Créez une affiche gratuite", body: "Ajoutez jusqu’à 10 photos. Votre appareil en retient jusqu’à cinq bien nettes. Ajoutez les noms et un souvenir, puis téléchargez votre affiche." },
      { title: "Offrez votre histoire", body: "Choisissez un film, une BD ou les deux. Après le paiement, ouvrez le lien privé reçu par e-mail pour retrouver votre commande et créer un lien cadeau." },
    ],
    transform: { title: "Les mêmes oreilles, une toute nouvelle histoire", body: "Déplacez le curseur pour passer de la photo d’exemple au personnage illustré.", slider: "Comparer la photo et le personnage illustré", before: "Photo de l’animal", after: "Animal illustré" },
    styleTitle: "À chaque histoire son coup de crayon", styleIntro: "Voyez comment trois styles donnent un ton différent à la même idée.",
    styles: {
      classic: { title: "BD classique", body: "Des traits francs, des couleurs vives et des scènes pleines d’action.", alt: "Animal dessiné avec des contours marqués et des couleurs vives" },
      cinematic: { title: "Animation 3D", body: "Des regards expressifs et la lumière douce d’un film d’animation.", alt: "Personnage animal illustré dans un style d’animation 3D" },
      watercolor: { title: "Album à l’aquarelle", body: "Des touches de couleur légères, comme dans un album peint à la main.", alt: "Animal illustré à l’aquarelle avec des couleurs douces" },
    },
    pricingTitle: "Choisissez votre formule", pricingHeadline: ["Un seul paiement.", "Sans abonnement."],
    pricingIntro: "Découvrez gratuitement la couverture de la BD de votre animal avant d’acheter.",
    planNames: ["Essentiel", "Premium", "Coffret cadeau"], planTag: "Recommandé",
    tax: "Le montant total, taxes applicables comprises, s’affiche avant le paiement.", available: "Voir ma couverture", unavailable: "Indisponible pour le moment",
    faqTitle: "Vos questions, nos réponses",
    ordersPaused: "Les commandes de BD payantes sont indisponibles pour le moment.",
    faq: [
      { title: "Comment créer une BD à partir d’une photo de mon animal ?", body: `Une photo nette de votre chien ou de votre chat suffit. Choisissez jusqu’à 10 photos en tout, avec au moins une photo par animal. Votre appareil en sélectionne jusqu’à cinq pour l’aperçu. Décrivez une petite habitude, puis choisissez une aventure et un style de dessin. ${brandName} vous propose un aperçu gratuit de la couverture illustrée.` },
      { title: "Combien de pages contient ma BD personnalisée ?", body: `La BD seule raconte l’aventure d’un animal en ${plans.basic.pages} pages. Le pack standard garde ce format pour deux animaux maximum. Le pack Premium offre ${plans.premium.pages} pages pour cinq animaux maximum. Dans les deux packs, tous vos animaux partagent la BD et la vidéo. Chaque BD est disponible en ligne et en téléchargement aux formats PDF et EPUB.` },
      { title: "Est-ce que je reconnaîtrai vraiment mon animal ?", body: "Ses photos guident les illustrations, notamment pour la couleur du pelage, les oreilles et les marques distinctives. La création est assistée par IA. La couverture gratuite vous permet de juger du résultat avant l’achat." },
      { title: "Quelles photos dois-je choisir ?", body: "Privilégiez une photo JPG, PNG ou WebP bien éclairée, avec un visage net. Un deuxième angle peut aider à reproduire les taches particulières du pelage." },
      { title: "Que vais-je recevoir ?", body: "Lisez votre BD en ligne ou téléchargez le livre PDF en doubles pages, le fichier EPUB pour votre liseuse ou le PDF à imprimer page par page. La couverture existe aux formats carré et vertical. Premium ajoute des illustrations en plus haute résolution et une dédicace en option. La livraison est uniquement numérique." },
      { title: "Dois-je garder la page ouverte ?", body: "La création démarre après confirmation du paiement. Vous pouvez fermer la page. Le lien sécurisé reçu par e-mail vous permet de suivre la commande et de télécharger le PDF une fois prêt." },
      { title: "Puis-je offrir une BD ?", body: "Oui, commandez avec votre adresse e-mail puis offrez le PDF. Assurez-vous de pouvoir utiliser les photos de départ. Avec Premium, ajoutez une dédicace en quelques mots." },
      { title: "Qui peut voir mes photos ?", body: "Les photos sont conservées dans un espace privé pour créer votre BD. Une page publique n’est créée que si vous décidez de partager l’illustration de votre choix. Les photos d’origine restent privées." },
    ],
    trust: [{ title: "Photos conservées en privé", body: "Vous choisissez quelles illustrations partager." }, { title: "Paiement sécurisé", body: "Stripe prend en charge le paiement." }, { title: "Livraison numérique", body: "Recevez votre BD via un lien sécurisé par e-mail." }],
    privacyLink: "Consulter la politique de confidentialité", last: { title: "Il est temps de lui donner le premier rôle.", body: "Choisissez une photo que vous aimez et découvrez sa couverture avant l’achat." }, landingLinks: "Trouvez la BD qui lui correspond",
  },
  "pt-br": {
    title: "Quadrinhos personalizados e vídeos de pets com IA",
    description: `Com a ${brandName}, transforme a foto do seu pet em um gibi personalizado ou em um vídeo de IA. Veja grátis a prévia da capa ilustrada do seu gibi.`,
    hero: ["Seu pet.", "A aventura é dele."],
    intro: "Transforme a foto favorita do seu pet em um gibi personalizado ou em um vídeo de IA. Veja aquele jeitinho de inclinar a cabeça ganhar vida.",
    create: "Criar o gibi do meu pet", examples: "Ver exemplos de histórias", free: "Prévia grátis da capa", guest: "Sem precisar criar conta",
    heroAlt: "Um corgi com lenço azul-petróleo ao lado de um tablet que mostra o mesmo cão em quadrinhos",
    bookAlt: "Gibi de aventura de um pet com capa ilustrada",
    sampleStory: [
      "Do telhado mais alto da cidade, Milo ouviu um guincho bem baixinho. Alguém precisava de um herói.",
      "O som levou Milo de volta para casa. Com um mergulho corajoso debaixo do sofá, ele libertou seu patinho de borracha favorito!",
    ],
    example: "Exemplo", galleryTitle: "Qual aventura tem a cara do seu pet?",
    galleryIntro: "Herói da vizinhança ou mestre das missões secretas em casa? Escolha a história que combina com as manias do seu pet.", choose: "Escolher essa história",
    themes: adventures["pt-br"],
    processTitle: "Da foto do pet ao presente personalizado",
    steps: [
      { title: "Escolha a história", body: "Para quem é o presente? Escolha uma ocasião e uma história ou conte sua própria ideia." },
      { title: "Crie um pôster grátis", body: "Escolha até 10 fotos. Seu dispositivo seleciona até cinco imagens nítidas. Acrescente os nomes e uma lembrança e baixe o pôster." },
      { title: "Presenteie com a história", body: "Escolha filme, gibi ou os dois. Após o pagamento, abra o link privado enviado por e-mail para acessar o pedido e criar um link de presente." },
    ],
    transform: { title: "As mesmas orelhas, outra aventura", body: "Arraste para comparar a foto de exemplo com o personagem ilustrado.", slider: "Comparar a foto do pet com o desenho", before: "Foto do pet", after: "Personagem ilustrado" },
    styleTitle: "Escolha o traço da história", styleIntro: "Veja como cada estilo dá um clima diferente à mesma ideia.",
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
      { title: "Como transformar uma foto do meu pet em gibi?", body: `Comece com uma foto nítida do seu cachorro ou gato. Escolha até 10 fotos no total, com pelo menos uma de cada pet. Seu dispositivo seleciona até cinco para enviar para a prévia. Conte uma mania dele e escolha uma aventura e um estilo de ilustração. A ${brandName} mostra uma prévia grátis da capa.` },
      { title: "Quantas páginas tem o gibi personalizado?", body: `O gibi avulso tem ${plans.basic.pages} páginas para um pet. O pacote padrão tem o mesmo número de páginas para até dois pets. O Premium tem ${plans.premium.pages} páginas para até cinco. Nos dois pacotes, todos aparecem juntos no gibi e no vídeo. Todo gibi pode ser lido online e baixado em PDF e EPUB.` },
      { title: "Meu pet vai ficar parecido com o desenho?", body: "As fotos servem de referência para a cor do pelo, o formato das orelhas e as marcas. As ilustrações estilizadas são feitas com auxílio de IA. Você pode conferir a capa grátis antes de comprar." },
      { title: "Quais fotos posso enviar?", body: "Use uma foto JPG, PNG ou WebP, em boa luz e com o rosto do seu cachorro ou gato em foco. Uma segunda foto de outro ângulo ajuda a mostrar as marquinhas dele." },
      { title: "O que vou receber?", body: "Leia o gibi online ou baixe o livro em PDF com páginas duplas, o EPUB para o aplicativo de leitura ou o PDF com páginas individuais para imprimir. A capa vem nos formatos quadrado e vertical. O Premium inclui ilustrações em maior resolução e uma dedicatória opcional. A entrega é apenas digital." },
      { title: "Preciso ficar com a página aberta?", body: "Depois que o pagamento for confirmado, a gente prepara as ilustrações e monta as páginas. Você pode sair e voltar pelo link seguro que chega por e-mail. Quando ficar pronto, é só baixar o PDF." },
      { title: "Posso fazer um gibi de presente?", body: "Sim. Use seu e-mail na compra e mande o PDF pronto para a pessoa. Confira se você tem permissão para usar as fotos. Com o Premium, dá para incluir uma dedicatória." },
      { title: "Quem pode ver as fotos que eu enviar?", body: "As fotos ficam em um espaço privado e servem para criar seu gibi. Uma página pública só é criada se você decidir compartilhar um desenho. As fotos originais continuam privadas." },
    ],
    trust: [{ title: "Fotos guardadas em ambiente privado", body: "Você escolhe quais desenhos quer compartilhar." }, { title: "Pagamento seguro", body: "O pagamento é processado pela Stripe." }, { title: "Entrega digital", body: "Receba o gibi por um link seguro no e-mail." }],
    privacyLink: "Ler a política de privacidade", last: { title: "Bora colocar seu pet na capa?", body: "Escolha uma foto favorita e veja a capa personalizada antes de comprar." }, landingLinks: "Encontre o gibi ideal para seu pet",
  },
  es: {
    title: "Cómics personalizados y videos de mascotas con IA",
    description: `Con ${brandName}, convierte la foto de tu mascota en un cómic personalizado o en un video de IA. Mira gratis la portada ilustrada de tu cómic.`,
    hero: ["Tu mascota.", "Su gran aventura."],
    intro: "Convierte tu foto favorita en un cómic personalizado o en un video con IA. Vuelve a ver cómo tu mascota ladea la cabeza con curiosidad.",
    create: "Crear el cómic de mi mascota", examples: "Ver historias de ejemplo", free: "Vista previa gratis", guest: "Sin crear una cuenta",
    heroAlt: "Un corgi con un pañuelo verde azulado al lado de una tableta que lo muestra como personaje de cómic",
    bookAlt: "Cómic terminado con una mascota en la portada ilustrada",
    sampleStory: [
      "Desde la azotea más alta de la ciudad, Milo oyó un pequeño chillido. Alguien necesitaba un héroe.",
      "Siguió el sonido hasta su casa. ¡Un salto audaz debajo del sofá y su patito de hule favorito quedó libre!",
    ],
    example: "Ejemplo", galleryTitle: "¿Qué aventura le queda mejor?",
    galleryIntro: "Elige una historia con espacio para sus gustos, sus talentos y esa travesura que siempre vuelves a contar.", choose: "Elegir esta historia",
    themes: adventures["es"],
    processTitle: "De la foto al regalo personalizado",
    steps: [
      { title: "Elige una historia", body: "¿Para quién es el regalo? Elige una ocasión y una historia o cuéntanos tu propia idea." },
      { title: "Crea tu póster gratis", body: "Elige hasta 10 fotos. Tu dispositivo selecciona hasta cinco imágenes nítidas. Añade los nombres y un recuerdo y descarga tu póster." },
      { title: "Regala la historia", body: "Elige una película, un cómic o ambos. Tras el pago, abre el enlace privado que te enviamos por correo para ver tu pedido y crear un enlace de regalo." },
    ],
    transform: { title: "Las mismas orejas, una aventura nueva", body: "Desliza para comparar la foto de ejemplo con el personaje ilustrado.", slider: "Comparar la foto con el personaje ilustrado", before: "Foto de la mascota", after: "Versión ilustrada" },
    styleTitle: "Elige cómo quieres que se vea su historia", styleIntro: "Una misma idea cambia de ambiente según el estilo que elijas.",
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
      { title: "¿Cómo convierto una foto de mi mascota en un cómic?", body: `Empieza con una foto nítida de tu perro o gato. Elige hasta 10 fotos en total, con al menos una por mascota. Tu dispositivo selecciona hasta cinco para la vista previa. Cuéntanos algo que le guste hacer y elige una aventura y un estilo de dibujo. ${brandName} te muestra gratis la portada ilustrada.` },
      { title: "¿Cuántas páginas tiene el cómic personalizado?", body: `El cómic individual tiene ${plans.basic.pages} páginas para una mascota. El paquete estándar ofrece las mismas páginas para hasta dos mascotas y el Premium incluye ${plans.premium.pages} páginas para hasta cinco. En ambos paquetes, tus mascotas aparecen juntas en el cómic y el video. Todos los cómics se pueden leer en línea y descargar en PDF y EPUB.` },
      { title: "¿Voy a reconocer a mi mascota en el cómic?", body: "Las fotos guían el color del pelo, la forma de las orejas y las marcas distintivas. Los dibujos tienen un estilo propio y se crean con ayuda de IA. Puedes revisar la portada gratis antes de decidirte." },
      { title: "¿Qué fotos funcionan mejor?", body: "Sube una foto JPG, PNG o WebP bien iluminada, con la cara de tu perro o gato en foco. Un segundo ángulo ayuda si tiene manchas o marcas particulares." },
      { title: "¿Qué incluye mi compra?", body: "Lee tu cómic en línea o descarga el libro en PDF a doble página, el EPUB para tu aplicación de lectura o el PDF con páginas individuales para imprimir. Recibes la portada en formato cuadrado y vertical. Premium incluye ilustraciones de mayor resolución y una dedicatoria opcional. La entrega es exclusivamente digital." },
      { title: "¿Tengo que esperar en la página?", body: "Empezamos a ilustrar y armar las páginas cuando se confirma el pago. Puedes cerrar la pestaña. Con el enlace seguro que llega por correo puedes revisar el avance y descargar el PDF cuando esté listo." },
      { title: "¿Puedo hacerlo para regalar?", body: "Claro. Haz el pedido con tu correo y regala el PDF terminado. Recuerda usar fotos para las que tengas permiso. Premium te deja agregar unas palabras con una dedicatoria." },
      { title: "¿Quién puede ver mis fotos?", body: "Guardamos tus fotos en un espacio privado y las usamos para hacer tu cómic. La página pública solo se crea si decides compartir una ilustración. Las fotos originales se quedan privadas." },
    ],
    trust: [{ title: "Tus fotos se guardan en privado", body: "Tú eliges si quieres compartir una ilustración." }, { title: "Pago seguro", body: "Stripe procesa el pago." }, { title: "Entrega digital", body: "Recibe tu cómic en un enlace seguro por correo." }],
    privacyLink: "Leer el aviso de privacidad", last: { title: "Dale a tu mascota el papel principal.", body: "Elige tu foto favorita y mira su portada antes de pagar." }, landingLinks: "Encuentra el cómic ideal para tu mascota",
  },
};
