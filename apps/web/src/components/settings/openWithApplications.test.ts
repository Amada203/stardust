import { expect, it } from "vite-plus/test";

import { parseOpenWithApplications } from "./openWithApplications";

it("parses comma-separated app names, including full-width commas", () => {
  expect(parseOpenWithApplications(" WPS Office，Microsoft Excel, ,-a, WPS Office")).toEqual([
    "WPS Office",
    "Microsoft Excel",
  ]);
});
