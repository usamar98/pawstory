import { translated, type Locale, type Translations } from "./core";

export const qualityHold = [
  "We couldn’t verify your film’s quality. Delivery is on hold. Please contact support with your order number.",
  "Wir konnten die Qualität deines Films nicht bestätigen. Die Lieferung ist pausiert. Bitte kontaktiere den Support mit deiner Bestellnummer.",
  "Nous n’avons pas pu valider la qualité du film. La livraison est suspendue. Contactez-nous avec votre numéro de commande.",
  "Não conseguimos confirmar a qualidade do filme. A entrega está pausada. Fale com o suporte e informe o número do pedido.",
  "No pudimos verificar la calidad de tu película. Pausamos la entrega. Contacta a soporte con tu número de pedido.",
  "No hemos podido verificar la calidad de tu película. Hemos pausado la entrega. Contacta con nosotros con tu número de pedido.",
] as const satisfies Translations;

const labels = {
  qualityHold,
  create: ["Create","Erstellen","Créer","Criar","Crear"],
  play: ["Play preview","Vorschau abspielen","Lire l’extrait","Ver prévia","Ver avance"],
  pause: ["Pause","Pause","Pause","Pausar","Pausar"],
  watch: ["Choose a scene or write your own. Your pet is the star.", "Wähle eine Szene oder schreibe deine eigene. Dein Tier spielt die Hauptrolle.", "Choisissez une scène ou imaginez la vôtre. Votre animal tient le premier rôle.", "Escolha uma cena ou escreva a sua. Seu pet é a estrela.", "Elige una escena o escribe la tuya. Tu mascota es la protagonista."],
  own: ["Write my own scene", "Eigene Szene schreiben", "Écrire ma scène", "Escrever minha cena", "Escribir mi propia escena"],
  action: ["What should your pet do?", "Was soll dein Tier tun?", "Que fera votre animal ?", "O que seu pet vai fazer?", "¿Qué hará tu mascota?"],
  tip: ["Give your pet a goal, a place and an ending. We’ll plan the action in one continuous scene.",
    "Beschreibe Ziel, Ort und Ende. Wir planen die Handlung als eine durchgehende Szene.",
    "Donnez un but, un lieu et une fin. Nous préparerons l’action en une scène continue.",
    "Diga qual é o objetivo, o lugar e o final. Vamos planejar a ação em uma cena contínua.",
    "Describe un objetivo, un lugar y un final. Planearemos la acción en una sola escena.",
    "Describe un objetivo, un lugar y un final. Planificaremos la acción en una sola escena."],
  previewInfo: [
    "We use the action from this footage and your pet’s photo, then check the AI film before delivery. Appearance and movement can vary.",
    "Wir nutzen die Bewegungen aus diesen Aufnahmen und das Foto deines Tiers. Wir prüfen den KI-Film vor der Lieferung. Aussehen und Bewegungen können abweichen.",
    "Nous utilisons l’action de ces images et la photo de votre animal, puis vérifions le film IA avant livraison. L’apparence et les mouvements peuvent varier.",
    "Usamos a ação destas cenas e a foto do seu pet e verificamos o filme de IA antes da entrega. A aparência e os movimentos podem variar.",
    "Usamos las acciones de estas escenas y la foto de tu mascota. Revisamos la película con IA antes de entregarla. La apariencia y los movimientos pueden variar.",
    "Usamos la acción de estas escenas y la foto de tu mascota. Revisamos la película de IA antes de entregártela. El aspecto y los movimientos pueden variar."
  ],
  closePreview: ["Close preview", "Vorschau schließen", "Fermer l’aperçu", "Fechar prévia", "Cerrar vista previa"],
  mute: ["Mute", "Ton aus", "Couper le son", "Silenciar", "Silenciar"],
  unmute: ["Turn sound on", "Ton an", "Activer le son", "Ativar som", "Activar sonido"],
  seek: ["Playback position", "Wiedergabeposition", "Position de lecture", "Posição no vídeo", "Posición de reproducción"],
  replay: ["Replay story", "Erneut abspielen", "Revoir l’histoire", "Assistir de novo", "Volver a ver"],
  step: ["Step","Schritt","Étape","Etapa","Paso"],
  savedHere: [
    "Saved in this browser for 7 days", "7 Tage in diesem Browser gespeichert",
    "Enregistré 7 jours dans ce navigateur", "Salvo neste navegador por 7 dias",
    "Guardado en este navegador por 7 días", "Se guarda en este navegador durante 7 días"
  ],
  saving: ["Saving…","Wird gespeichert…","Enregistrement…","Salvando…","Guardando…"],
  saveFailed: [
    "Couldn’t save changes. Keep this tab open.", "Speichern fehlgeschlagen. Lass diesen Tab geöffnet.",
    "Échec de l’enregistrement. Gardez cet onglet ouvert.", "Não foi possível salvar. Mantenha esta aba aberta.",
    "No se pudieron guardar los cambios. Deja esta pestaña abierta."
  ],
  startOver: ["Start over","Neu starten","Recommencer","Recomeçar","Empezar de nuevo"],
  confirmReset: [
    "Start over? This removes the draft, including its photos and answers, from this browser.",
    "Neu starten? Der Entwurf mit allen Fotos und Antworten wird aus diesem Browser gelöscht.",
    "Recommencer ? Le brouillon, ses photos et vos réponses seront supprimés de ce navigateur.",
    "Recomeçar? O rascunho, as fotos e as respostas serão excluídos deste navegador.",
    "¿Empezar de nuevo? Se borrarán de este navegador el borrador, las fotos y las respuestas."
  ],
  stepError: [
    "This step couldn’t load. Your answers are still here.",
    "Dieser Schritt konnte nicht geladen werden. Deine Antworten sind noch da.",
    "Cette étape n’a pas pu s’afficher. Vos réponses sont toujours là.",
    "Não foi possível carregar esta etapa. Suas respostas continuam aqui.",
    "No se pudo cargar este paso. Tus respuestas siguen aquí."
  ],
  retryStep: ["Try again","Erneut versuchen","Réessayer","Tentar novamente","Volver a intentar","Inténtalo de nuevo"],
  dogAbout: ["Tell us about your dog","Erzähl uns von deinem Hund","Parlez-nous de votre chien","Fale sobre seu cachorro","Cuéntanos sobre tu perro","Háblanos de tu perro"],
  catAbout: ["Tell us about your cat","Erzähl uns von deiner Katze","Parlez-nous de votre chat","Fale sobre seu gato","Cuéntanos sobre tu gato","Háblanos de tu gato"],
  dogSearch: ["Find a dog breed","Hunderasse suchen","Rechercher une race de chien","Buscar raça de cachorro","Buscar raza de perro"],
  catSearch: ["Find a cat breed","Katzenrasse suchen","Rechercher une race de chat","Buscar raça de gato","Buscar raza de gato"],
  customBreed: ["You can use the breed you typed.","Du kannst die eingegebene Rasse verwenden.","Vous pouvez conserver la race saisie.","Você pode usar a raça digitada.","Puedes usar la raza que has escrito."],
  look: ["Help us get {pet} just right","So sieht {pet} aus","Aidez-nous à bien représenter {pet}","Como é {pet}?","Ayúdanos a retratar a {pet}"],
  lookHint: ["Choose the closest match. You can leave any detail blank.", "Wähle, was am besten passt. Du kannst Angaben auslassen.", "Choisissez ce qui ressemble le plus à votre animal. Vous pouvez laisser des réponses vides.", "Escolha o que mais se parece com seu pet. Pode deixar respostas em branco.", "Elige la opción más parecida. Puedes dejar en blanco lo que no sepas."],
  petSize: ["How big is {pet}?","Wie groß ist {pet}?","Quelle taille fait {pet} ?","Qual é o porte de {pet}?","¿De qué tamaño es {pet}?"],
  tiny: ["Toy","Sehr klein","Très petit","Mini","Mini"],
  petite: ["Petite","Sehr klein","Très petit","Bem pequeno","Muy pequeño"],
  small: ["Small","Klein","Petit","Pequeno","Pequeño"],
  medium: ["Medium","Mittel","Moyen","Médio","Mediano"],
  large: ["Large","Groß","Grand","Grande","Grande"],
  petBuild: ["What’s {pet}’s build?","Wie ist {pet} gebaut?","Quelle est la silhouette de {pet} ?","Como é o corpo de {pet}?","¿Cómo es la complexión de {pet}?"],
  slim: ["Slim","Schlank","Fine","Esguio","Delgada"],
  average: ["Average","Normal","Moyenne","Médio","Media"],
  stocky: ["Stocky","Kräftig","Robuste","Robusto","Robusta"],
  petTail: ["What’s {pet}’s tail like?","Wie sieht der Schwanz von {pet} aus?","Comment est la queue de {pet} ?","Como é a cauda de {pet}?","¿Cómo es la cola de {pet}?"],
  long: ["Long","Lang","Longue","Longa","Larga"],
  short: ["Short","Kurz","Courte","Curta","Corta"],
  curled: ["Curled","Geringelt","Enroulée","Enrolada","Rizada"],
  fluffy: ["Fluffy","Buschig","Touffue","Peluda","Peluda"],
  noTail: ["No tail","Keiner","Sans queue","Sem cauda","Sin cola"],
  curl: ["How tight is the curl?","Wie stark geringelt?","Comment s’enroule-t-elle ?","Como é a curva?","¿Cómo se curva?"],
  tight: ["Tight ring","Enger Ring","Serrée","Bem fechada","Muy cerrada"],
  loose: ["Loose curl","Lockerer Bogen","Souple","Mais aberta","Suave"],
  pick: ["Choose one or two photos of the same pet.","Wähle ein oder zwei Fotos von demselben Tier.","Choisissez une ou deux photos du même animal.","Selecione uma ou duas fotos do mesmo pet.","Elige una o dos fotos de la misma mascota."],
  about: ["Tell us about {pet}","Erzähl uns von {pet}","Parlez-nous de {pet}","Conte sobre {pet}","Cuéntanos sobre {pet}"],
  boy: ["Boy","Männlich","Mâle","Macho","Macho"],
  girl: ["Girl","Weiblich","Femelle","Fêmea","Hembra"],
  born: ["Date of birth","Geburtsdatum","Date de naissance","Data de nascimento","Fecha de nacimiento"],
  breed: ["What breed is {pet}?","Welche Rasse ist {pet}?","De quelle race est {pet} ?","Qual é a raça de {pet}?","¿De qué raza es {pet}?"],
  search: ["Search or type a breed","Rasse suchen oder eingeben","Recherchez ou saisissez une race","Busque ou digite uma raça","Busca o escribe una raza"],
  mixed: ["Mixed","Mischling","Croisé","Mestiço","Mestizo"],
  none: ["None","Keine","Aucune","Sem raça definida","Ninguna"],
  onSet: ["{pet} is already on set!","{pet} ist schon am Set!","{pet} est déjà sur le plateau !","{pet} já está no set!","¡{pet} ya está en el set!","¡{pet} ya está en el rodaje!"],
  adminPreview: ["Admin preview","Admin-Vorschau","Aperçu admin","Prévia do administrador","Vista previa de administrador"],
  adminPriceNote: [
    "This is the customer price. Admin tests skip checkout and use your AI budget.",
    "Das ist der Kundenpreis. Als Admin testest du ohne Zahlung und nutzt dafür dein KI-Budget.",
    "Ce tarif s’applique aux clients. Les tests admin utilisent votre budget IA sans passer par le paiement.",
    "Este é o preço para clientes. Os testes de administrador usam seu orçamento de IA sem passar pelo pagamento.",
    "Este es el precio para clientes. Las pruebas de administrador usan tu presupuesto de IA sin pasar por caja."
  ],
  downloadFormat: ["Downloadable 1080p MP4","MP4 in 1080p zum Herunterladen","Vidéo MP4 en 1080p à télécharger","Vídeo em MP4 para baixar em 1080p","Descarga en MP4 a 1080p"],
  preview: ["Preview photo","Vorschaufoto","Photo d’aperçu","Foto de prévia","Foto de vista previa"],
  change: ["Change photo","Foto ändern","Changer de photo","Trocar foto","Cambiar foto"],
  starring: ["A personalized movie starring {pet}","Ein persönlicher Film mit {pet} in der Hauptrolle","Un film personnalisé avec {pet} en vedette","Um filme personalizado estrelado por {pet}","Una película personalizada protagonizada por {pet}"],
  gift: ["Private gift page and personal message","Private Geschenkseite mit persönlicher Nachricht","Page cadeau privée avec message personnel","Página de presente privada com mensagem pessoal","Página privada de regalo con mensaje personal"],
  extras: ["More moments with {pet}","Mehr Momente mit {pet}","Encore plus de moments avec {pet}","Mais momentos com {pet}","Más momentos con {pet}"],
  pack: ["Behind-the-scenes photos","Fotos vom Filmset","Photos des coulisses","Fotos dos bastidores","Fotos entre bastidores"],
  packInfo: ["Six AI photos of {pet} on the film set, from the director’s chair to the final take.","Sechs KI-Fotos von {pet} am Filmset, vom Regiestuhl bis zur letzten Aufnahme.","Six photos IA de {pet} en coulisses, du fauteuil de réalisateur à la dernière prise.","Seis fotos com IA de {pet} no set, da cadeira de direção à última cena.","Seis fotos de {pet} creadas con IA en el rodaje, desde la silla de dirección hasta la última toma."],
  comicBook: [
    "18-page comic book", "Comic mit 18 Seiten", "BD de 18 pages", "Quadrinho de 18 páginas", "Cómic de 18 páginas"
  ],
  comicInfo: [
    "Turn {pet}’s main movie into an illustrated adventure. Read it online or download the digital book as a PDF or EPUB.",
    "Erlebe den Hauptfilm mit {pet} als illustriertes Abenteuer. Online lesen oder als PDF oder EPUB herunterladen.",
    "Retrouvez {pet} dans une BD inspirée du film principal. Lisez-la en ligne ou téléchargez-la en PDF ou EPUB.",
    "Transforme o filme principal de {pet} em uma aventura ilustrada. Leia online ou baixe o livro digital em PDF ou EPUB.",
    "Convierte la película principal de {pet} en una aventura ilustrada. Lee el cómic en línea o descárgalo en PDF o EPUB."
  ],
  moreFilms: ["Additional films","Weitere Filme","Films supplémentaires","Filmes adicionais","Películas adicionales"],
  chooseExtra: ["Choose up to three more stories for {pet}.","Wähle bis zu drei weitere Geschichten für {pet}.","Choisissez jusqu’à trois autres histoires pour {pet}.","Escolha até mais três histórias para {pet}.","Elige hasta tres historias más para {pet}."],
  each: ["each","pro Film","par film","por filme","por película"],
  summary: ["Order summary","Bestellübersicht","Récapitulatif de commande","Resumo do pedido","Resumen del pedido"],
  included: ["Included","Inklusive","Inclus","Incluso","Incluido"],
  total: ["Subtotal","Zwischensumme","Sous-total","Subtotal","Subtotal"],
  photo: ["Photo","Foto","Photo","Foto","Foto"],
  cta: ["Create my movie","Meinen Film erstellen","Créer mon film","Criar meu filme","Crear mi película"],
  private: ["Private order link by email","Privater Bestelllink per E-Mail","Lien de commande privé par e-mail","Link privado do pedido por e-mail","Enlace privado del pedido por correo electrónico"],
} as const satisfies Record<string, Translations>;

export type CinemaLabel = keyof typeof labels;
export function cinema(locale: Locale, key: CinemaLabel, pet = "") {
  return translated(locale, labels[key]).replace("{pet}", () => pet);
}
