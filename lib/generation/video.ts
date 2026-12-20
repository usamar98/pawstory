import "server-only";
import { z } from "zod";
import { sceneCount, type VideoMotion, type VideoPlan } from "@/lib/video";
import { openFalMedia, readFalResult, submitFal } from "./fal";

const model = "fal-ai/wan/v2.2-a14b/image-to-video/turbo";
const output = z.object({ video: z.object({ url: z.url() }) });
const actions: Record<VideoMotion, string> = {
  tilt: "The pet perks up, blinks naturally and tips its head curiously to one side as it hears a familiar sound. It looks straight toward the camera, ears twitching, then straightens its head.",
  run: "The pet runs playfully straight toward the camera with a smooth, rhythmic four-legged gait. Its paws push off and land on the ground, its ears bounce and fur ripples. The camera tracks backward at the pet’s eye level to keep the whole animal in frame as the scenery passes by.",
  relax: "The pet breathes gently, gives a long slow blink, then lowers its head a little and settles into a comfortable pose. A faint breeze ruffles its fur. The camera stays still.",
};

// A new beat for every shot. End intermediate chapters near the opening frame
// to bring the original markings back into focus before the next sequence.
const beats: Record<VideoMotion, string[]> = {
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
  const action = duration === "5" ? actions[motion] : [
    (index + 1) % 6 === 0 && index + 1 < sceneCount(duration)
      ? "The pet shifts smoothly back to the stance and position of the supplied ending frame, maintaining natural movement."
      : beats[motion][index % 6],
    direction[Math.floor(index / 6)],
  ].join(" ");
  return action + " One continuous photorealistic shot with lifelike animal movement. Preserve the same pet’s face, markings, proportions, accessories, surroundings and lighting throughout.";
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
