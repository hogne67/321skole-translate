import assert from "node:assert/strict";
import test from "node:test";
import { readPreparedAudioBlob } from "./preparedAudio.client";
import { maxPreparedSpaceAudioBytes, preparedSpaceAudioSizeHeader } from "./preparedSpaceAudio";

const data = Uint8Array.of(255, 243, 164, 196);

test("accepts the verified audio size when a proxy omits or rewrites Content-Length", async () => {
  for (const transportSize of [undefined, "2"]) {
    const headers = new Headers({ "Content-Type": "audio/mpeg", [preparedSpaceAudioSizeHeader]: "4" });
    if (transportSize) headers.set("Content-Length", transportSize);
    const audio = await readPreparedAudioBlob(new Response(data, { headers }));
    assert.ok(audio);
    assert.deepEqual(new Uint8Array(await audio.arrayBuffer()), data);
  }
});

test("rejects missing, truncated and oversized prepared audio and preserves 204", async () => {
  for (const size of [undefined, "5", String(maxPreparedSpaceAudioBytes + 1)]) {
    const headers = new Headers({ "Content-Type": "audio/mpeg" });
    if (size) headers.set(preparedSpaceAudioSizeHeader, size);
    await assert.rejects(readPreparedAudioBlob(new Response(data, { headers })));
  }
  assert.equal(await readPreparedAudioBlob(new Response(null, { status: 204 })), null);
});
