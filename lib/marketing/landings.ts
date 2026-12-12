import type { Locale, Theme } from "../core";
import { locales } from "../core";

export const landingIntents = ["cat", "dog", "christmas", "memorial", "superhero"] as const;
export type LandingIntent = (typeof landingIntents)[number];

type Detail = { title: string; body: string };

type Landing = {
  slug: string;
  title: string;
  headline: string;
  description: string;
  details: [Detail, Detail];
  question: Detail;
};

export const landingArt: Record<LandingIntent, { image: string; theme?: Theme }> = {
  cat: { image: "/art/secret-life.webp", theme: "secret-life" },
  dog: { image: "/art/comic-pet.webp" },
  christmas: { image: "/art/christmas.webp", theme: "christmas" },
  memorial: { image: "/art/watercolor.webp" },
  superhero: { image: "/art/superhero.webp", theme: "superhero" },
};

export const landingCopy: Record<Locale, Record<LandingIntent, Landing>> = {
  en: {
    cat: {
      slug: "personalized-cat-comic", title: "Personalized Cat Comic",
      headline: "A comic starring the real boss of the house",
      description: "Give your cat a personalized comic inspired by their photos, favorite hiding places, and highly questionable household rules.",
      details: [{ title: "The cat you know, down to the whiskers", body: "Start with a clear face photo, then add a second angle if your cat has an unusual patch or a distinctive tail. Tell us about the box they won’t leave, the tap they insist on drinking from, or the chair nobody else is allowed to sit in. Those details give the story its character." }, { title: "Give their secret life a plot", body: "Choose The Secret Life of My Pet for a kitchen caper or an undercover mission to recover the missing treats. The free illustrated cover is your chance to see your cat in the starring role before deciding to buy the full digital comic." }],
      question: { title: "Can I make a comic about two cats?", body: "Premium can feature up to two pets. Include individual photos so the illustrations have a clear reference for each cat, especially if they’re the same color." },
    },
    dog: {
      slug: "personalized-dog-comic", title: "Personalized Dog Comic",
      headline: "Your dog finally gets the starring role",
      description: "Turn your dog’s photos, favorite walk, and signature tail wag into a comic adventure made just for them.",
      details: [{ title: "Start with the details you’d recognize anywhere", body: "A white blaze, one ear that won’t stand up, a favorite squeaky toy. Choose a clear portrait and tell us a little about your dog’s personality. We use the photos as illustration references and your stories as inspiration for the plot." }, { title: "Pick the kind of trouble they’d get into", body: "An enthusiastic doorbell detective might suit a Christmas mystery. A fearless friend who greets the mail carrier every day might be a neighborhood superhero. Choose the theme that feels right and see an illustrated cover before you pay for the book." }],
      question: { title: "Can I use a photo from my phone?", body: "Yes. Pick a well-lit JPG, PNG, or WebP where you can see their face clearly. A second photo from the side can help show their markings." },
    },
    christmas: {
      slug: "christmas-pet-gift", title: "Personalized Christmas Gift for Pet Lovers",
      headline: "A Christmas adventure with their pet on the cover",
      description: "Make a personalized Christmas comic for someone who talks about their cat or dog like family. See the illustrated cover before you buy.",
      details: [{ title: "Put the family favorite in a Christmas story", body: "In Christmas Adventure, there’s a festive mystery waiting for a very particular pet. Tell us about the midnight snack they’re always after or how they react when the decorations come out. Their name and little habits make the story feel like yours." }, { title: "A digital gift you can send or print", body: "Order with your own email address so you can control the surprise. Share the finished PDF, or print it yourself to slip into a card. Choose Premium to include a dedication in the book. Leave time for personalized illustrations to be made after payment." }],
      question: { title: "Can I use a photo of somebody else’s pet?", body: "Yes, with permission to use the photo. Use an image where the animal’s face and coloring are visible." },
    },
    memorial: {
      slug: "pet-memorial-book", title: "Illustrated Pet Memorial Book",
      headline: "Remember the little things that made them yours",
      description: "A photo, a familiar place, and a story only your family tells. A pet remembrance book can make space for the memories you want to keep.",
      details: [{ title: "Begin with an ordinary memory", body: "The spot they chose to nap in, the sound of their paws on the floor, or the way they waited when you came home can be enough. Write down a few details around one photo and keep them together. You can share them with a friend or keep them private." }, { title: "A dedicated memorial theme is planned", body: "We’re preparing Forever in My Heart as a quiet celebration of your pet’s life. The theme isn’t available to order yet. The watercolor image shows one illustration style we offer, and you’re welcome to explore the available stories if one feels right for your family." }],
      question: { title: "What kind of photos would I need?", body: "A sharp photo in familiar surroundings is a good starting point. The most meaningful memory may come from an everyday moment you photographed long ago." },
    },
    superhero: {
      slug: "pet-superhero", title: "Personalized Pet Superhero Comic",
      headline: "Every neighborhood needs a four-legged superhero",
      description: "Give your cat or dog a cape, a mission, and a comic of their own. Their real photos and little habits inspire the character.",
      details: [{ title: "Find their real superpower", body: "Some pets can hear a treat bag from three rooms away. Others know exactly when you need company. Pick a quality that makes your pet special. In the story, their talent becomes the skill that helps a friend and saves the day." }, { title: "See the cover before the adventure begins", body: "Choose Classic Comic for bold colors and inked outlines, or see how your hero looks in a softer style. You’ll get a free cover with your pet’s name and an illustrated version of them. A paid package unlocks the full adventure and a downloadable PDF." }],
      question: { title: "Does the story use known superhero characters?", body: "Your pet is the star of an original neighborhood adventure. Their powers and costume are inspired by their character and your chosen style." },
    },
  },
  de: {
    cat: {
      slug: "personalisierter-katzen-comic", title: "Personalisierter Katzen-Comic",
      headline: "Ein Comic für die heimliche Chefin des Hauses",
      description: "Aus den Fotos, den Lieblingsverstecken und den kleinen Eigenheiten deiner Katze entsteht ein ganz persönlicher Katzen-Comic.",
      details: [{ title: "Woran würdest du sie sofort erkennen?", body: "Ein Fleck an der Nase oder ein besonders buschiger Schwanz kann im Bild den Unterschied machen. Nimm ein scharfes Porträt und bei Bedarf ein zweites Foto aus einem anderen Winkel. Erzähl uns vom Lieblingskarton oder dem Fensterplatz, den deine Katze jeden Tag verteidigt." }, { title: "Was passiert, wenn niemand zusieht?", body: "Im geheimen Leben deiner Katze wird der Küchenschrank zum Tatort und ein verschwundenes Leckerli zum großen Fall. In der kostenlosen Vorschau triffst du deine Katze als Comicfigur, bevor du dich für die ganze Geschichte entscheidest." }],
      question: { title: "Passen zwei Katzen in dieselbe Geschichte?", body: "Im Premium-Paket haben bis zu zwei Tiere Platz. Wähle für jede Katze ein eigenes, gut belichtetes Foto, besonders wenn sie sich ähnlich sehen." },
    },
    dog: {
      slug: "personalisierter-hunde-comic", title: "Personalisierter Hunde-Comic",
      headline: "Endlich spielt dein Hund die Hauptrolle",
      description: "Mach aus einem Lieblingsfoto, der vertrauten Gassirunde und den besonderen Eigenheiten deines Hundes ein illustriertes Abenteuer.",
      details: [{ title: "Vom Schlappohr bis zum Lieblingsspielzeug", body: "Eine Blesse, ein Knickohr oder der alte Ball, den dein Hund überallhin mitnimmt: Genau solche Dinge machen ihn unverwechselbar. Lade ein gut erkennbares Foto hoch und erzähl uns von einer Gewohnheit, die typisch für ihn ist." }, { title: "Welches Abenteuer hätte er selbst gewählt?", body: "Ein aufmerksamer Wachhund könnte einen Weihnachtsfall lösen. Ein neugieriger Draufgänger hilft als Superheld der Nachbarschaft. Wähle die Richtung und schau dir das persönliche Cover kostenlos an, bevor du den digitalen Comic kaufst." }],
      question: { title: "Reicht ein Handyfoto?", body: "Ja. Ein helles, scharfes JPG, PNG oder WebP mit gut erkennbarem Gesicht reicht aus. Eine Seitenansicht hilft, wenn Fellzeichnung oder Ohren besonders auffallen." },
    },
    christmas: {
      slug: "weihnachtsgeschenk-tierliebhaber", title: "Personalisiertes Weihnachtsgeschenk für Tierliebhaber",
      headline: "Zu Weihnachten kommt ihr Liebling aufs Cover",
      description: "Gestalte einen Weihnachtscomic für jemanden, dessen Katze oder Hund zur Familie gehört. Das persönliche Cover siehst du vor dem Kauf.",
      details: [{ title: "Ein Weihnachtsabenteuer für ein ganz besonderes Tier", body: "Ein verschwundener Stern und verschneite Dächer warten auf eine tierische Spürnase. Vielleicht jagt der Hund jede Schleife oder die Katze nimmt den Tannenbaum besonders genau unter die Lupe. Mit einem solchen Detail wird aus einem Weihnachtsmärchen ihre Geschichte." }, { title: "Digital verschenken oder selbst ausdrucken", body: "Bestelle mit deiner eigenen E-Mail-Adresse, damit die Überraschung bei dir landet. Du kannst das fertige PDF verschicken oder selbst ausdrucken und in eine Karte legen. Premium enthält Platz für deine Widmung. Plane nach dem Kauf Zeit für die individuellen Illustrationen ein." }],
      question: { title: "Darf ich das Foto des Beschenkten verwenden?", body: "Verwende ein Foto, für das du die nötige Erlaubnis hast. Gesicht und Fellzeichnung sollten darauf gut zu erkennen sein." },
    },
    memorial: {
      slug: "erinnerungsbuch-haustier", title: "Illustriertes Erinnerungsbuch für dein Haustier",
      headline: "Ein Platz für die Dinge, die euch verbunden haben",
      description: "Ein vertrauter Blick, der Lieblingsplatz und eine kleine Geschichte, die nur ihr kennt. Solche Erinnerungen dürfen ihren eigenen Platz haben.",
      details: [{ title: "Ein Foto reicht für den Anfang", body: "Vielleicht fällt dir zuerst die Ecke im Garten ein, in der dein Tier so gern lag. Schreib auf, was du beim Ansehen des Fotos wieder vor dir siehst. Der Text darf kurz bleiben und muss niemandem gezeigt werden." }, { title: "Ein eigenes Erinnerungsthema ist geplant", body: "Für Immer im Herzen soll das Leben deines Tiers behutsam würdigen. Das Thema kann noch nicht bestellt werden. Das Beispielbild zeigt unseren Aquarellstil. Wenn sich eine verfügbare Geschichte passend anfühlt, kannst du dir dafür ein unverbindliches Cover ansehen." }],
      question: { title: "Muss das Foto besonders neu sein?", body: "Ein älteres Foto eignet sich ebenfalls, wenn das Tier gut zu erkennen ist. Entscheidend ist, welche Erinnerung das Bild für dich festhält." },
    },
    superhero: {
      slug: "haustier-superheld-comic", title: "Personalisierter Superhelden-Comic mit deinem Haustier",
      headline: "Dein Tier rettet die Nachbarschaft",
      description: "Gestalte einen Superhelden-Comic, in dem dein Hund oder deine Katze aus echten Fotos und typischen Eigenheiten zur Hauptfigur wird.",
      details: [{ title: "Welche Superkraft hat dein Tier schon jetzt?", body: "Manche Hunde hören die Leckerli-Tüte durch drei Türen. Manche Katzen spüren sofort, wenn ein Mensch Gesellschaft braucht. Aus einem solchen Talent machen wir die Fähigkeit, mit der dein Tier im Comic jemandem hilft." }, { title: "Als Comicfigur auf dem eigenen Cover", body: "Im klassischen Stil wirken Umhang und Rettungsaktion besonders dynamisch. Du kannst dich auch für eine sanftere Illustration entscheiden. Die kostenlose Covervorschau zeigt dein Tier in seiner neuen Rolle. Den ganzen Comic gibt es als digitales Paket mit PDF." }],
      question: { title: "Ist die Geschichte an eine bekannte Superheldenserie angelehnt?", body: "Dein Tier bekommt ein eigenes Abenteuer, mit einem Kostüm und Talenten, die sich an deiner Geschichte und dem Zeichenstil orientieren." },
    },
  },
  fr: {
    cat: {
      slug: "bd-personnalisee-chat", title: "BD personnalisée pour votre chat",
      headline: "Une BD pour celui qui règne déjà sur la maison",
      description: "Les photos de votre chat, ses cachettes et ses petites lubies deviennent les ingrédients d’une BD qui lui ressemble.",
      details: [{ title: "Un personnage reconnaissable au premier coup d’œil", body: "Une tache sous le menton, une queue en panache, une oreille légèrement pliée. Choisissez d’abord un portrait net. Une photo de profil peut compléter le portrait. Racontez aussi quelle boîte en carton votre chat a adoptée ou quelle place du canapé lui appartient." }, { title: "Que fait-il quand vous avez le dos tourné ?", body: "Dans La vie secrète de mon animal, la cuisine peut devenir le décor d’un casse de croquettes. Découvrez la couverture gratuitement, avec votre chat en vedette, avant de choisir la BD numérique complète." }],
      question: { title: "Deux chats peuvent-ils partager le premier rôle ?", body: "La formule Premium accueille jusqu’à deux animaux. Fournissez une photo bien distincte pour chacun afin de montrer les différences de pelage." },
    },
    dog: {
      slug: "bd-personnalisee-chien", title: "BD personnalisée pour votre chien",
      headline: "Votre chien mérite sa propre BD d’aventure",
      description: "Transformez les photos, la promenade préférée et la joie de vivre de votre chien en une histoire illustrée sur mesure.",
      details: [{ title: "Les petits détails qui le rendent unique", body: "L’oreille qui retombe, la tache blanche sur le museau, ou la balle qu’il rapporte fièrement à chaque promenade. Un portrait bien éclairé aide à guider le dessin. Ses manies et ses jeux favoris donnent des pistes pour l’histoire." }, { title: "Une mission à sa mesure", body: "Un chien curieux pourrait partir à la recherche d’une étoile de Noël. Un compagnon qui connaît tous les voisins ferait un super-héros très convaincant. Choisissez son univers, puis découvrez son visage sur la couverture avant l’achat." }],
      question: { title: "Une photo prise avec mon téléphone suffit-elle ?", body: "Oui, choisissez un JPG, PNG ou WebP clair, où ses yeux et son museau sont visibles. Un deuxième angle aide à montrer les marques sur le flanc." },
    },
    christmas: {
      slug: "cadeau-noel-animal", title: "Cadeau de Noël personnalisé pour un amoureux des animaux",
      headline: "Cette année, son compagnon est la vedette de Noël",
      description: "Offrez une BD de Noël avec son chat ou son chien en couverture. Découvrez l’illustration personnalisée gratuitement avant de commander.",
      details: [{ title: "Un conte de Noël avec un petit détail bien à lui", body: "Une étoile a disparu, les toits sont blancs, et quelqu’un doit mener l’enquête. Le chat qui adore sauter dans les rubans ou le chien qui guette les gourmands dans la cuisine a toutes les chances d’être le héros idéal." }, { title: "Gardez la surprise jusqu’au bon moment", body: "Indiquez votre adresse à la commande. Vous pourrez ensuite envoyer le fichier ou l’imprimer vous-même pour le glisser sous le sapin. Avec Premium, quelques mots personnels peuvent figurer dans la BD. Prévoyez du temps pour la création après le paiement." }],
      question: { title: "Puis-je partir d’une photo que l’on m’a envoyée ?", body: "Oui, si vous avez l’autorisation de l’utiliser. Privilégiez un portrait où le pelage et le regard sont bien visibles." },
    },
    memorial: {
      slug: "livre-souvenir-animal", title: "Livre souvenir illustré pour un animal",
      headline: "Une place pour les souvenirs que vous gardez de lui",
      description: "Un regard familier, sa place au soleil, une promenade qui revenait chaque dimanche. Un livre souvenir peut réunir les moments dont vous avez envie de vous rappeler.",
      details: [{ title: "Commencez par un souvenir très simple", body: "Choisissez une photo et notez où vous étiez, ce que faisait votre compagnon ou le détail qui vous fait sourire. Il n’est pas nécessaire de raconter toute une vie. Une scène précise peut en dire beaucoup." }, { title: "Un thème de souvenir est en préparation", body: "Pour toujours dans mon cœur sera consacré aux souvenirs de votre compagnon. Il n’est pas encore disponible à la commande. L’image montre notre style aquarelle. Vous pouvez aussi découvrir les thèmes déjà proposés si l’un d’eux vous semble adapté." }],
      question: { title: "Puis-je partir d’une vieille photo ?", body: "Oui, si l’animal y est reconnaissable. Choisissez surtout un cliché auquel vous associez un souvenir que vous souhaitez garder." },
    },
    superhero: {
      slug: "bd-animal-super-heros", title: "BD de super-héros avec votre animal",
      headline: "Le quartier a trouvé son héros à quatre pattes",
      description: "Votre chat ou votre chien mène une mission dans sa propre BD de super-héros, inspirée de ses photos et de ses talents bien à lui.",
      details: [{ title: "Quel talent pourrait sauver la journée ?", body: "Votre chien repère le moindre bruit de sachet ? Votre chat sait toujours quand quelqu’un a besoin de compagnie ? Dans la BD, ce petit talent devient un super-pouvoir qui aide un ami ou tire le quartier d’un mauvais pas." }, { title: "Essayez la cape avant de choisir la BD", body: "Prenez un style BD classique pour des contours dessinés à l’encre ou choisissez un rendu plus doux. La couverture gratuite vous donne un aperçu de votre véritable compagnon dans le rôle principal. Le PDF complet fait partie de la formule payante." }],
      question: { title: "Retrouve-t-on des héros de séries connues ?", body: "Votre compagnon joue dans une aventure originale. Son costume et ses pouvoirs s’inspirent de son caractère et du style choisi." },
    },
  },
  "pt-br": {
    cat: {
      slug: "presente-para-quem-ama-gatos", title: "Presente personalizado para quem ama gatos",
      headline: "Um presente com o verdadeiro dono da casa na capa",
      description: "Crie um gibi com o gato favorito de quem vai receber o presente. As fotos, os esconderijos e as manias dele entram na história.",
      details: [{ title: "Os detalhes que todo mundo reconhece", body: "A manchinha no focinho, a orelha dobrada e o amor inexplicável pela caixa de papelão podem aparecer no gibi. Escolha uma foto nítida e conte uma coisa engraçada que o gato faz. Se for um presente, confirme que você tem permissão para usar as imagens." }, { title: "Deixe o mistério por conta do gato", body: "Escolha A Vida Secreta do Meu Pet para descobrir o que acontece quando ninguém está olhando. A capa é grátis para conferir. Após a compra, você recebe o gibi digital, que dá para enviar ou imprimir por conta própria." }],
      question: { title: "Dá para colocar dois gatos na história?", body: "Sim, o Premium inclui até dois pets. Envie fotos separadas para mostrar bem as diferenças entre eles." },
    },
    dog: {
      slug: "quadrinhos-personalizados-pet", title: "Quadrinhos personalizados para pet",
      headline: "Seu melhor amigo merece um gibi só dele",
      description: "Crie quadrinhos personalizados com fotos do seu pet, o passeio favorito dele e a mania que faz todo mundo rir.",
      details: [{ title: "O focinho, o olhar e até aquela orelha torta", body: "Escolha uma foto nítida com luz boa. Se as manchas ou a orelha aparecem melhor de lado, inclua uma foto desse ângulo. As imagens ajudam a guiar o desenho. O brinquedo preferido ou a brincadeira de todo dia pode inspirar o rumo da história." }, { title: "Que aventura combina mais com ele?", body: "Um cachorro curioso pode investigar o sumiço da estrela de Natal. O valente da rua pode salvar os vizinhos. E um pet que adora saquear a cozinha tem tudo para estrelar uma missão secreta. Depois de escolher, veja a capa grátis." }],
      question: { title: "Também dá para fazer com gato?", body: "Sim. Os temas aceitam cães e gatos. Prepare pelo menos uma foto em que o rosto do seu companheiro esteja bem visível." },
    },
    christmas: {
      slug: "presente-de-natal-para-quem-ama-pets", title: "Presente de Natal personalizado para quem ama pets",
      headline: "Neste Natal, coloque o pet da família na capa",
      description: "Surpreenda quem trata o cachorro ou gato como parte da família. Monte uma aventura de Natal e confira a capa personalizada de graça.",
      details: [{ title: "A estrela sumiu. Quem vai investigar?", body: "Um pet que ama caixa de presente ou não larga os enfeites tem tudo para salvar o Natal. Conte o detalhe que só a família conhece e escolha fotos que você tenha permissão de usar. A história parte dessas informações para transformar o pet no protagonista." }, { title: "Entregue o presente do seu jeito", body: "Use seu próprio e-mail para receber a história sem estragar a surpresa. Quando o PDF estiver pronto, você pode enviar pelo celular ou imprimir para entregar junto com um cartão. O Premium inclui uma dedicatória. Reserve um tempo para a criação depois que pagar." }],
      question: { title: "O gibi chega impresso?", body: "Você recebe um arquivo digital por e-mail. Se quiser entregar em papel, pode imprimir o PDF por conta própria." },
    },
    memorial: {
      slug: "livro-de-memorias-do-pet", title: "Livro de memórias ilustrado para o pet",
      headline: "Um lugar para guardar o que você lembra dele",
      description: "O cantinho preferido, o barulho das patinhas e a brincadeira de todo dia podem ganhar um espaço num livro de memórias do seu companheiro.",
      details: [{ title: "Escolha uma lembrança que você quer conservar", body: "Separe uma foto e escreva como era aquele dia: onde vocês estavam, o que ele fez, qual detalhe sempre vem à cabeça. Uma cena simples já tem valor, mesmo que só você conheça a história completa." }, { title: "Um tema de homenagem está em preparação", body: "Para Sempre no Meu Coração vai celebrar as lembranças do seu pet com delicadeza. O tema ainda não está à venda. A imagem mostra nosso estilo em aquarela. Se quiser, você pode conhecer as aventuras que já estão disponíveis." }],
      question: { title: "Preciso de uma foto recente?", body: "Uma foto antiga serve se o pet estiver visível. Escolha a que ajuda a lembrar de um momento que você quer guardar." },
    },
    superhero: {
      slug: "quadrinho-pet-super-heroi", title: "Quadrinho personalizado de pet super-herói",
      headline: "A vizinhança acaba de ganhar um super-herói de quatro patas",
      description: "Seu gato ou cachorro ganha capa, missão e um gibi feito para ele, inspirado nas fotos e nas pequenas habilidades que você conhece bem.",
      details: [{ title: "Descubra o superpoder que ele já tem", body: "Seu pet ouve um pacote de petisco de outro cômodo? Sabe quando você precisa de companhia? Na aventura, aquele talento pode ser o que ajuda um amigo ou salva o dia. Conte como ele é e escolha a foto que mais mostra o jeitinho dele." }, { title: "Veja a capa antes da missão", body: "O estilo Quadrinho Clássico traz traço forte e cores vibrantes. A versão em aquarela tem outro clima. Qualquer que seja sua escolha, você vê a capa grátis antes de comprar a aventura completa para baixar em PDF." }],
      question: { title: "Meu pet aparece com personagens famosos?", body: "A história é original e seu pet é a estrela. A fantasia e as habilidades são inspiradas na personalidade do seu companheiro." },
    },
  },
  es: {
    cat: {
      slug: "comic-personalizado-mascota", title: "Cómic personalizado con tu mascota",
      headline: "Una aventura con el verdadero dueño del sillón",
      description: "Haz un cómic inspirado en las fotos, las travesuras y las costumbres de tu mascota. Mira su portada ilustrada gratis antes de comprar.",
      details: [{ title: "Los detalles que siempre te hacen pensar en él", body: "Tal vez es un gato que reclama la caja cada vez que llega un paquete, o un perro que busca la misma pelota desde hace años. Además de una foto clara, cuéntanos una de esas costumbres. Los pequeños detalles pueden convertirse en parte de la trama." }, { title: "Averigua qué hace cuando nadie lo ve", body: "En La Vida Secreta de Mi Mascota, un tazón vacío puede dar pie a una misión de alto secreto. Escoge el estilo que más le quede y revisa la portada ilustrada. La historia completa llega en formato digital si decides comprarla." }],
      question: { title: "¿Solo funciona con gatos?", body: "Puedes crear un cómic con un perro o un gato. Premium permite que dos mascotas compartan la aventura, aunque sean de especies diferentes." },
    },
    dog: {
      slug: "regalo-personalizado-perros", title: "Regalo personalizado para alguien que ama a los perros",
      headline: "El mejor amigo de alguien, ahora en su propio cómic",
      description: "Regala una aventura ilustrada con su perro en la portada, a partir de sus fotos y esa anécdota que todo el mundo conoce.",
      details: [{ title: "Que se reconozca desde la portada", body: "Usa un retrato claro del perro para mostrar sus manchas, su hocico y sus orejas. Una foto de lado puede ayudar si tiene un patrón de pelo especial. Cuéntanos también cómo pide salir o qué hace con su juguete favorito. Esos detalles hacen que la historia se sienta cercana." }, { title: "Entrega una historia que solo podría ser suya", body: "Pide el cómic con tu propio correo para conservar la sorpresa. Después puedes compartir el PDF o imprimirlo por tu cuenta. Con Premium, agrega unas palabras para la persona que recibirá el regalo." }],
      question: { title: "¿Puedo usar una foto del perro de otra persona?", body: "Sí, si tienes permiso para utilizarla. Elige un retrato bien iluminado y evita las fotos borrosas o donde salga muy lejos." },
    },
    christmas: {
      slug: "regalo-navideno-amantes-mascotas", title: "Regalo de Navidad personalizado para amantes de las mascotas",
      headline: "La aventura de Navidad que su mascota protagoniza",
      description: "Sorprende a alguien que adora a su perro o gato con un cómic navideño hecho a su medida. La portada se puede ver gratis.",
      details: [{ title: "El misterio navideño necesita un detective peludo", body: "Se perdió la estrella y hay pistas entre los regalos. El gato que se esconde en las cajas y el perro que cuida el arbolito podrían ser los detectives perfectos. Comparte una manía del animal para que la aventura tenga un detalle de casa." }, { title: "Tú decides cuándo dar la sorpresa", body: "Compra con tu correo y espera el enlace seguro. Cuando el cómic esté listo, manda el PDF o imprímelo para acompañar otro regalo. El paquete Premium incluye una dedicatoria. Reserva tiempo para que se ilustren las páginas después de pagar." }],
      question: { title: "¿Van a enviar un libro físico?", body: "El regalo se entrega por correo como cómic digital con PDF. Si lo quieres en papel, puedes imprimir el archivo por tu cuenta." },
    },
    memorial: {
      slug: "libro-recuerdos-mascota", title: "Libro ilustrado de recuerdos de tu mascota",
      headline: "Un lugar para lo que recuerdas con cariño",
      description: "Su lugar favorito al sol, la bienvenida al llegar a casa o ese paseo de siempre. Un libro de recuerdos puede reunir los momentos que quieres conservar.",
      details: [{ title: "Una foto y un recuerdo son suficiente", body: "Empieza con una escena que recuerdes bien. Escribe dónde estaban y qué hacía tu mascota. Puedes guardar la nota contigo o compartirla con las personas que la conocieron. Lo que importa es el detalle que te lleva de vuelta a ese momento." }, { title: "Estamos preparando un tema conmemorativo", body: "Por Siempre en Mi Corazón será un espacio para celebrar la vida de tu mascota. Por ahora no está a la venta. La imagen de ejemplo muestra el estilo acuarela. Si alguna de las aventuras disponibles te parece adecuada, puedes conocerla antes de decidir." }],
      question: { title: "¿Puedo usar una foto de hace muchos años?", body: "Sí, si se distingue bien a tu mascota. Una imagen de un día común puede ser la que más recuerdos te traiga." },
    },
    superhero: {
      slug: "comic-superheroe-mascota", title: "Cómic personalizado de tu mascota superhéroe",
      headline: "La colonia tiene un nuevo héroe de cuatro patas",
      description: "Tu perro o gato se pone la capa para protagonizar un cómic original inspirado en las fotos y las habilidades que lo hacen único.",
      details: [{ title: "Su talento de todos los días se vuelve un superpoder", body: "Quizá oye que abres las croquetas desde el patio, o se acomoda junto a ti cuando más lo necesitas. Usa ese talento como punto de partida para la misión. En la aventura puede servirle para encontrar una pista o ayudar a un amigo." }, { title: "Primero, conócelo en la portada", body: "El Cómic Clásico da fuerza a la acción con líneas marcadas y colores vivos. También puedes darle un toque de cuento con la acuarela. Revisa la portada gratis y elige si quieres comprar la aventura completa en PDF." }],
      question: { title: "¿Aparecen superhéroes de películas o series?", body: "La aventura es original y tu mascota es la protagonista. Su traje y sus talentos toman como punto de partida lo que nos cuentas de ella." },
    },
  },
};

export function landingPath(locale: Locale, intent: LandingIntent) {
  return `/${locale}/${landingCopy[locale][intent].slug}`;
}

export function findIntent(locale: Locale, slug: string) {
  return landingIntents.find((intent) => landingCopy[locale][intent].slug === slug);
}

export function landingParams(locale?: Locale) {
  const variants = locale ? [locale] : locales;
  return variants.flatMap((variant) => landingIntents.map((intent) => ({ locale: variant, slug: landingCopy[variant][intent].slug })));
}
