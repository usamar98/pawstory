import { BufferTarget, EncodedPacket, EncodedVideoPacketSource, Mp4OutputFormat, Output } from "mediabunny";

// A real H.264 stream, made offline. Repeat a one-second GOP
// with independently decodable keyframes. Never send test photos to fal.
export async function hdFixture(browser, seconds = 20) {
  const page = await browser.newPage();
  try {
    await page.route("**/*", route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
    await page.goto("https://fixture.test/");
    const { chunks, description } = await page.evaluate(async () => {
      const chunks = [];
      let description, failure;
      const canvas = new OffscreenCanvas(1920, 1080);
      const ctx = canvas.getContext("2d");
      const encoder = new VideoEncoder({
        output: (packet, meta) => {
          const data = new Uint8Array(packet.byteLength);
          packet.copyTo(data);
          chunks.push({ data: Array.from(data), type: packet.type, seconds: packet.timestamp / 1e6 });
          if (meta?.decoderConfig?.description) description = Array.from(new Uint8Array(meta.decoderConfig.description));
        },
        error: error => { failure = error.message; },
      });
      encoder.configure({ codec: "avc1.640028", width: 1920, height: 1080, framerate: 25, bitrate: 800000,
        hardwareAcceleration: "prefer-software", latencyMode: "realtime", avc: { format: "avc" } });
      for (let frame = 0; frame < 25; frame++) {
        ctx.fillStyle = "#432032";
        ctx.fillRect(0, 0, 1920, 1080);
        ctx.fillStyle = "#fff8eb";
        ctx.fillRect(250 + frame * 45, 380, 200, 200);
        const input = new VideoFrame(canvas, { timestamp: frame * 40000, duration: 40000 });
        encoder.encode(input, { keyFrame: frame === 0 });
        input.close();
      }
      await encoder.flush();
      encoder.close();
      if (failure || !description || chunks.length !== 25) throw new Error(failure ?? "Incomplete HD fixture");
      return { chunks, description };
    });
    const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
    const source = new EncodedVideoPacketSource("avc");
    output.addVideoTrack(source);
    await output.start();
    const decoderConfig = { codec: "avc1.640028", codedWidth: 1920, codedHeight: 1080, description: new Uint8Array(description) };
    for (let second = 0; second < seconds; second++) for (const chunk of chunks) {
      const packet = new EncodedPacket(new Uint8Array(chunk.data), chunk.type, second + chunk.seconds, 1 / 25);
      await source.add(packet, !packet.timestamp ? { decoderConfig } : undefined);
    }
    source.close();
    await output.finalize();
    return Buffer.from(output.target.buffer);
  } finally {
    await page.close();
  }
}
