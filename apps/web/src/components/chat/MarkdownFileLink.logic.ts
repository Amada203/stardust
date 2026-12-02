import {
  EDITORS,
  EditorId,
  OpenWithApplication,
  type EnvironmentId,
  type LaunchEditorInput,
} from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import { splitFilePathPosition } from "@t3tools/shared/fileLinks";
import { msg } from "gt-react";

import { m } from "../../i18n/messages";

import type { MarkdownFileLinkMeta } from "../../markdown-links";
import type { RemoteOpenMode } from "../../remoteOpen";

export function canUseMarkdownFileShellActions(
  environmentId: EnvironmentId | null,
  remoteOpenMode: RemoteOpenMode,
  isRemoteOpenResolved: boolean,
): boolean {
  return environmentId !== null && isRemoteOpenResolved && remoteOpenMode === "local-exec";
}

export function hasMarkdownFilePrimaryAction(input: {
  canOpenInEditor: boolean;
  canOpenInBrowser: boolean;
  canOpenInPanel: boolean;
  canOpenMedia?: boolean;
}): boolean {
  return (
    input.canOpenInEditor ||
    input.canOpenInBrowser ||
    input.canOpenInPanel ||
    input.canOpenMedia === true
  );
}

export function markdownFileCopyMenuItems({
  targetPath,
  workspaceRelativePath,
}: Pick<MarkdownFileLinkMeta, "targetPath" | "workspaceRelativePath">) {
  const items = [
    {
      id: "copy-full",
      label: m(msg("Copy full path")),
      value: targetPath,
      title: m(msg("Full path")),
    },
  ];
  if (workspaceRelativePath !== null) {
    const position = targetPath.slice(splitFilePathPosition(targetPath).path.length);
    items.unshift({
      id: "copy-relative",
      label: m(msg("Copy relative path")),
      value: `${workspaceRelativePath}${position}`,
      title: m(msg("Relative path")),
    });
  }
  return items;
}

export function shouldUseMarkdownFileBrowserPrimaryAction(input: {
  canOpenInEditor: boolean;
  canOpenInBrowser: boolean;
  canOpenInPanel: boolean;
}): boolean {
  return input.canOpenInBrowser && !input.canOpenInEditor && !input.canOpenInPanel;
}

const EDITOR_LABEL_BY_ID = new Map(EDITORS.map((editor) => [editor.id, editor.label]));
const isEditorId = Schema.is(EditorId);
const isOpenWithApplication = Schema.is(OpenWithApplication);

/** "default" opens with the host's default app; `editor:` and `app:` name the alternative. */
export function markdownFileOpenWithTargets(input: {
  readonly availableEditors: ReadonlyArray<EditorId>;
  readonly applications: ReadonlyArray<string>;
  readonly defaultAppLabel: string;
}): ReadonlyArray<{ readonly id: string; readonly label: string }> {
  return [
    ...(input.availableEditors.includes("file-manager")
      ? [{ id: "default", label: input.defaultAppLabel }]
      : []),
    ...input.applications.map((application) => ({ id: `app:${application}`, label: application })),
    ...input.availableEditors
      .filter((editor) => editor !== "file-manager")
      .map((editor) => ({
        id: `editor:${editor}`,
        label: EDITOR_LABEL_BY_ID.get(editor) ?? editor,
      })),
  ];
}

export function markdownFileOpenWithInput(targetId: string): Omit<LaunchEditorInput, "cwd"> | null {
  if (targetId === "default") return { editor: "file-manager" };
  if (targetId.startsWith("app:")) {
    const application = targetId.slice("app:".length);
    return isOpenWithApplication(application) ? { editor: "file-manager", application } : null;
  }
  if (targetId.startsWith("editor:")) {
    const editor = targetId.slice("editor:".length);
    // An exact path with no position keeps names like `a:12` from being read as a line number.
    return isEditorId(editor) ? { editor, position: {} } : null;
  }
  return null;
}
