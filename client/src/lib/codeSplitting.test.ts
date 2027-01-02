import config from "../../../vite.config";
import { describe, expect, it } from "vitest";

type SplittingGroup = { name: string; test: RegExp };
type OutputWithCodeSplitting = {
  codeSplitting?: { groups?: SplittingGroup[] };
};

const output = config.build?.rolldownOptions?.output;
const outputOptions = Array.isArray(output) ? output[0] : output;
const groups =
  (outputOptions as unknown as OutputWithCodeSplitting | undefined)
    ?.codeSplitting?.groups ?? [];

const modulePaths = [
  {
    group: "router",
    posix: "/app/node_modules/wouter/index.js",
    windows: "C:\\app\\node_modules\\wouter\\index.js",
  },
  {
    group: "radix",
    posix: "/app/node_modules/@radix-ui/react-tabs/dist/index.js",
    windows: "C:\\app\\node_modules\\@radix-ui\\react-tabs\\dist\\index.js",
  },
  {
    group: "icons",
    posix: "/app/node_modules/lucide-react/dist/esm/icons/home.js",
    windows: "C:\\app\\node_modules\\lucide-react\\dist\\esm\\icons\\home.js",
  },
  {
    group: "qrcode",
    posix: "/app/node_modules/qrcode/lib/browser.js",
    windows: "C:\\app\\node_modules\\qrcode\\lib\\browser.js",
  },
] as const;

describe("Vite code-splitting module paths", () => {
  for (const { group, posix, windows } of modulePaths) {
    it(`matches POSIX and Windows paths for the ${group} group`, () => {
      const matcher = groups.find(entry => entry.name === group)?.test;

      expect(matcher).toBeInstanceOf(RegExp);
      if (!(matcher instanceof RegExp)) {
        throw new TypeError(`Expected a RegExp for the ${group} group`);
      }

      expect(matcher.test(posix)).toBe(true);
      expect(matcher.test(windows)).toBe(true);
    });
  }
});
