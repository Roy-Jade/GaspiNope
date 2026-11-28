import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./config.ts";

function captureError(action: () => unknown): Error {
  try {
    action();
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
    throw new Error("Thrown value is not an Error", { cause: error });
  }
  throw new Error("Expected an error to be thrown");
}

describe("loadConfig", () => {
  // TC-00.1
  it("applies the defaults when only DATABASE_PATH is provided", () => {
    const config = loadConfig({ DATABASE_PATH: "/data/gaspinope.db" });

    expect(config).toStrictEqual({
      host: "0.0.0.0",
      port: 3000,
      logLevel: "info",
      databasePath: "/data/gaspinope.db",
      webDistPath: "../web/dist",
    });
  });

  // TC-00.2
  it("uses the provided values and converts PORT to a number", () => {
    const config = loadConfig({
      HOST: "127.0.0.1",
      PORT: "8080",
      LOG_LEVEL: "silent",
      DATABASE_PATH: "/tmp/test.db",
      WEB_DIST_PATH: "/srv/web",
    });

    expect(config).toStrictEqual({
      host: "127.0.0.1",
      port: 8080,
      logLevel: "silent",
      databasePath: "/tmp/test.db",
      webDistPath: "/srv/web",
    });
  });

  // TC-00.3
  it.each([
    ["missing", {}],
    ["empty", { DATABASE_PATH: "" }],
  ])("rejects a %s DATABASE_PATH and names it", (_label, env) => {
    const error = captureError(() => loadConfig(env));

    expect(error).toBeInstanceOf(ConfigError);
    expect(error.message).toContain("DATABASE_PATH");
  });

  // TC-00.4
  it.each(["abc", "0", "70000", "3000.5"])(
    "rejects PORT=%s and names it",
    (port) => {
      const error = captureError(() =>
        loadConfig({ DATABASE_PATH: "/tmp/test.db", PORT: port }),
      );

      expect(error).toBeInstanceOf(ConfigError);
      expect(error.message).toContain("PORT");
    },
  );

  // TC-00.5
  it("rejects an unknown LOG_LEVEL and lists the allowed values", () => {
    const error = captureError(() =>
      loadConfig({ DATABASE_PATH: "/tmp/test.db", LOG_LEVEL: "verbose" }),
    );

    expect(error).toBeInstanceOf(ConfigError);
    expect(error.message).toContain("LOG_LEVEL");
    for (const level of [
      "fatal",
      "error",
      "warn",
      "info",
      "debug",
      "trace",
      "silent",
    ]) {
      expect(error.message).toContain(level);
    }
  });

  // TC-00.6
  it("reports every invalid variable in a single error", () => {
    const error = captureError(() => loadConfig({ PORT: "abc" }));

    expect(error).toBeInstanceOf(ConfigError);
    expect(error.message).toContain("DATABASE_PATH");
    expect(error.message).toContain("PORT");
  });
});
