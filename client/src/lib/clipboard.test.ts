import { afterEach, describe, expect, it, vi } from "vitest";
import { copyTextToClipboard, copyTextWithExecCommand } from "./clipboard";

const setupDocument = (execCommand: () => boolean) => {
  const textarea = {
    value: "",
    style: { cssText: "" },
    focus: vi.fn(),
    select: vi.fn(),
  };
  const documentMock = {
    createElement: vi.fn(() => textarea),
    body: { appendChild: vi.fn(), removeChild: vi.fn() },
    execCommand: vi.fn(execCommand),
  };

  vi.stubGlobal("document", documentMock);
  return { textarea, documentMock };
};

describe("clipboard helpers", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("copies text and removes the temporary textarea on success", () => {
    const { textarea, documentMock } = setupDocument(() => true);

    copyTextWithExecCommand("example text");

    expect(textarea.value).toBe("example text");
    expect(documentMock.body.appendChild).toHaveBeenCalledWith(textarea);
    expect(documentMock.execCommand).toHaveBeenCalledWith("copy");
    expect(documentMock.body.removeChild).toHaveBeenCalledWith(textarea);
  });

  it("removes the temporary textarea when the copy command fails", () => {
    const { textarea, documentMock } = setupDocument(() => false);

    expect(() => copyTextWithExecCommand("example text")).toThrow(
      "Copy command was unsuccessful"
    );
    expect(documentMock.body.removeChild).toHaveBeenCalledWith(textarea);
  });

  it("removes the temporary textarea when the copy command throws", () => {
    const { textarea, documentMock } = setupDocument(() => {
      throw new Error("Copy command failed");
    });

    expect(() => copyTextWithExecCommand("example text")).toThrow(
      "Copy command failed"
    );
    expect(documentMock.body.removeChild).toHaveBeenCalledWith(textarea);
  });

  it("uses the native clipboard API when it succeeds", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    await copyTextToClipboard("example text");

    expect(writeText).toHaveBeenCalledWith("example text");
  });

  it("uses the fallback when the native clipboard API is unavailable", async () => {
    const { documentMock } = setupDocument(() => true);
    vi.stubGlobal("navigator", {});

    await copyTextToClipboard("example text");

    expect(documentMock.execCommand).toHaveBeenCalledWith("copy");
  });

  it("uses the fallback when the native clipboard API rejects the write", async () => {
    const { documentMock } = setupDocument(() => true);
    const writeText = vi
      .fn()
      .mockRejectedValue(new Error("Clipboard permission denied"));
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    await copyTextToClipboard("example text");

    expect(writeText).toHaveBeenCalledWith("example text");
    expect(documentMock.execCommand).toHaveBeenCalledWith("copy");
  });
});
