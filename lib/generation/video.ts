import "server-only";
import { z } from "zod";
import type { VideoMotion, VideoRatio } from "@/lib/video";
import { openFalMedia, readFalResult, submitFal } from "./fal";

const model = "fal-ai/wan/v2.2-a14b/image-to-video/turbo";
const output = z.object({ video: z.object({ url: z.url() }) });
const actions: Record<VideoMotion, string> = {
  tilt: "The pet perks up, blinks naturally and tips its head curiously to one side as it hears a familiar sound. It looks straight toward the camera, ears twitching, then straightens its head.",
  run: "The pet runs playfully straight toward the camera with a smooth, rhythmic four-legged gait. Its paws push off and land on the ground, its ears bounce and fur ripples. The camera tracks backward at the pet’s eye level to keep the whole animal in frame as the scenery passes by.",
  relax: "The pet breathes gently, gives a long slow blink, then lowers its head a little and settles into a comfortable pose. A faint breeze ruffles its fur. The camera stays still.",
};

export async function submitVideo(photo: Buffer, motion: VideoMotion, ratio: VideoRatio) {
  // A small, re-encoded JPEG can be passed inline. No public URL or persistent photo upload.
  const receipt = await submitFal(model, {
    image_url: "data:image/jpeg;base64," + photo.toString("base64"),
    prompt: actions[motion] + " One continuous photorealistic shot with lifelike animal movement. Preserve the same pet’s face, markings, proportions, accessories, surroundings and lighting throughout.",
    resolution: "720p", aspect_ratio: ratio, video_quality: "high", video_write_mode: "balanced",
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
