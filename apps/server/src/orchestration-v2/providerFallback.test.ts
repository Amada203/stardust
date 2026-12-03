import { describe, expect, it } from "vite-plus/test";
import { ProviderInstanceId, RunId, type OrchestrationV2Run } from "@t3tools/contracts";
import { providerFallbackCandidates, providerFallbackModelSelection } from "./providerFallback.ts";

const id = ProviderInstanceId.make;
const run = (instance: string, ordinal: number, previous?: OrchestrationV2Run) =>
  ({
    id: RunId.make(`run:${ordinal}`),
    providerInstanceId: id(instance),
    ...(previous ? { providerFallbackOfRunId: previous.id } : {}),
  }) as OrchestrationV2Run;

describe("provider fallback chain", () => {
  it("honors the off switch, preserves list order and visits a cycle only once", () => {
    const a = run("a", 1);
    const b = run("b", 2, a);
    const c = run("c", 3, b);
    const settings = {
      providerFallbackEnabled: true,
      providerFallbackChains: {
        [id("a")]: [id("b"), id("c"), id("b")],
        [id("b")]: [id("a"), id("d")],
      },
    };
    expect(
      providerFallbackCandidates({ ...settings, providerFallbackEnabled: false }, a, [a]),
    ).toEqual([]);
    expect(providerFallbackCandidates(settings, a, [a])).toEqual(["b", "c", "d"]);
    expect(providerFallbackCandidates(settings, b, [a, b])).toEqual(["c", "d"]);
    expect(providerFallbackCandidates(settings, c, [a, b, c])).toEqual(["d"]);
    const d = run("d", 4, c);
    expect(providerFallbackCandidates(settings, d, [a, b, c, d])).toEqual([]);
    expect(providerFallbackCandidates(settings, b, [b])).toEqual([]);
    expect(providerFallbackCandidates({ ...settings, providerFallbackChains: {} }, a, [a])).toEqual(
      [],
    );
  });

  it("keeps a compatible model and drops foreign options when using a target default", () => {
    const source = {
      instanceId: id("a"),
      model: "source-model",
      options: [{ id: "reasoningEffort", value: "high" }],
    };
    const models = [
      {
        slug: "target-model",
        name: "Target",
        isCustom: false,
        isDefault: true,
        capabilities: null,
      },
    ];
    expect(providerFallbackModelSelection(id("b"), source, true, undefined)).toEqual({
      ...source,
      instanceId: "b",
    });
    expect(providerFallbackModelSelection(id("b"), source, false, models)).toEqual({
      instanceId: "b",
      model: "target-model",
    });
    expect(providerFallbackModelSelection(id("b"), source, false, undefined)).toBeNull();
    expect(providerFallbackModelSelection(id("b"), source, true, [])).toBeNull();
  });

  it("picks the target's first visible model from the user's order before the server default", () => {
    const source = {
      instanceId: id("claude"),
      model: "claude-opus-5-5",
      options: [],
    };
    const models = [
      { slug: "gpt-6-astra", name: "GPT-6 Astra", isCustom: false, isDefault: true },
      { slug: "gpt-6.2-sol", name: "GPT-6.2 Sol", isCustom: false },
      { slug: "gpt-6.1-sol", name: "GPT-6.1 Sol", isCustom: false },
    ] as const;
    expect(
      providerFallbackModelSelection(id("codex"), source, false, models, {
        hiddenModels: [],
        modelOrder: ["gpt-6.2-sol", "gpt-6.1-sol"],
      }),
    ).toEqual({ instanceId: "codex", model: "gpt-6.2-sol" });
    expect(
      providerFallbackModelSelection(id("codex"), source, false, models, {
        hiddenModels: ["gpt-6.2-sol"],
        modelOrder: ["gpt-6.2-sol", "gpt-6.1-sol"],
      }),
    ).toEqual({ instanceId: "codex", model: "gpt-6.1-sol" });
    expect(providerFallbackModelSelection(id("codex"), source, false, models)).toEqual({
      instanceId: "codex",
      model: "gpt-6-astra",
    });
  });
});
