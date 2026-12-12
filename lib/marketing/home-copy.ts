import type { Locale, Style, Theme } from "../core";

type Feature = { title: string; body: string };
type ThemeCopy = Feature & { sample: string; alt: string };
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
  exampleArt: string;
  galleryTitle: string;
  galleryIntro: string;
  choose: string;
  themes: Record<Theme, ThemeCopy>;
  seasonal: Feature & { cta: string };
  processTitle: string;
  steps: [Feature, Feature, Feature];
  transform: Feature & { slider: string; before: string; after: string };
  styleTitle: string;
  styleIntro: string;
  styles: Record<Style, StyleCopy>;
  pricingTitle: string;
  pricingIntro: string;
  planNames: [string, string, string];
  planTag: string;
  planDescriptions: [string, string, string];
  planFeatures: [string[], string[], string[]];
  priceUnit: string;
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
    title: "Personalized Pet Comics from Your Photos",
    description: "Give your cat or dog their own illustrated adventure. Upload a photo, see a free personalized cover, and unlock a digital comic made for your pet.",
    hero: ["Your Pet.", "Their Adventure."],
    intro: "Give your pet the starring role in a digital comic book inspired by their photos, big personality, and little quirks.",
    create: "Create My Pet’s Comic", examples: "See Example Stories", free: "Free cover preview", guest: "No account needed",
    heroAlt: "A corgi in a teal bandana beside a tablet showing the same dog in a comic",
    bookAlt: "An illustrated pet adventure shown as a finished comic book",
    sampleStory: [
      "From the highest rooftop in town, Milo heard a tiny squeak. Someone needed a hero.",
      "He followed the sound all the way home. One daring dive under the sofa, and his favorite rubber duck was free!",
    ],
    exampleArt: "Example artwork",
    example: "Example", galleryTitle: "What adventure suits your pet?",
    galleryIntro: "Take a look at the stories we can make from your pet’s quirks and favorite things.", choose: "Choose this story",
    themes: {
      christmas: { title: "Christmas Adventure", sample: "The Missing Christmas Star", body: "Snowy rooftops, missing presents, and one very good pet on the case.", alt: "Illustrated example of a pet setting off on a snowy Christmas adventure" },
      superhero: { title: "My Pet Is a Superhero", sample: "Captain Corgi Saves the Day", body: "Your pet puts on a cape and becomes the neighborhood’s smallest, bravest hero.", alt: "Colorful sample comic artwork of a pet superhero" },
      "secret-life": { title: "The Secret Life of My Pet", sample: "The Great Snack Heist", body: "Find out what your little troublemaker gets up to while the house is empty.", alt: "Sample illustration of a pet on a secret mission at home" },
    },
    seasonal: { title: "A Christmas adventure starring their pet", body: "Give their favorite four-legged friend a starring role this Christmas. Start with a photo you have permission to use and turn their pet’s funniest habit into part of the story.", cta: "Make a Christmas Comic" },
    processTitle: "From camera roll to comic book",
    steps: [
      { title: "Add your pet’s photos", body: "Choose one to three sharp photos. A close-up helps us capture the little details that make them yours." },
      { title: "Pick their adventure", body: "Tell us what they love, then choose a story and an illustration style." },
      { title: "Meet your new main character", body: "See the personalized cover for free. If you love it, choose a digital package and get the finished comic by email." },
    ],
    transform: { title: "Same ears. Bigger adventures.", body: "Slide to see how an example pet photo becomes an illustrated character.", slider: "Compare the pet photo with the illustrated character", before: "Pet photo", after: "Illustrated pet" },
    styleTitle: "Pick a look for their story", styleIntro: "These examples show how the same idea can feel different in each style.",
    styles: {
      classic: { title: "Classic Comic", body: "Bold ink, bright colors, and plenty of action.", alt: "Example pet illustration with bold comic linework and rich primary colors" },
      cinematic: { title: "Cinematic 3D", body: "Expressive faces and soft, movie-like lighting.", alt: "Example pet in a three-dimensional animated style" },
      watercolor: { title: "Watercolor Storybook", body: "Soft washes and the warmth of a hand-painted book.", alt: "Example pet painted in soft watercolor washes" },
    },
    pricingTitle: "Choose your comic", pricingIntro: "Preview the cover for free, then pay once for the finished digital comic.",
    planNames: ["Basic", "Premium", "Ultimate Gift Bundle"], planTag: "Recommended",
    planDescriptions: ["A short adventure with their name on the cover.", "A longer story with room for two furry heroes.", "Three different adventures, made to give."],
    planFeatures: [["One pet", "{pages} illustrated pages", "Online comic and PDF"], ["Up to two pets", "{pages} illustrated pages", "Online flipbook and PDF", "Personal dedication and social images"], ["Up to two pets", "{stories} adventures with {pages} pages each", "Online flipbooks and PDFs", "Personal dedications and social images"]],
    priceUnit: "one-time", tax: "You’ll see the final total, including applicable tax, before you pay.", available: "Start With a Free Cover", unavailable: "Currently unavailable",
    faqTitle: "A few things you might be wondering",
    faq: [
      { title: "Will the comic look like my pet?", body: "We use your own photos to guide the illustrations, including the colors, ears, and markings. Artwork is AI-assisted and stylized. The free cover lets you see how your pet comes out before you decide to buy." },
      { title: "What photos work best?", body: "Use a sharp JPG, PNG, or WebP taken in good light. Include a clear view of your cat or dog’s face. A second angle helps if your pet has distinctive patches or markings." },
      { title: "What exactly will I receive?", body: "Your order includes a personalized digital comic and a downloadable PDF. Premium and the gift bundle include a personal dedication and additional sharing images. Physical printing and shipping aren’t included." },
      { title: "Do I have to stay on the site?", body: "After confirmed payment, we make your illustrations and assemble the pages. You can close this tab. Use the secure link in your email to return to your order, check progress, and download the PDF when it’s ready." },
      { title: "Can I make one as a gift?", body: "Yes. Order with your own email and share the finished PDF with the recipient. Make sure you have permission to use the photographs. Premium includes a dedication for a personal note." },
      { title: "Who can see the pet photos I upload?", body: "Your photos are stored privately and used to make your comic. A public sharing page only appears if you choose to publish an illustration. It contains the artwork you approve and keeps the original photos private." },
    ],
    trust: [{ title: "Private photo storage", body: "You choose whether to share any finished artwork." }, { title: "Secure payment", body: "Stripe processes your payment." }, { title: "Digital delivery", body: "Get your comic through a secure email link." }],
    privacyLink: "Read our privacy policy", last: { title: "Let’s give them their own comic.", body: "Start with a favorite photo. See their illustrated cover before you buy." }, landingLinks: "Find your kind of pet comic",
  },
  de: {
    title: "Personalisierte Tiercomics aus deinen Fotos",
    description: "Mach deinen Hund oder deine Katze zur Hauptfigur einer illustrierten Geschichte. Lade ein Foto hoch und sieh dir dein persönliches Comiccover kostenlos an.",
    hero: ["Dein Tier.", "Sein Abenteuer."],
    intro: "Aus echten Fotos, kleinen Eigenheiten und euren liebsten Momenten entsteht ein digitaler Comic mit deinem Haustier in der Hauptrolle.",
    create: "Comic für mein Tier erstellen", examples: "Beispielgeschichten ansehen", free: "Kostenlose Covervorschau", guest: "Ohne Kundenkonto",
    heroAlt: "Ein Corgi mit blaugrünem Halstuch neben einem Tablet, auf dem er als Comicfigur zu sehen ist",
    bookAlt: "Ein fertig gestalteter Tiercomic mit einem illustrierten Cover",
    sampleStory: [
      "Auf dem höchsten Dach der Stadt hörte Milo ein leises Quietschen. Jemand brauchte einen Helden.",
      "Er folgte dem Geräusch bis nach Hause. Ein beherzter Sprung unters Sofa und seine Lieblingsgummiente war frei!",
    ],
    exampleArt: "Beispielbilder",
    example: "Beispiel", galleryTitle: "Welches Abenteuer passt zu deinem Tier?",
    galleryIntro: "Entdecke, welche Geschichten aus den Eigenheiten und Lieblingsbeschäftigungen deines Tiers entstehen können.", choose: "Diese Geschichte wählen",
    themes: {
      christmas: { title: "Weihnachtsabenteuer", sample: "Der verschwundene Weihnachtsstern", body: "Verschneite Dächer, verschwundene Geschenke und ein Spürnäschen auf heißer Fährte.", alt: "Beispielillustration eines Haustiers in einem verschneiten Weihnachtsabenteuer" },
      superhero: { title: "Mein Tier hat Superkräfte", sample: "Captain Corgi rettet den Tag", body: "Mit einem Umhang und einer großen Portion Mut rettet dein Tier die Nachbarschaft.", alt: "Farbenfrohe Comiczeichnung eines tierischen Superhelden" },
      "secret-life": { title: "Das geheime Leben meines Tiers", sample: "Der große Leckerli-Coup", body: "Was macht dein kleiner Wirbelwind eigentlich, wenn niemand zu Hause ist?", alt: "Beispielillustration eines Haustiers auf geheimer Mission zu Hause" },
    },
    seasonal: { title: "Ein Weihnachtsgeschenk, das nur einmal existiert", body: "Schenke einem Tiermenschen eine Geschichte mit seinem Liebling in der Hauptrolle. Ein Foto, das du verwenden darfst, und eine typische Marotte reichen für den Anfang.", cta: "Weihnachtscomic gestalten" },
    processTitle: "Vom Lieblingsfoto zum eigenen Comic",
    steps: [
      { title: "Tierfotos hochladen", body: "Wähle ein bis drei scharfe Bilder. Auf einer Nahaufnahme lassen sich Fellzeichnung und Gesicht gut erkennen." },
      { title: "Ein Abenteuer wählen", body: "Verrate uns, was dein Tier liebt. Wähle dann das Thema und den Zeichenstil." },
      { title: "Deine Hauptfigur kennenlernen", body: "Sieh dir das Cover kostenlos an. Gefällt es dir, wählst du ein Paket und erhältst den fertigen Comic per E-Mail." },
    ],
    transform: { title: "Die gleichen Ohren. Ein neues Abenteuer.", body: "Zieh den Regler, um das Beispielfoto mit der fertigen Comicfigur zu vergleichen.", slider: "Tierfoto und illustrierte Figur vergleichen", before: "Tierfoto", after: "Comicfigur" },
    styleTitle: "Welcher Zeichenstil passt zu euch?", styleIntro: "Entdecke dieselbe Idee in drei unterschiedlichen Illustrationsstilen.",
    styles: {
      classic: { title: "Klassischer Comic", body: "Kräftige Linien, leuchtende Farben und jede Menge Action.", alt: "Beispielbild eines Haustiers mit kräftigen Comiclinien und leuchtenden Farben" },
      cinematic: { title: "3D wie im Kino", body: "Ausdrucksstarke Gesichter und warmes Licht wie im Animationsfilm.", alt: "Dreidimensional illustrierte Haustierfigur" },
      watercolor: { title: "Aquarell-Bilderbuch", body: "Zarte Farbverläufe wie in einem handgemalten Bilderbuch.", alt: "Haustier in sanften Aquarellfarben" },
    },
    pricingTitle: "Wähle dein Comicpaket", pricingIntro: "Die Covervorschau ist kostenlos. Für den fertigen digitalen Comic zahlst du einmalig.",
    planNames: ["Basis", "Premium", "Großes Geschenkpaket"], planTag: "Empfohlen",
    planDescriptions: ["Ein kurzes Abenteuer mit dem Namen deines Tiers auf dem Cover.", "Eine längere Geschichte für bis zu zwei tierische Helden.", "Drei unterschiedliche Geschichten zum Verschenken."],
    planFeatures: [["Ein Haustier", "{pages} illustrierte Seiten", "Online-Comic und PDF"], ["Bis zu zwei Haustiere", "{pages} illustrierte Seiten", "Online-Blätterbuch und PDF", "Persönliche Widmung und Bilder zum Teilen"], ["Bis zu zwei Haustiere", "{stories} Abenteuer mit je {pages} Seiten", "Online-Blätterbücher und PDFs", "Widmungen und Bilder zum Teilen"]],
    priceUnit: "einmalig", tax: "Den Gesamtbetrag inklusive anfallender Steuern siehst du vor der Zahlung.", available: "Kostenloses Cover gestalten", unavailable: "Derzeit nicht verfügbar",
    faqTitle: "Häufige Fragen", faq: [
      { title: "Erkenne ich mein Tier im Comic wieder?", body: "Wir nutzen deine Fotos als Vorlage für Fellfarben, Ohren und besondere Merkmale. Die Illustrationen entstehen mit KI-Unterstützung. In der kostenlosen Covervorschau siehst du vor dem Kauf, wie die Figur aussieht." },
      { title: "Welche Fotos eignen sich am besten?", body: "Ein gut belichtetes Bild im JPG-, PNG- oder WebP-Format eignet sich am besten. Das Gesicht sollte scharf zu sehen sein. Ein Foto aus einer anderen Perspektive hilft bei besonderen Fellzeichnungen." },
      { title: "Was bekomme ich nach dem Kauf?", body: "Du erhältst deinen personalisierten Online-Comic und ein PDF zum Herunterladen. Premium und das Geschenkpaket enthalten eine Widmung und separate Bilder zum Teilen. Druck und Versand sind nicht enthalten." },
      { title: "Muss ich auf der Seite bleiben?", body: "Nach bestätigter Zahlung erstellen wir deinen Comic. Du kannst die Seite schließen und später über den sicheren E-Mail-Link den Stand prüfen und das fertige PDF herunterladen." },
      { title: "Kann ich den Comic verschenken?", body: "Ja. Bestelle mit deiner eigenen E-Mail-Adresse und verschenke das fertige PDF. Achte darauf, dass du die Fotos verwenden darfst. Mit Premium kannst du eine persönliche Widmung hinzufügen." },
      { title: "Wer sieht meine hochgeladenen Fotos?", body: "Wir speichern deine Fotos privat und verwenden sie zur Erstellung deines Comics. Du entscheidest selbst, ob du eine freigegebene Illustration über eine öffentliche Seite teilen möchtest. Die Originalfotos bleiben privat." },
    ],
    trust: [{ title: "Deine Fotos bleiben privat", body: "Du entscheidest, welche fertigen Illustrationen du teilst." }, { title: "Sichere Zahlung", body: "Die Zahlung läuft über Stripe." }, { title: "Digitale Lieferung", body: "Du bekommst einen sicheren Link per E-Mail." }],
    privacyLink: "Zur Datenschutzerklärung", last: { title: "Dein Tier verdient eine eigene Geschichte.", body: "Lade dein Lieblingsfoto hoch und sieh dir das Cover kostenlos an." }, landingLinks: "Weitere Ideen für deinen Tiercomic",
  },
  fr: {
    title: "BD personnalisée avec les photos de votre animal",
    description: "Votre chat ou votre chien devient le héros d’une BD illustrée à son image. Ajoutez une photo et découvrez gratuitement votre couverture personnalisée.",
    hero: ["Votre animal.", "Son aventure."],
    intro: "Faites de votre compagnon le héros d’une BD numérique sur mesure. Ses photos, son caractère et ses petites manies nous inspirent une histoire rien qu’à lui.",
    create: "Créer la BD de mon animal", examples: "Voir des exemples de BD", free: "Couverture gratuite à découvrir", guest: "Sans création de compte",
    heroAlt: "Un corgi au foulard bleu-vert à côté d’une tablette qui le montre en personnage de BD",
    bookAlt: "Une BD animalière avec sa couverture illustrée",
    sampleStory: [
      "Du haut du plus grand immeuble de la ville, Milo entendit un petit couinement. Quelqu’un avait besoin d’un héros.",
      "Le bruit le ramena jusque chez lui. Un plongeon sous le canapé et son canard en caoutchouc préféré était libre !",
    ],
    exampleArt: "Exemples d’illustrations",
    example: "Exemple", galleryTitle: "Quelle histoire lui ressemble ?",
    galleryIntro: "Imaginez votre compagnon en héros du quartier, en détective de Noël ou en petit filou.", choose: "Choisir cette aventure",
    themes: {
      christmas: { title: "Une aventure de Noël", sample: "L’Étoile de Noël disparue", body: "Des toits enneigés, des cadeaux introuvables et un détective à quatre pattes.", alt: "Exemple de BD où un animal part à l’aventure dans un décor de Noël enneigé" },
      superhero: { title: "Mon animal a des super-pouvoirs", sample: "Capitaine Corgi à la rescousse", body: "Avec une cape et beaucoup de courage, votre compagnon vient en aide à tout le quartier.", alt: "Illustration colorée d’un animal en super-héros" },
      "secret-life": { title: "La vie secrète de mon animal", sample: "Le Casse des croquettes", body: "Que fait votre petit filou quand la maison est vide ? L’enquête commence.", alt: "Exemple d’illustration d’un animal en mission secrète dans une maison" },
    },
    seasonal: { title: "Un cadeau de Noël qu’on ne trouvera sous aucun autre sapin", body: "Offrez à un amoureux des animaux une histoire dont son compagnon est la vedette. Partez d’une photo que vous avez le droit d’utiliser et glissez une petite manie dans le récit.", cta: "Créer une BD de Noël" },
    processTitle: "De votre galerie photos à la BD",
    steps: [
      { title: "Ajoutez ses photos", body: "Choisissez une à trois images nettes. Un portrait de près permet de bien voir le museau et les marques du pelage." },
      { title: "Choisissez son aventure", body: "Racontez-nous ce qu’il adore, puis choisissez un univers et un style d’illustration." },
      { title: "Découvrez votre héros", body: "Découvrez gratuitement sa couverture. Si elle vous plaît, choisissez une formule et recevez la BD terminée par e-mail." },
    ],
    transform: { title: "Les mêmes oreilles, une toute nouvelle histoire", body: "Déplacez le curseur pour passer de la photo d’exemple au personnage illustré.", slider: "Comparer la photo et le personnage illustré", before: "Photo de l’animal", after: "Animal illustré" },
    styleTitle: "À chaque histoire son coup de crayon", styleIntro: "Voyez comment trois styles donnent un ton différent à la même idée.",
    styles: {
      classic: { title: "BD classique", body: "Des traits francs, des couleurs vives et des scènes pleines d’action.", alt: "Animal dessiné avec des contours marqués et des couleurs vives" },
      cinematic: { title: "Animation 3D", body: "Des regards expressifs et la lumière douce d’un film d’animation.", alt: "Personnage animal illustré dans un style d’animation 3D" },
      watercolor: { title: "Album à l’aquarelle", body: "Des touches de couleur légères, comme dans un album peint à la main.", alt: "Animal illustré à l’aquarelle avec des couleurs douces" },
    },
    pricingTitle: "Choisissez votre formule", pricingIntro: "La couverture est à découvrir gratuitement. La BD numérique s’achète en un seul paiement.",
    planNames: ["Essentiel", "Premium", "Coffret cadeau"], planTag: "Recommandé",
    planDescriptions: ["Une aventure courte avec son nom sur la couverture.", "Une histoire plus longue pour un ou deux compagnons.", "Trois aventures différentes à offrir."],
    planFeatures: [["Un animal", "{pages} pages illustrées", "BD en ligne et PDF"], ["Jusqu’à deux animaux", "{pages} pages illustrées", "BD à feuilleter et PDF", "Dédicace personnelle et images à partager"], ["Jusqu’à deux animaux", "{stories} aventures de {pages} pages", "BD à feuilleter et PDF", "Dédicaces et images à partager"]],
    priceUnit: "paiement unique", tax: "Le montant total, taxes applicables comprises, s’affiche avant le paiement.", available: "Créer une couverture gratuite", unavailable: "Indisponible pour le moment",
    faqTitle: "Vos questions, nos réponses", faq: [
      { title: "Est-ce que je reconnaîtrai vraiment mon animal ?", body: "Ses photos guident les illustrations, notamment pour la couleur du pelage, les oreilles et les marques distinctives. La création est assistée par IA. La couverture gratuite vous permet de juger du résultat avant l’achat." },
      { title: "Quelles photos dois-je choisir ?", body: "Privilégiez une photo JPG, PNG ou WebP bien éclairée, avec un visage net. Un deuxième angle peut aider à reproduire les taches particulières du pelage." },
      { title: "Que vais-je recevoir ?", body: "Votre commande comprend la BD personnalisée en ligne et un PDF à télécharger. Premium et le coffret ajoutent une dédicace et des images à partager. Aucune impression ni livraison postale n’est prévue." },
      { title: "Dois-je garder la page ouverte ?", body: "La création démarre après confirmation du paiement. Vous pouvez fermer la page. Le lien sécurisé reçu par e-mail vous permet de suivre la commande et de télécharger le PDF une fois prêt." },
      { title: "Puis-je offrir une BD ?", body: "Oui, commandez avec votre adresse e-mail puis offrez le PDF. Assurez-vous de pouvoir utiliser les photos de départ. Avec Premium, ajoutez une dédicace en quelques mots." },
      { title: "Qui peut voir mes photos ?", body: "Les photos sont conservées dans un espace privé pour créer votre BD. Une page publique n’est créée que si vous décidez de partager l’illustration de votre choix. Les photos d’origine restent privées." },
    ],
    trust: [{ title: "Photos conservées en privé", body: "Vous choisissez quelles illustrations partager." }, { title: "Paiement sécurisé", body: "Stripe prend en charge le paiement." }, { title: "Livraison numérique", body: "Recevez votre BD via un lien sécurisé par e-mail." }],
    privacyLink: "Consulter la politique de confidentialité", last: { title: "Il est temps de lui donner le premier rôle.", body: "Choisissez une photo que vous aimez et découvrez sa couverture avant l’achat." }, landingLinks: "Trouvez la BD qui lui correspond",
  },
  "pt-br": {
    title: "Quadrinhos personalizados com as fotos do seu pet",
    description: "Transforme seu gato ou cachorro no protagonista de uma aventura ilustrada. Envie uma foto e veja a capa personalizada de graça antes de comprar.",
    hero: ["Seu pet.", "A aventura é dele."],
    intro: "Seu melhor amigo vira protagonista de um gibi digital feito só para ele, com as fotos, as manias e as memórias que fazem parte da vida de vocês.",
    create: "Criar o gibi do meu pet", examples: "Ver exemplos de histórias", free: "Prévia grátis da capa", guest: "Sem precisar criar conta",
    heroAlt: "Um corgi com lenço azul-petróleo ao lado de um tablet que mostra o mesmo cão em quadrinhos",
    bookAlt: "Gibi de aventura de um pet com capa ilustrada",
    sampleStory: [
      "Do telhado mais alto da cidade, Milo ouviu um guincho bem baixinho. Alguém precisava de um herói.",
      "O som levou Milo de volta para casa. Com um mergulho corajoso debaixo do sofá, ele libertou seu patinho de borracha favorito!",
    ],
    exampleArt: "Exemplos de ilustração",
    example: "Exemplo", galleryTitle: "Qual aventura tem a cara do seu pet?",
    galleryIntro: "Da missão secreta na sala até a aventura de Natal, cada história tem espaço para as manias dele.", choose: "Escolher essa história",
    themes: {
      christmas: { title: "Aventura de Natal", sample: "A Estrela de Natal Sumiu", body: "Telhados nevados, presentes sumidos e um detetive de quatro patas atrás de pistas.", alt: "Exemplo de quadrinho com um pet em uma aventura de Natal na neve" },
      superhero: { title: "Meu Pet é um Super-Herói", sample: "Capitão Corgi Salva o Dia", body: "Com uma capa e coragem de sobra, seu pet salva o dia na vizinhança.", alt: "Ilustração colorida em quadrinhos de um pet super-herói" },
      "secret-life": { title: "A Vida Secreta do Meu Pet", sample: "O Grande Roubo dos Petiscos", body: "Será que a casa fica mesmo em silêncio quando você sai? Seu pet tem outros planos.", alt: "Exemplo de ilustração de um pet em missão secreta dentro de casa" },
    },
    seasonal: { title: "Um presente de Natal com o jeitinho dele", body: "Surpreenda quem ama pet com uma aventura estrelada pelo companheiro de quatro patas. Escolha uma foto que você possa usar e conte aquela mania que faz todo mundo rir.", cta: "Criar um gibi de Natal" },
    processTitle: "Da galeria do celular para o gibi",
    steps: [
      { title: "Envie as fotos do seu pet", body: "Separe de uma a três fotos nítidas. Um retrato de perto ajuda a mostrar as manchinhas, o focinho e o olhar." },
      { title: "Escolha a aventura", body: "Conte do que ele gosta e escolha o tema e o estilo dos desenhos." },
      { title: "Conheça o protagonista", body: "Veja a capa personalizada de graça. Gostou? Escolha o pacote e receba o gibi pronto por e-mail." },
    ],
    transform: { title: "As mesmas orelhas, outra aventura", body: "Arraste para comparar a foto de exemplo com o personagem ilustrado.", slider: "Comparar a foto do pet com o desenho", before: "Foto do pet", after: "Personagem ilustrado" },
    styleTitle: "Escolha o traço da história", styleIntro: "Veja como cada estilo dá um clima diferente à mesma ideia.",
    styles: {
      classic: { title: "Quadrinho Clássico", body: "Contornos marcantes, cores fortes e muita ação.", alt: "Exemplo de pet com traço de quadrinho e cores fortes" },
      cinematic: { title: "Animação 3D", body: "Expressões cheias de vida e luz suave de filme.", alt: "Exemplo de personagem pet em estilo de animação 3D" },
      watercolor: { title: "Livro em Aquarela", body: "Cores suaves com o encanto de um livro pintado à mão.", alt: "Exemplo de pet ilustrado em tons suaves de aquarela" },
    },
    pricingTitle: "Escolha seu pacote", pricingIntro: "Veja a capa de graça e faça um pagamento único pelo gibi digital completo.",
    planNames: ["Básico", "Premium", "Pacote Presente"], planTag: "Recomendado",
    planDescriptions: ["Uma aventura curtinha com o nome dele na capa.", "Uma história mais longa para até dois companheiros.", "Três aventuras diferentes para presentear."],
    planFeatures: [["Um pet", "{pages} páginas ilustradas", "Gibi online e PDF"], ["Até dois pets", "{pages} páginas ilustradas", "Gibi para folhear e PDF", "Dedicatória e imagens para compartilhar"], ["Até dois pets", "{stories} aventuras de {pages} páginas", "Gibis para folhear e PDFs", "Dedicatórias e imagens para compartilhar"]],
    priceUnit: "pagamento único", tax: "O total com os impostos aplicáveis aparece antes do pagamento.", available: "Começar pela capa grátis", unavailable: "Indisponível no momento",
    faqTitle: "Perguntas frequentes", faq: [
      { title: "Meu pet vai ficar parecido com o desenho?", body: "As fotos servem de referência para a cor do pelo, o formato das orelhas e as marcas. As ilustrações estilizadas são feitas com auxílio de IA. Você pode conferir a capa grátis antes de comprar." },
      { title: "Quais fotos posso enviar?", body: "Use uma foto JPG, PNG ou WebP, em boa luz e com o rosto do seu cachorro ou gato em foco. Uma segunda foto de outro ângulo ajuda a mostrar as marquinhas dele." },
      { title: "O que vou receber?", body: "Seu pedido inclui um gibi digital e o PDF para baixar. O Premium e o Pacote Presente incluem dedicatória e imagens extras para compartilhar. Impressão e entrega física não estão incluídas." },
      { title: "Preciso ficar com a página aberta?", body: "Depois que o pagamento for confirmado, a gente prepara as ilustrações e monta as páginas. Você pode sair e voltar pelo link seguro que chega por e-mail. Quando ficar pronto, é só baixar o PDF." },
      { title: "Posso fazer um gibi de presente?", body: "Sim. Use seu e-mail na compra e mande o PDF pronto para a pessoa. Confira se você tem permissão para usar as fotos. Com o Premium, dá para incluir uma dedicatória." },
      { title: "Quem pode ver as fotos que eu enviar?", body: "As fotos ficam em um espaço privado e servem para criar seu gibi. Uma página pública só é criada se você decidir compartilhar um desenho. As fotos originais continuam privadas." },
    ],
    trust: [{ title: "Fotos guardadas em ambiente privado", body: "Você escolhe quais desenhos quer compartilhar." }, { title: "Pagamento seguro", body: "O pagamento é processado pela Stripe." }, { title: "Entrega digital", body: "Receba o gibi por um link seguro no e-mail." }],
    privacyLink: "Ler a política de privacidade", last: { title: "Bora colocar seu pet na capa?", body: "Escolha uma foto favorita e veja a capa personalizada antes de comprar." }, landingLinks: "Encontre o gibi ideal para seu pet",
  },
  es: {
    title: "Cómics personalizados con fotos de tu mascota",
    description: "Convierte a tu perro o gato en protagonista de una aventura ilustrada. Sube una foto y conoce su portada personalizada gratis antes de comprar.",
    hero: ["Tu mascota.", "Su gran aventura."],
    intro: "Tu compañero de cuatro patas protagoniza un cómic digital hecho a su medida, inspirado en sus fotos, sus travesuras y los recuerdos que comparten.",
    create: "Crear el cómic de mi mascota", examples: "Ver historias de ejemplo", free: "Vista previa gratis", guest: "Sin crear una cuenta",
    heroAlt: "Un corgi con un pañuelo verde azulado al lado de una tableta que lo muestra como personaje de cómic",
    bookAlt: "Cómic terminado con una mascota en la portada ilustrada",
    sampleStory: [
      "Desde la azotea más alta de la ciudad, Milo oyó un pequeño chillido. Alguien necesitaba un héroe.",
      "Siguió el sonido hasta su casa. ¡Un salto audaz debajo del sofá y su patito de hule favorito quedó libre!",
    ],
    exampleArt: "Ejemplos de ilustraciones",
    example: "Ejemplo", galleryTitle: "¿Qué aventura le queda mejor?",
    galleryIntro: "Elige una historia con espacio para sus gustos, sus talentos y esa travesura que siempre vuelves a contar.", choose: "Elegir esta historia",
    themes: {
      christmas: { title: "Aventura de Navidad", sample: "La Estrella de Navidad Perdida", body: "Tejados nevados, regalos extraviados y un detective peludo buscando pistas.", alt: "Cómic de ejemplo con una mascota en un paisaje navideño nevado" },
      superhero: { title: "Mi Mascota es un Superhéroe", sample: "Capitán Corgi al Rescate", body: "Una capa y mucho valor para salvar a los amigos de la colonia.", alt: "Ilustración colorida de una mascota con una capa de superhéroe" },
      "secret-life": { title: "La Vida Secreta de Mi Mascota", sample: "El Gran Robo de las Croquetas", body: "Descubre qué planea tu pequeño travieso cuando se queda solo en casa.", alt: "Ilustración de ejemplo de una mascota en una misión secreta en casa" },
    },
    seasonal: { title: "Un regalo de Navidad con su nombre y sus travesuras", body: "Sorprende a alguien que adora a su mascota. Solo necesitas una foto que tengas permiso de usar y un detalle muy suyo para empezar su aventura navideña.", cta: "Crear un cómic de Navidad" },
    processTitle: "De tus fotos a su propio cómic",
    steps: [
      { title: "Sube sus fotos", body: "Elige de una a tres fotos claras. Un retrato de cerca ayuda a ver sus ojos, sus orejas y las marcas de su pelaje." },
      { title: "Elige su aventura", body: "Cuéntanos lo que más disfruta y escoge el tema y el estilo de ilustración." },
      { title: "Conoce al protagonista", body: "Mira su portada personalizada gratis. Si te encanta, elige un paquete y recibe el cómic completo por correo." },
    ],
    transform: { title: "Las mismas orejas, una aventura nueva", body: "Desliza para comparar la foto de ejemplo con el personaje ilustrado.", slider: "Comparar la foto con el personaje ilustrado", before: "Foto de la mascota", after: "Versión ilustrada" },
    styleTitle: "Elige cómo quieres que se vea su historia", styleIntro: "Una misma idea cambia de ambiente según el estilo que elijas.",
    styles: {
      classic: { title: "Cómic Clásico", body: "Trazos firmes, colores vivos y mucha acción.", alt: "Mascota de ejemplo con líneas de cómic y colores intensos" },
      cinematic: { title: "Animación 3D", body: "Caritas expresivas y la luz cálida de una película animada.", alt: "Personaje animal dibujado con estilo de animación 3D" },
      watercolor: { title: "Cuento en Acuarela", body: "Tonos suaves como los de un álbum pintado a mano.", alt: "Mascota de ejemplo ilustrada con tonos suaves de acuarela" },
    },
    pricingTitle: "Elige tu paquete", pricingIntro: "Mira la portada gratis y haz un solo pago por el cómic digital completo.",
    planNames: ["Básico", "Premium", "Paquete de Regalo"], planTag: "Recomendado",
    planDescriptions: ["Una aventura corta con su nombre en la portada.", "Una historia más larga para hasta dos mascotas.", "Tres aventuras distintas para regalar."],
    planFeatures: [["Una mascota", "{pages} páginas ilustradas", "Cómic en línea y PDF"], ["Hasta dos mascotas", "{pages} páginas ilustradas", "Cómic para hojear y PDF", "Dedicatoria e imágenes para compartir"], ["Hasta dos mascotas", "{stories} aventuras de {pages} páginas", "Cómics para hojear y PDF", "Dedicatorias e imágenes para compartir"]],
    priceUnit: "pago único", tax: "Verás el total con los impuestos aplicables antes de pagar.", available: "Empezar con una portada gratis", unavailable: "Por ahora no está disponible",
    faqTitle: "Preguntas frecuentes", faq: [
      { title: "¿Voy a reconocer a mi mascota en el cómic?", body: "Las fotos guían el color del pelo, la forma de las orejas y las marcas distintivas. Los dibujos tienen un estilo propio y se crean con ayuda de IA. Puedes revisar la portada gratis antes de decidirte." },
      { title: "¿Qué fotos funcionan mejor?", body: "Sube una foto JPG, PNG o WebP bien iluminada, con la cara de tu perro o gato en foco. Un segundo ángulo ayuda si tiene manchas o marcas particulares." },
      { title: "¿Qué incluye mi compra?", body: "Recibes un cómic digital y un PDF para descargar. Premium y el Paquete de Regalo incluyen dedicatoria e imágenes extra para compartir. La impresión y el envío físico no están incluidos." },
      { title: "¿Tengo que esperar en la página?", body: "Empezamos a ilustrar y armar las páginas cuando se confirma el pago. Puedes cerrar la pestaña. Con el enlace seguro que llega por correo puedes revisar el avance y descargar el PDF cuando esté listo." },
      { title: "¿Puedo hacerlo para regalar?", body: "Claro. Haz el pedido con tu correo y regala el PDF terminado. Recuerda usar fotos para las que tengas permiso. Premium te deja agregar unas palabras con una dedicatoria." },
      { title: "¿Quién puede ver mis fotos?", body: "Guardamos tus fotos en un espacio privado y las usamos para hacer tu cómic. La página pública solo se crea si decides compartir una ilustración. Las fotos originales se quedan privadas." },
    ],
    trust: [{ title: "Tus fotos se guardan en privado", body: "Tú eliges si quieres compartir una ilustración." }, { title: "Pago seguro", body: "Stripe procesa el pago." }, { title: "Entrega digital", body: "Recibe tu cómic en un enlace seguro por correo." }],
    privacyLink: "Leer el aviso de privacidad", last: { title: "Dale a tu mascota el papel principal.", body: "Elige tu foto favorita y mira su portada antes de pagar." }, landingLinks: "Encuentra el cómic ideal para tu mascota",
  },
};
