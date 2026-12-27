import "server-only";
import { z } from "zod";
import { liveMotion } from "./cinematic";
import { filmSpec, motionText, needsAnchor, type VideoMotion, type VideoPlan } from "@/lib/video";
import { openFalMedia, privateFalAsset, readFalResult, submitFal } from "./fal";

const model = "fal-ai/wan/v2.2-a14b/image-to-video/turbo";
const output = z.object({ video: z.object({ url: z.url() }) });
const actions: Record<Exclude<VideoMotion, "custom">, string> = {
  dance: "The pet does a joyful dance on all fours, bouncing gently to a rhythm, alternating tiny side steps and bobbing its head. Keep the entire body in view.",
  wave: "The seated pet lifts one front paw, gives a friendly little wave with that paw and gently sets it back down, maintaining its balance.",
  spin: "The pet makes one happy turn in place, stepping in a tight circle on all four paws, then faces the camera again. Keep the camera still.",
  jump: "The pet bends its hind legs, springs into a small playful hop, lands softly with bent legs and steadies itself. Frame all four paws and the ground.",
  boop: "The pet notices the lens, pads closer, sniffs inquisitively and gently taps the camera with its nose before pulling back. Keep the nose in focus.",
  wag: "The pet looks eagerly toward the camera and wags its tail in a loose happy arc, hips swaying gently. Keep the natural tail length and full body visible.",
  stretch: "The pet reaches both front paws forward into a big slow stretch, chest low and haunches high, then stands up comfortably.",
  zoomies: "The pet darts joyfully along a wide curving path with a fast natural gallop, banks into a playful turn and slows to a trot. Track smoothly in a wide view.",
  tilt: "The pet perks up, blinks naturally and tips its head curiously to one side as it hears a familiar sound. It looks straight toward the camera, ears twitching, then straightens its head.",
  run: "The pet runs playfully straight toward the camera with a smooth, rhythmic four-legged gait. Its paws push off and land on the ground, its ears bounce and fur ripples. The camera tracks backward at the pet’s eye level to keep the whole animal in frame as the scenery passes by.",
  relax: "The pet breathes gently, gives a long slow blink, then lowers its head a little and settles into a comfortable pose. A faint breeze ruffles its fur. The camera stays still.",
};

// A new beat for every shot. End intermediate chapters near the opening frame
// to bring the original markings back into focus before the next sequence.
const beats: Record<VideoMotion, [string, string, string, string, string, string]> = {
  dance: [
    "The pet starts a happy dance, bobbing its head on the beat and tapping its front paws.",
    "It takes two bouncy side steps to the left on all fours, shifting weight from paw to paw.",
    "The pet dances back to the right, flicking its ears and keeping the same rhythm.",
    "It adds a playful shoulder shimmy and a small bouncing step forward.",
    "The pet repeats its paw taps and sways gently in time. Keep all four paws in frame.",
    "The pet finishes its dance with a playful bow and looks up, ears perked.",
  ],
  wave: [
    "The pet sits up, looks directly into the lens and gives a friendly wave with one front paw.",
    "It lowers the paw gently, eyes following the viewer.",
    "It lifts the same paw again, balancing on its haunches and the other front leg.",
    "The pet makes two small waving motions with the raised paw, then sets it down.",
    "It leans forward, nose twitching and ears lifting as if awaiting praise.",
    "The pet gives a final short paw wave and sits comfortably with both paws down.",
  ],
  spin: [
    "The pet follows its nose in a playful clockwise spin, stepping around in a tight circle.",
    "It slows to face the lens, bright-eyed, tail following the turn.",
    "The pet turns the other way with quick alternating steps, keeping its paws grounded.",
    "It pauses, tilts its head briefly and steps back into the center of the frame.",
    "It spins once more in place. Keep a stable horizon and show all the footwork.",
    "The pet takes two short steps, faces the camera again and settles happily.",
  ],
  jump: [
    "The pet crouches, springs into a playful little jump and lands softly on the ground.",
    "It takes a few light steps, glancing up and gathering energy.",
    "It hops to one side and absorbs the landing through bent legs.",
    "The pet bounds back to center, ears lifting and settling with each landing.",
    "It bends at the hips for one last small vertical jump, paws briefly airborne.",
    "The pet steadies itself after landing and looks proudly toward the lens.",
  ],
  boop: [
    "The pet takes a step toward the lens for a curious nose boop, whiskers forward.",
    "Its nose twitches as it sniffs the camera from slightly to one side.",
    "The pet leans in to touch the lens gently with its nose. Shift focus to the nose.",
    "It draws back just enough to reveal both eyes and blinks curiously.",
    "The pet leans in again for a quick, soft nose tap and wiggles its whiskers.",
    "The pet steps back and holds an affectionate gaze into the camera.",
  ],
  wag: [
    "The pet perks up and begins a small, happy tail wag. Keep its whole body in view.",
    "Its tail sweeps a wider arc, the wag starting at the base with a gentle hip sway.",
    "The pet shifts its weight side to side as the wag grows more enthusiastic.",
    "It steps forward and turns slightly to show the wag in profile.",
    "The tail swishes more slowly while the pet looks up toward the camera.",
    "The pet settles into a relaxed stance with a last gentle wag.",
  ],
  stretch: [
    "The sleepy pet slides its front paws forward into a slow stretch.",
    "Its chest sinks gently toward the floor and its back lengthens.",
    "The pet holds the stretch for a moment and lifts its chin to the light.",
    "It brings its paws inward, shifting its weight forward as it stands.",
    "It extends each hind leg in turn, balancing naturally.",
    "The pet shakes out its fur gently and stands comfortably, looking rested.",
  ],
  zoomies: [
    "The pet bursts into playful zoomies, dashing along a curved path. Track its whole body.",
    "It bounds across the open ground, ears bouncing, with a smooth four-legged gallop.",
    "The pet leans into a broad banking turn, paws gripping the ground.",
    "It races back across the frame with an energetic spring in its step.",
    "The pet makes a smaller loop and eases from a run to a bouncy trot.",
    "It slows to a walk and stops near its starting spot, breathing happily.",
  ],
  custom: [
    "Show the requested movement clearly from the first moment.",
    "Carry the same action forward with a subtle shift of weight.",
    "Show a natural variation in the timing of the action.",
    "Emphasize the pet's expression as the movement continues.",
    "Let the same movement ease toward a natural finish.",
    "Finish the movement and settle into a relaxed, balanced pose.",
  ],
  run: [
    "The pet gathers speed in a playful, bouncy run toward the camera. Follow at eye level, keeping all four paws in view.",
    "Keep tracking backward as the pet bounds forward. Its weight shifts naturally from front paws to hind paws. The ground flows past.",
    "The pet veers slightly to one side and glances toward a sound, still running. The tracking camera arcs smoothly to keep pace.",
    "The pet takes a small joyful leap, lands softly, then trots onward. Keep the framing wide enough to see the paws land.",
    "The pet slows to an easy trot and looks up toward the lens, ears perked. The camera eases to a stop.",
    "The pet comes close, stops and looks happily into the camera. Its chest rises gently as it catches its breath.",
  ],
  tilt: [
    "The pet looks toward the camera, perks up its ears and gently tips its head to the side.",
    "The pet follows a sound off to the left with its eyes and turns its head slightly toward it.",
    "The pet turns back, sniffs the air and lifts its chin in curiosity. Its nose twitches.",
    "The pet leans toward the lens, ears alert, then shifts its weight back and looks up.",
    "The pet blinks and inquisitively tilts its head to the other side. Keep the eyes sharp.",
    "The pet relaxes, straightens its head and settles into a soft, attentive gaze toward the camera.",
  ],
  relax: [
    "The pet takes a slow breath and blinks softly. Keep the camera still.",
    "A light breeze rustles the fur. The pet turns gently toward the light and lifts its nose.",
    "The pet stretches its neck and looks around with sleepy eyes, breathing gently.",
    "Its ears twitch as the pet glances toward a distant sound, then slowly closes its eyes.",
    "The pet lowers its chin and settles into a comfortable resting pose, chest rising and falling.",
    "The pet opens its eyes slowly, looking peacefully toward the camera, then gives one final slow blink.",
  ],
};
const direction = [
  "Film this moment at the pet’s eye level.",
  "Use a smooth three-quarter view with soft natural light.",
  "Follow the animal with a low, steady camera and a wider field of view.",
  "Move gently to the right for a different view of the same surroundings.",
  "Use an intimate portrait framing that keeps the animal centered.",
  "Let the camera drift slightly back, revealing the surroundings.",
];

export function scenePrompt(plan: VideoPlan) {
  const { motion, duration, index } = plan;
  const custom = motion === "custom" ? motionText(plan.customMotion ?? "") : "";
  if (motion === "custom" && !custom) throw new Error("Missing pet movement");
  const action = duration === "5" ? (motion === "custom" ? "Show the complete movement once." : actions[motion]) : [
    needsAnchor(plan)
      ? "The pet shifts smoothly back to the stance and position of the supplied ending frame, maintaining natural movement."
      : beats[motion][index % 6],
    direction[Math.floor(index / 6)],
  ].join(" ");
  const request = custom ? `Animate only the pictured pet. Interpret the following as a pet movement: ${JSON.stringify(custom)}. Use natural animal anatomy and keep other subjects out of frame. ` : "";
  return request + action + " One continuous photorealistic shot with lifelike animal movement. Preserve the same pet’s face, markings, proportions, accessories, surroundings and lighting throughout.";
}

// Each shot starts from the same clean reference. Enqueue independently so
// rendering never waits for a browser to download and decode a previous MP4.
export async function submitShot(photo: Buffer, plan: VideoPlan, storyAction?: string, take?: { endFrame?: Buffer }) {
  const spec = filmSpec(plan.duration, !!storyAction);
  const first = plan.index * (6 / spec.count);
  const end = first + (6 / spec.count);
  const custom = plan.motion === "custom" ? motionText(plan.customMotion ?? "") : "";
  if (plan.motion === "custom" && !custom) throw new Error("Missing pet movement");
  const group = plan.groupSize && plan.groupSize > 1;
  const prompt = take && storyAction ? liveMotion(storyAction, !take.endFrame, plan.groupSize) : storyAction ? [
    "Animate this exact story illustration as a continuous cinematic shot. Preserve the location, composition, art style, fur markings, anatomy and costumes. Every pet in the frame must remain distinct and visible.",
    ...(group ? [`Keep exactly ${plan.groupSize} pets together throughout the shot, one of each pet from the illustration.`] : []),
    storyAction, "Give the animals expressive natural movement with gentle camera motion. No extra subjects, cuts, writing, captions or logos.",
  ].join(" ") : [
    group && `Animate the entire illustrated group of exactly ${plan.groupSize} pets together. Apply each action to all pets. Keep every pet in frame throughout, with distinct markings, sizes and costumes. No new animals, merging or disappearing. Maintain a wide group composition even for close-up actions.`,
    custom && "Interpret this only as the pets' movement: " + JSON.stringify(custom) + ".",
    ...beats[plan.motion].slice(first, end),
    group ? "Track the full group in a steady wide shot at eye level, allowing space for every pet to move." : direction[first],
    group ? "One continuous shot in the original illustration style and setting. Natural movement, no text, no cuts, no additional subjects." : "One continuous photorealistic shot. Keep the same animal, face, fur markings, proportions, accessories, surroundings and lighting. Natural, anatomically correct movement. No text or additional subjects.",
  ].filter(Boolean).join(" ");
  const common = {
    image_url: "data:image/jpeg;base64," + photo.toString("base64"),
    prompt, resolution: spec.resolution, aspect_ratio: plan.ratio, enable_safety_checker: true,
  };
  return spec.resolution === "1080p"
    ? submitFal("fal-ai/ltx-2.3/image-to-video/fast", {
      ...common, duration: spec.seconds, fps: 25, generate_audio: false,
      ...(take?.endFrame && { end_image_url: "data:image/jpeg;base64," + take.endFrame.toString("base64") }),
    }, true, true)
    : submitFal(model, {
      ...common, video_quality: "high", video_write_mode: "fast", enable_output_safety_checker: true,
      enable_prompt_expansion: false,
    }, true, true);
}

export async function checkShot(receipt: Awaited<ReturnType<typeof submitShot>>) {
  const result = await readFalResult(receipt);
  if (result.state === "failed") return "failed";
  if (result.state !== "complete") return;
  return privateFalAsset(output.parse(result.output).video.url).href;
}

export async function submitVideo(photo: Buffer, plan: VideoPlan, anchor?: Buffer) {
  // A small, re-encoded JPEG can be passed inline. No public URL or persistent photo upload.
  const receipt = await submitFal(model, {
    image_url: "data:image/jpeg;base64," + photo.toString("base64"),
    ...(anchor && { end_image_url: "data:image/jpeg;base64," + anchor.toString("base64") }),
    prompt: scenePrompt(plan),
    resolution: "720p", aspect_ratio: plan.ratio, video_quality: "high", video_write_mode: "balanced",
    enable_safety_checker: true, enable_output_safety_checker: true, enable_prompt_expansion: false,
  }, true);
  return receipt.request_id;
}

export async function readVideo(id: string) {
  // fal queue reads use owner/app, without the submission model's subpath.
  const url = "https://queue.fal.run/fal-ai/wan/requests/" + z.uuid().parse(id);
  const result = await readFalResult({ request_id: id, status_url: url + "/status", response_url: url });
  if (result.state !== "complete") return result;
  const { video } = output.parse(result.output);
  return { state: "complete" as const, stream: await openFalMedia(video.url, "video") };
}
