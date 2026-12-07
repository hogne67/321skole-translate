import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "@/app/api/producer/save-order-operations-worksheet/route";
test("saving rejects an unauthenticated request before Firebase initialization", async () => {
  assert.equal((await POST(new Request("http://local", { method: "POST", body: "{}" }))).status, 401);
});
