import { translated, type Locale, type Translations } from "./core";

const labels = {
  create: ["Create","Erstellen","Créer","Criar","Crear"],
  play: ["Play preview","Vorschau abspielen","Lire l’extrait","Ver prévia","Ver avance"],
  pause: ["Pause","Pause","Pause","Pausar","Pausar"],
  watch: ["Watch a short illustration of each idea. Your movie will use your pet’s photo.","Schau dir jede Idee als kleine Animation an. Dein Film entsteht aus dem Foto deines Tiers.","Découvrez chaque idée en animation. Votre film sera créé à partir de la photo de votre animal.","Veja cada ideia em uma animação. Seu filme será criado com a foto do seu pet.","Explora las ideas animadas. Crearemos la película con la foto de tu mascota."],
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
  preview: ["Preview photo","Vorschaufoto","Photo d’aperçu","Foto de prévia","Foto de vista previa"],
  change: ["Change photo","Foto ändern","Changer de photo","Trocar foto","Cambiar foto"],
  starring: ["A personalized movie starring {pet}","Ein persönlicher Film mit {pet} in der Hauptrolle","Un film personnalisé avec {pet} en vedette","Um filme personalizado estrelado por {pet}","Una película personalizada protagonizada por {pet}"],
  gift: ["Private gift page and personal message","Private Geschenkseite mit persönlicher Nachricht","Page cadeau privée avec message personnel","Página de presente privada com mensagem pessoal","Página privada de regalo con mensaje personal"],
  extras: ["More moments with {pet}","Mehr Momente mit {pet}","Encore plus de moments avec {pet}","Mais momentos com {pet}","Más momentos con {pet}"],
  pack: ["Behind-the-scenes photos","Fotos vom Filmset","Photos des coulisses","Fotos dos bastidores","Fotos entre bastidores"],
  packInfo: ["Six AI photos of {pet} on the film set, from the director’s chair to the final take.","Sechs KI-Fotos von {pet} am Filmset, vom Regiestuhl bis zur letzten Aufnahme.","Six photos IA de {pet} en coulisses, du fauteuil de réalisateur à la dernière prise.","Seis fotos com IA de {pet} no set, da cadeira de direção à última cena.","Seis fotos de {pet} creadas con IA en el rodaje, desde la silla de dirección hasta la última toma."],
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
