import { locales, type Locale } from "../core";

const labels = {
  add: ["Choose photos", "Fotos auswählen", "Choisir des photos", "Escolher fotos", "Elegir fotos"],
  count: ["1–6 photos", "1–6 Fotos", "1 à 6 photos", "1 a 6 fotos", "1 a 6 fotos"],
  demo: ["Try Milo’s photos", "Milos Fotos testen", "Essayer avec Milo", "Usar as fotos do Milo", "Probar con Milo"],
  name: ["Pet’s name", "Name deines Tiers", "Nom de l’animal", "Nome do pet", "Nombre de tu mascota"],
  caption: ["Closing message (optional)", "Schlusszeile (optional)", "Mot de fin (facultatif)", "Mensagem final (opcional)", "Mensaje final (opcional)"],
  hint: ["Every day is better with you", "Mit dir ist jeder Tag schöner", "Avec toi, chaque jour est plus beau", "Com você, todo dia é melhor", "Contigo cada día es mejor"],
  style: ["Video style", "Videostil", "Style de la vidéo", "Estilo do vídeo", "Estilo de video"],
  album: ["Album", "Album", "Album", "Álbum", "Álbum"],
  party: ["Confetti", "Konfetti", "Confettis", "Confete", "Confeti"],
  night: ["Starlight", "Sternenlicht", "Ciel étoilé", "Céu estrelado", "Noche estrellada"],
  format: ["Format", "Format", "Format", "Formato", "Formato"],
  portrait: ["Portrait", "Hochformat", "Portrait", "Vertical", "Vertical"],
  square: ["Square", "Quadrat", "Carré", "Quadrado", "Cuadrado"],
  music: ["Music", "Musik", "Musique", "Música", "Música"],
  playful: ["Playful", "Fröhlich", "Enjouée", "Divertida", "Alegre"],
  gentle: ["Gentle", "Sanft", "Douce", "Suave", "Suave"],
  silent: ["No music", "Ohne Musik", "Sans musique", "Sem música", "Sin música"],
  preview: ["Preview", "Vorschau", "Aperçu", "Prévia", "Vista previa"],
  yourMovie: ["Your video", "Dein Video", "Votre vidéo", "Seu vídeo", "Tu video"],
  back: ["Move earlier", "Nach vorn", "Avancer", "Mover para antes", "Mover antes"],
  next: ["Move later", "Nach hinten", "Reculer", "Mover para depois", "Mover después"],
  remove: ["Remove photo", "Foto entfernen", "Retirer la photo", "Remover foto", "Quitar foto"],
  create: ["Create my video", "Video erstellen", "Créer ma vidéo", "Criar meu vídeo", "Crear mi video"],
  preparing: ["Preparing photos…", "Fotos werden vorbereitet…", "Préparation des photos…", "Preparando fotos…", "Preparando fotos…"],
  exporting: ["Creating your video", "Dein Video entsteht", "Création de la vidéo", "Criando seu vídeo", "Creando tu video"],
  download: ["Download video", "Video herunterladen", "Télécharger la vidéo", "Baixar vídeo", "Descargar video"],
  reset: ["Start over", "Neu beginnen", "Recommencer", "Recomeçar", "Empezar de nuevo"],
  cancel: ["Cancel", "Abbrechen", "Annuler", "Cancelar", "Cancelar"],
  privacy: ["Free. Your photos stay on this device.", "Kostenlos. Deine Fotos bleiben auf diesem Gerät.", "Gratuit. Vos photos restent sur cet appareil.", "Grátis. Suas fotos ficam neste aparelho.", "Gratis. Tus fotos se quedan en este dispositivo."],
  limit: ["Choose up to six photos.", "Wähle bis zu sechs Fotos.", "Choisissez six photos au maximum.", "Escolha até seis fotos.", "Elige hasta seis fotos."],
  badPhoto: ["Use a clear JPG, PNG or WebP up to 25 MB.", "Wähle ein scharfes JPG, PNG oder WebP bis 25 MB.", "Choisissez une image JPG, PNG ou WebP nette de 25 Mo maximum.", "Use uma foto nítida em JPG, PNG ou WebP de até 25 MB.", "Usa una foto clara en JPG, PNG o WebP de hasta 25 MB."],
  failed: ["Couldn’t save the video. Try fewer photos or turn off music.", "Speichern fehlgeschlagen. Versuche es mit weniger Fotos oder ohne Musik.", "Échec de la création. Essayez avec moins de photos ou sans musique.", "Falha ao criar. Tente menos fotos ou desligue a música.", "No se pudo crear. Prueba con menos fotos o sin música."],
  unsupported: ["This browser can’t export this format. Try without music or use an updated browser.", "Der Browser kann dieses Format nicht speichern. Versuche es ohne Musik oder mit einem aktuellen Browser.", "Ce navigateur ne peut pas exporter ce format. Essayez sans musique ou avec un navigateur récent.", "O navegador não exporta esse formato. Tente sem música ou use um navegador atualizado.", "Este navegador no exporta este formato. Prueba sin música o usa un navegador actualizado."],
} satisfies Record<string, [string, string, string, string, string]>;

export type EditorText = Record<keyof typeof labels, string>;

export function editorText(locale: Locale) {
  return Object.fromEntries(Object.entries(labels).map(([key, values]) => [key, values[locales.indexOf(locale)]])) as EditorText;
}
