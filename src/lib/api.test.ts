import { describe, expect, it } from "vitest";
import { z } from "zod";
import { MAX_JSON_BODY_BYTES, isSameOrigin, parseJson, rejectCrossSite } from "@/lib/api";

describe("bounded JSON API parsing", () => {
  it("parses a valid request body", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Ayesha" }),
    });

    await expect(parseJson(request, z.object({ name: z.string() }))).resolves.toMatchObject({
      data: { name: "Ayesha" },
    });
  });

  it("rejects oversized streamed bodies before JSON parsing", async () => {
    const body = new Uint8Array(MAX_JSON_BODY_BYTES + 1).fill(32);
    const request = new Request("http://localhost/api/test", { method: "POST", body });
    const result = await parseJson(request, z.unknown());

    expect(result.error?.status).toBe(413);
  });

  it("rejects malformed JSON consistently", async () => {
    const request = new Request("http://localhost/api/test", { method: "POST", body: "{" });
    const result = await parseJson(request, z.unknown());

    expect(result.error?.status).toBe(400);
  });

  it("rejects cross-site cookie-authenticated mutations", () => {
    const request = new Request("http://jobpilot.test/api/account/export", {
      method: "POST",
      headers: { origin: "https://attacker.test", host: "jobpilot.test" },
    });

    expect(isSameOrigin(request)).toBe(false);
    expect(rejectCrossSite(request)?.status).toBe(403);
  });
});
