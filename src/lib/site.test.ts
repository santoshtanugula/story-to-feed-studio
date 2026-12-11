import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_URL, SOCIAL_IMAGE, socialImageMeta } from "./site";

const content = (key: string) =>
  socialImageMeta().find((tag) => tag.property === key || tag.name === key)?.content;

describe("social image", () => {
  const file = path.resolve(process.cwd(), "public", SOCIAL_IMAGE.path.slice(1));

  it("points at an absolute address, as link previews require", () => {
    expect(content("og:image")).toBe(`${SITE_URL}/og.png`);
    expect(content("twitter:image")).toBe(content("og:image"));
    expect(content("og:url")).toBe(`${SITE_URL}/`);
  });

  it("describes the image for people who cannot see it", () => {
    expect(content("og:image:alt")).toBeTruthy();
    expect(content("twitter:image:alt")).toBe(content("og:image:alt"));
  });

  it("ships the image file at the size the tags declare", () => {
    expect(existsSync(file)).toBe(true);
    // A PNG stores width and height as big-endian integers at bytes 16 and 20.
    const png = readFileSync(file);
    expect(png.readUInt32BE(16)).toBe(SOCIAL_IMAGE.width);
    expect(png.readUInt32BE(20)).toBe(SOCIAL_IMAGE.height);
    expect(content("og:image:width")).toBe("1200");
    expect(content("og:image:height")).toBe("630");
  });
});
