import { describe, expect, it } from "vitest";
import { fetchServerStatus } from "./health.ts";

function respondWith(response: Response): typeof fetch {
  return () => Promise.resolve(response);
}

function jsonResponse(
  body: unknown,
  status: number,
  contentType: string,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": contentType },
  });
}

describe("fetchServerStatus", () => {
  // TC-00.27
  it("reports the server as available on a valid 200 health response", async () => {
    const fetchFn = respondWith(
      jsonResponse({ status: "ok" }, 200, "application/json"),
    );

    await expect(fetchServerStatus(fetchFn)).resolves.toBe("available");
  });

  // TC-00.27
  it("reports the server as unavailable on a non-conforming 200 response", async () => {
    const fetchFn = respondWith(
      jsonResponse({ status: "ko" }, 200, "application/json"),
    );

    await expect(fetchServerStatus(fetchFn)).resolves.toBe("unavailable");
  });

  // TC-00.27
  it("reports the server as unavailable on a 503 problem response", async () => {
    const problem = {
      type: "about:blank",
      title: "Service Unavailable",
      status: 503,
      code: "DATABASE_UNAVAILABLE",
    };
    const fetchFn = respondWith(
      jsonResponse(problem, 503, "application/problem+json"),
    );

    await expect(fetchServerStatus(fetchFn)).resolves.toBe("unavailable");
  });

  // TC-00.27
  it("reports the server as unavailable on a network error", async () => {
    const fetchFn: typeof fetch = () =>
      Promise.reject(new TypeError("Failed to fetch"));

    await expect(fetchServerStatus(fetchFn)).resolves.toBe("unavailable");
  });

  // TC-00.84
  it("reports the server as unavailable when it does not answer within the delay", async () => {
    let receivedSignal: AbortSignal | undefined;
    const neverAnswers: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        receivedSignal = init?.signal ?? undefined;
        receivedSignal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      });
    // Upper bound for the test itself, far above the injected delay.
    const guard = new Promise<"still pending">((resolve) => {
      setTimeout(() => {
        resolve("still pending");
      }, 1_000);
    });

    const result = await Promise.race([
      fetchServerStatus(neverAnswers, { timeoutMs: 20 }),
      guard,
    ]);

    expect(result).toBe("unavailable");
    expect(receivedSignal?.aborted).toBe(true);
  });
});
