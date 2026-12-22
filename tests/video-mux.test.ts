import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { BlobSource, EncodedPacketSink, Input, MP4 } from "mediabunny";
import { assembleVideo } from "../lib/client/assemble-video";
import { sceneCount, legacyDurations, videoScores } from "../lib/video";

async function asset(name: string) {
  return new Blob([await readFile("public/" + name)]);
}

test("each built-in soundtrack has playable short and full stereo editions", async () => {
  for (const name of videoScores) for (const seconds of [5, 180]) {
    const file = await asset("music/" + name + (seconds === 5 ? "-short" : "") + ".m4a");
    const input = new Input({ source: new BlobSource(file), formats: [MP4] });
    try {
      const track = await input.getPrimaryAudioTrack();
      assert.ok(track);
      assert.equal(await track.getCodec(), "aac");
      assert.equal(await track.getNumberOfChannels(), 2);
      assert.ok(Math.abs(await track.computeDuration() - seconds) < .1);
    } finally {
      input.dispose();
    }
  }
});

test("legacy clips still export a seekable MP4 with one continuous stereo score", async () => {
  // Only the offline test substitutes one saved fal render for multiple distinct requests.
  const clip = await asset("video/milo.mp4");
  for (const duration of legacyDurations) {
    const count = sceneCount(duration);
    const style = duration === "60" || duration === "180" ? "gentle" : "playful";
    const score = await asset("music/" + style + (count === 1 ? "-short" : "") + ".m4a");
    let reads = 0;
    const result = await assembleVideo(count, async index => {
      assert.equal(index, reads++);
      return clip;
    }, score);
    assert.equal(reads, count);
    assert.equal(result.type, "video/mp4");
    const movie = new Input({ source: new BlobSource(result), formats: [MP4] });
    try {
      const audio = await movie.getPrimaryAudioTrack();
      const video = await movie.getPrimaryVideoTrack();
      assert.ok(video && audio);
      assert.equal(await audio.getCodec(), "aac");
      assert.equal(await audio.getNumberOfChannels(), 2);
      assert.equal(await video.getCodec(), "avc");
      assert.equal(await video.getDisplayWidth(), 720);
      assert.equal(await video.getDisplayHeight(), 1280);
      assert.ok(Math.abs(await video.computeDuration() - Number(duration)) < .002);
      assert.ok(Math.abs(await audio.computeDuration() - Number(duration)) < .002);
      const sink = new EncodedPacketSink(video);
      for (let n = 0; n < count; n++) {
        const key = await sink.getKeyPacket(5 * n + .01);
        assert.ok(key && Math.abs(key.timestamp - n * 5) < .002);
      }
    } finally {
      movie.dispose();
    }
  }
});

test("music is optional and partial exports cannot silently omit missing music", async () => {
  const clip = await asset("video/milo.mp4");
  const result = await assembleVideo(1, async () => clip, null);
  const movie = new Input({ source: new BlobSource(result), formats: [MP4] });
  assert.equal(await movie.getPrimaryAudioTrack(), null);
  assert.equal(await movie.computeDuration(), 5);
  movie.dispose();
  await assert.rejects(assembleVideo(6, async () => clip, await asset("music/gentle-short.m4a")), /Incomplete music/);
  await assert.rejects(assembleVideo(3, async () => clip, null, undefined, 20), /Full HD/);
  await assert.rejects(assembleVideo(0, async () => clip, null), /Invalid scene/);
});
