import { describe, expect, it } from "vite-plus/test";

import { resolveInstanceDefaultModel } from "./model.ts";

const models = [
  { slug: "gpt-6-astra", isDefault: true },
  { slug: "gpt-6.2-sol" },
  { slug: "gpt-6.1-sol" },
  { slug: "legacy-hidden" },
  { slug: "my-custom", isCustom: true },
];

describe("resolveInstanceDefaultModel", () => {
  it("prefers the first visible model in the user's order over the server default", () => {
    expect(
      resolveInstanceDefaultModel(models, {
        modelOrder: ["gpt-6.2-sol", "gpt-6.1-sol", "gpt-6-astra"],
      })?.slug,
    ).toBe("gpt-6.2-sol");
  });

  it("skips hidden models in the order and keeps custom models eligible", () => {
    expect(
      resolveInstanceDefaultModel(models, {
        hiddenModels: ["gpt-6.2-sol", "legacy-hidden"],
        modelOrder: ["gpt-6.2-sol", "gpt-6.1-sol"],
      })?.slug,
    ).toBe("gpt-6.1-sol");
    expect(
      resolveInstanceDefaultModel(models, {
        hiddenModels: ["my-custom"],
        modelOrder: ["my-custom"],
      })?.slug,
    ).toBe("my-custom");
  });

  it("falls back to the server-flagged default when the order has no visible match", () => {
    expect(
      resolveInstanceDefaultModel(models, {
        hiddenModels: ["legacy-hidden"],
        modelOrder: ["unknown", "legacy-hidden"],
      })?.slug,
    ).toBe("gpt-6-astra");
    expect(resolveInstanceDefaultModel(models)?.slug).toBe("gpt-6-astra");
  });

  it("falls back to the first visible model when nothing is flagged", () => {
    expect(
      resolveInstanceDefaultModel([{ slug: "a" }, { slug: "b" }], {
        hiddenModels: ["a"],
      })?.slug,
    ).toBe("b");
  });

  it("returns undefined when every model is hidden", () => {
    expect(
      resolveInstanceDefaultModel([{ slug: "a" }], { hiddenModels: ["a"] }),
    ).toBeUndefined();
  });
});
