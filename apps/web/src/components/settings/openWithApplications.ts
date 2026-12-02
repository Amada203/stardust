import { OPEN_WITH_APPLICATIONS_MAX_COUNT, OpenWithApplication } from "@t3tools/contracts";
import * as Schema from "effect/Schema";

const isOpenWithApplication = Schema.is(OpenWithApplication);

/** Splits the comma-separated setting, dropping blanks, duplicates, and names `open -a` would read as flags. */
export function parseOpenWithApplications(input: string): ReadonlyArray<string> {
  const names = input.split(/[,，\n]/u).map((name) => name.trim());
  return [...new Set(names)]
    .filter((name) => isOpenWithApplication(name))
    .slice(0, OPEN_WITH_APPLICATIONS_MAX_COUNT);
}
