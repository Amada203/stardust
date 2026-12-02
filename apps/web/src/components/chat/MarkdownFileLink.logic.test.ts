import { expect, it } from "vite-plus/test";

import {
  markdownFileOpenWithInput,
  markdownFileOpenWithTargets,
  shouldUseMarkdownFileBrowserPrimaryAction,
} from "./MarkdownFileLink.logic";

it("opens PDFs in the file panel and uses the browser only when no other destination exists", () => {
  expect(
    shouldUseMarkdownFileBrowserPrimaryAction({
      canOpenInEditor: true,
      canOpenInBrowser: true,
      canOpenInPanel: true,
    }),
  ).toBe(false);
  expect(
    shouldUseMarkdownFileBrowserPrimaryAction({
      canOpenInEditor: false,
      canOpenInBrowser: true,
      canOpenInPanel: true,
    }),
  ).toBe(false);
  expect(
    shouldUseMarkdownFileBrowserPrimaryAction({
      canOpenInEditor: false,
      canOpenInBrowser: true,
      canOpenInPanel: false,
    }),
  ).toBe(true);
});

it("round-trips open-with targets and rejects ids that are not launchable", () => {
  const targets = markdownFileOpenWithTargets({
    availableEditors: ["file-manager", "vscode"],
    applications: ["WPS Office"],
    defaultAppLabel: "Default app",
  });
  expect(targets.map((target) => markdownFileOpenWithInput(target.id))).toEqual([
    { editor: "file-manager" },
    { editor: "file-manager", application: "WPS Office" },
    { editor: "vscode", position: {} },
  ]);
  expect(markdownFileOpenWithInput("app:-n")).toBeNull();
  expect(markdownFileOpenWithInput("editor:notepad")).toBeNull();
  expect(markdownFileOpenWithInput("reveal")).toBeNull();
});
