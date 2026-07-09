import { describe, expect, it } from "vitest";
import {
  extractImageIds,
  replaceImageRefs,
  IMAGE_REF_RE,
} from "./image-protocol";

describe("image-protocol", () => {
  it("extracts #img- ids from markdown", () => {
    const md = "a ![x](#img-1) b ![y](#img-1736-abc) c ![z](https://a.com/1.png)";
    expect(extractImageIds(md).sort()).toEqual(["img-1", "img-1736-abc"].sort());
  });

  it("replaces refs using map, leaves unknown and urls", () => {
    const md = "![a](#img-1) ![b](#img-missing) ![c](https://x.com/p.png)";
    const out = replaceImageRefs(md, new Map([["img-1", "blob:http://local/1"]]));
    expect(out).toContain("](blob:http://local/1)");
    expect(out).toContain("](#img-missing)");
    expect(out).toContain("](https://x.com/p.png)");
  });
});
