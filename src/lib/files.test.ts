import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadText, readFileText } from "./files";

afterEach(() => vi.restoreAllMocks());

describe("downloadText", () => {
  it("clicks a link that carries the file name and its text", async () => {
    let blob: Blob | undefined;
    URL.createObjectURL = vi.fn((b: Blob) => ((blob = b), "blob:rules"));
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    expect(downloadText("writing-rules.json", '{"a":1}')).toBe(true);
    const clicked = click.mock.contexts.at(0) as HTMLAnchorElement | undefined;
    expect(clicked?.download).toBe("writing-rules.json");
    expect(clicked?.href).toBe("blob:rules");
    expect(blob?.type).toBe("application/json");
    expect(await readFileText(blob!)).toBe('{"a":1}');
    expect(document.querySelector("a[download]")).toBeNull();
  });

  it("says so when the browser cannot make a file", () => {
    URL.createObjectURL = vi.fn(() => {
      throw new Error("blocked");
    });
    expect(downloadText("writing-rules.json", "{}")).toBe(false);
  });
});

describe("readFileText", () => {
  it("reads the text of a file", async () => {
    expect(await readFileText(new File(["héllo ✓"], "a.txt"))).toBe("héllo ✓");
  });

  it("rejects when the file cannot be read", async () => {
    vi.spyOn(FileReader.prototype, "readAsText").mockImplementation(function (this: FileReader) {
      this.onerror?.(new ProgressEvent("error") as ProgressEvent<FileReader>);
    });
    await expect(readFileText(new Blob(["x"]))).rejects.toBeInstanceOf(Error);
  });
});
