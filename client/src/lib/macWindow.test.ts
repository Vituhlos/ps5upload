import { afterEach, describe, expect, it, vi } from "vitest";

let tauri = true;
vi.mock("./tauriEnv", () => ({ isTauriEnv: () => tauri }));

import { hasMacTitleBar } from "./macWindow";

const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const on = (userAgent: string, maxTouchPoints = 0) => vi.stubGlobal("navigator", { userAgent, maxTouchPoints });

afterEach(() => {
  tauri = true;
  vi.unstubAllGlobals();
});

describe("the Mac app's own title bar", () => {
  it("is the Mac app's only", () => {
    on(MAC);
    expect(hasMacTitleBar()).toBe(true);
    on("Mozilla/5.0 (Windows NT 10.0; Win64; x64)");
    expect(hasMacTitleBar()).toBe(false);
    on("Mozilla/5.0 (X11; Linux x86_64)");
    expect(hasMacTitleBar()).toBe(false);
  });

  it("is not an iPad's, which calls itself a Mac", () => {
    on(MAC, 5);
    expect(hasMacTitleBar()).toBe(false);
  });

  it("is not a browser's on a Mac", () => {
    tauri = false;
    on(MAC);
    expect(hasMacTitleBar()).toBe(false);
  });
});
