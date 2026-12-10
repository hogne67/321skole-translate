import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest, NextResponse } from "next/server";
import { POST as forget } from "@/app/api/spaces/pupil-browser/forget/route";
import { getRememberedPupilBrowserId, prepareRememberedPupilBrowser,
  rememberedPupilBrowserTtlMs, setRememberedPupilBrowserCookie } from "./rememberedPupilBrowser";

test("remembered browser requires opt-in and same origin, and the cookie is opaque and HttpOnly", async () => {
  const flag = "NEXT_PUBLIC_PRIVATE_PUPIL_REMEMBER_BROWSER";
  const previous = process.env[flag];
  process.env[flag] = "true";
  const origin = "http://localhost:3000";
  const foreignHeaders = { origin: "https://other.example" };
  try {
    const join = new NextRequest(`${origin}/api/spaces/join`, { method: "POST", headers: { origin } });
    assert.equal(prepareRememberedPupilBrowser(join, false), undefined);
    const prepared = prepareRememberedPupilBrowser(join, true);
    assert(prepared?.freshToken && prepared.proof.freshId);
    assert.equal(prepared.proof.existingId, null);
    assert.notEqual(prepared.proof.freshId, prepared.freshToken);

    const cookieResponse = new NextResponse();
    setRememberedPupilBrowserCookie(cookieResponse, prepared.freshToken);
    const header = cookieResponse.headers.get("set-cookie");
    assert(header);
    assert.match(header, /HttpOnly/i);
    assert.match(header, /SameSite=Strict/i);
    assert.match(header, new RegExp(`Max-Age=${rememberedPupilBrowserTtlMs / 1000}`));
    const cookie = header.split(";")[0];

    const returning = new NextRequest(join.url, { method: "POST", headers: { origin, cookie } });
    assert.equal(getRememberedPupilBrowserId(returning), prepared.proof.freshId);
    assert.deepEqual(prepareRememberedPupilBrowser(returning, false), {
      proof: { existingId: prepared.proof.freshId, freshId: null }, freshToken: null,
    });
    assert.equal(prepareRememberedPupilBrowser(new NextRequest(join.url, {
      method: "POST", headers: { ...foreignHeaders, cookie },
    }), true), undefined);
    const devHost = "127.0.0.1:3000";
    assert.equal(prepareRememberedPupilBrowser(new NextRequest(join.url, {
      method: "POST", headers: { host: devHost, origin: `http://${devHost}`, cookie },
    }), false)?.proof.existingId, prepared.proof.freshId);

    const forgetUrl = `${origin}/api/spaces/pupil-browser/forget`;
    const foreign = await forget(new NextRequest(forgetUrl, { method: "POST", headers: foreignHeaders }));
    assert.equal(foreign.status, 403);
    const cleared = await forget(new NextRequest(forgetUrl, { method: "POST", headers: { origin } }));
    assert.equal(cleared.status, 204);
    assert.match(cleared.headers.get("set-cookie") ?? "", /Max-Age=0/i);

    process.env[flag] = "false";
    assert.equal(prepareRememberedPupilBrowser(returning, true), undefined);
  } finally {
    if (previous === undefined) delete process.env[flag];
    else process.env[flag] = previous;
  }
});
