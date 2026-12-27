import "server-only";
import { publicUrl } from "../brand";
import { translated, type Translations } from "../core";
import { premieres, filmTitle, type Premiere } from "../occasion-films";
import { storyCaptions } from "../story-captions";
import type { MovieProfile } from "../movie";
import { appearanceDirection } from "../pet-look";
import { blocking } from "./blocking";
import { submitFal } from "./fal";

export type MotionId = Premiere["id"];

export function motionFilm(profile: MovieProfile | undefined, duration: string) {
  if (!profile || duration !== "30" || profile.companions?.length) return;
  return premieres.find(f => f.id === profile.concept && f.species === profile.species && f.adventure === profile.adventure);
}

// The two pilots use the original actor's name and pronouns. Keep the same
// story with neutral phrasing and the customer's name in the opening line.
const pilotLines: Record<"catch-sun" | "room-for-two", readonly [Translations, Translations, Translations]> = {
  "catch-sun": [
    ["I bet {pet} the sun was too high to catch. I lost.", "Die Sonne ist zu hoch, hab ich zu {pet} gesagt. Wette verloren!",
      "J’ai parié que {pet} ne pourrait pas attraper le soleil. J’ai perdu.", "Apostei que {pet} não pegava o sol. Perdi.",
      "Aposté a que {pet} no atraparía el sol. Perdí.", "Aposté a que {pet} no podía atrapar el sol. Perdí."],
    ["A little yellow sun, caught between those teeth. It could have stayed there.", "Eine kleine gelbe Sonne zwischen den Zähnen. Ein Schatz zum Behalten.",
      "Un petit soleil jaune entre les dents. Un trésor à garder pour soi.", "Um solzinho amarelo entre os dentes. Dava até pra guardar.",
      "Un solecito amarillo entre los dientes. Era un tesoro para guardar.", "Un pequeño sol amarillo entre los dientes. Podría habérselo quedado."],
    ["But the sun came right back to me. One more throw?", "Doch die Sonne kam zu mir zurück. Noch ein Wurf?",
      "Mais le soleil est revenu vers moi. On recommence ?", "Mas o sol voltou direto pra mim. Mais uma vez?",
      "Pero el sol regresó a mí. ¿Lo lanzo otra vez?", "Pero el sol volvió a mí. ¿Lo lanzo otra vez?"],
  ],
  "room-for-two": [
    ["{pet} shares a bed with Mister Pickle. Today, he learned to fly.", "{pet} teilt das Bett mit Herrn Gurke. Heute hat er fliegen gelernt.",
      "{pet} partage son lit avec Monsieur Cornichon. Aujourd’hui, il sait voler !", "{pet} divide a cama com o senhor Pepino. Hoje ele aprendeu a voar.",
      "{pet} duerme con el señor Pepino. Hoy aprendió a volar.", "{pet} duerme con el señor Pepinillo. Hoy ha aprendido a volar."],
    ["One paw. Two paws. Maybe the trick is to keep perfectly still.", "Eine Pfote. Zwei Pfoten. Vielleicht hilft es, ganz still zu liegen.",
      "Une patte. Deux pattes. Et si le secret, c’était de rester immobile ?", "Uma patinha. Duas patinhas. E se o segredo for ficar sem se mexer?",
      "Una patita. Dos patitas. ¿Y si el truco es no moverse?"],
    ["Got him! Sweet dreams, Mister Pickle.", "Erwischt! Schlaf gut, Herr Gurke.", "Attrapé ! Fais de beaux rêves, Monsieur Cornichon.",
      "Peguei! Bons sonhos, senhor Pepino.", "¡Lo atrapé! Dulces sueños, señor Pepino.", "¡Lo pillé! Dulces sueños, señor Pepinillo."],
  ],
};

export function lockedScript(film: Premiere, profile: MovieProfile) {
  const { locale, name } = profile;
  const cues = storyCaptions(locale, film.id);
  const [lead, ...actions] = blocking[film.id];
  const pilot = film.id === "catch-sun" || film.id === "room-for-two" ? pilotLines[film.id] : undefined;
  return {
    title: filmTitle(locale, film), locale, continuity: lead,
    shots: actions.map((action, i) => ({
      action, scene: lead,
      line: pilot ? translated(locale, pilot[i]).replace("{pet}", () => name)
        : cues.filter(cue => Math.floor(cue.start / 10) === i).map(cue => cue.text).join(" "),
    })),
  };
}

export const corrections = {
  identity: "Replace only the designated lead in every frame, matching the reference face, ears, coat and markings. Remove all traces of the lead's original markings.",
  action: "Follow the contact points, prop movement and ending exactly. Do not omit, repeat or invent any movement.",
  visibility: "Restore the lead's position and visibility throughout. No disappearing, duplication or unexplained occlusion.",
  continuity: "Match the source framing and exposure through both boundaries. Keep the same fur, props and camera trajectory throughout.",
  realism: "Restore lifelike anatomy, consistent fur, shadows and weight. Avoid flicker, distortions, graphics or a frozen picture.",
};
export type Correction = keyof typeof corrections;

type Look = MovieProfile["look"];
export function editRequest(id: MotionId, index: number, photo: Buffer, fix?: Correction, look?: Look) {
  if (!Object.hasOwn(blocking, id) || !Number.isInteger(index) || index < 0 || index >= 3) throw new Error("Invalid motion reference");
  const [lead, ...actions] = blocking[id];
  const species = premieres.find(f => f.id === id)!.species;
  return {
    video_url: publicUrl("/motion/v1/" + id + "-" + (index + 1) + ".mp4"),
    image_urls: ["data:image/jpeg;base64," + photo.toString("base64")],
    keep_audio: false, enable_safety_checker: true,
    prompt: [
      "Edit @Video1. Replace only " + lead + " with the real pet shown in @Image1 from the very first frame to the last.",
      "Use @Image1 solely for the pet's identity. Preserve its exact facial features, eye color, coat, markings, proportions, paws and tail at all angles. Exclude its background, people and text.",
      appearanceDirection(species, look),
      "Match the source shot's motion, pace, framing, lens, lighting, physical contact and prop positions frame by frame. Preserve all other animals and surroundings. No new actors.",
      "One photoreal live action take. No cuts, resets, zooms, stylization, text, flicker or morphs. Match the first and last source poses for seamless continuation.",
      "This segment only: " + actions[index],
      fix && corrections[fix],
    ].filter(Boolean).join(" "),
  };
}

export function submitEdit(id: MotionId, index: number, photo: Buffer, fix?: Correction, look?: Look) {
  return submitFal("fal-ai/kling-video/o3/pro/video-to-video/edit", editRequest(id,index,photo,fix,look), true, true);
}
