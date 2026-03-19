import { describe, it, expect, vi, beforeEach } from "vitest";
import { uploadFile, uploadMetadata, type SculptureMetadata } from "./ipfs";

describe("uploadFile", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns the CID from IPFS on success", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ Hash: "QmTestImageCID" }),
    } as Response);

    const file = new File(["data"], "photo.jpg", { type: "image/jpeg" });
    const cid = await uploadFile(file);

    expect(cid).toBe("QmTestImageCID");
  });

  it("calls the Kubo API endpoint with POST", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ Hash: "QmABC" }),
    } as Response);

    const file = new File(["x"], "x.jpg", { type: "image/jpeg" });
    await uploadFile(file);

    const [url, opts] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe("http://localhost:5001/api/v0/add");
    expect(opts.method).toBe("POST");
  });

  it("throws when Kubo returns a non-ok response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      statusText: "Internal Server Error",
    } as Response);

    const file = new File(["x"], "x.jpg", { type: "image/jpeg" });
    await expect(uploadFile(file)).rejects.toThrow("IPFS upload failed");
  });

  it("throws when Kubo is unreachable (network error)", async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    const file = new File(["x"], "x.jpg", { type: "image/jpeg" });
    await expect(uploadFile(file)).rejects.toThrow();
  });
});

describe("uploadMetadata", () => {
  it("returns a CID for the uploaded metadata JSON", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ Hash: "QmMetaCID" }),
    } as Response);

    const metadata: SculptureMetadata = {
      name: "Escultura A",
      description: "Uma escultura bonita",
      imageCID: "QmImgCID",
      artist: "João",
      serialNumber: "SER-001",
    };

    const cid = await uploadMetadata(metadata);
    expect(cid).toBe("QmMetaCID");
  });

  it("writes image field as gateway URL (not ipfs://)", async () => {
    let capturedFormData: FormData | null = null;
    global.fetch = vi.fn().mockImplementation((_url, opts) => {
      capturedFormData = opts.body as FormData;
      return Promise.resolve({
        ok: true,
        json: async () => ({ Hash: "QmMeta" }),
      } as Response);
    });

    await uploadMetadata({
      name: "X",
      description: "D",
      imageCID: "QmImgABC",
      artist: "A",
      serialNumber: "SER-002",
    });

    const file = capturedFormData!.get("file") as File;
    const text = await file.text();
    const json = JSON.parse(text);

    expect(json.image).toBe("http://localhost:8080/ipfs/QmImgABC");
  });

  it("includes artist and serialNumber in attributes array", async () => {
    let capturedFormData: FormData | null = null;
    global.fetch = vi.fn().mockImplementation((_url, opts) => {
      capturedFormData = opts.body as FormData;
      return Promise.resolve({
        ok: true,
        json: async () => ({ Hash: "QmMeta" }),
      } as Response);
    });

    await uploadMetadata({
      name: "X",
      description: "D",
      imageCID: "QmImg",
      artist: "Maria",
      serialNumber: "SER-003",
    });

    const file = capturedFormData!.get("file") as File;
    const text = await file.text();
    const json = JSON.parse(text);

    expect(json.attributes).toContainEqual({ trait_type: "Artist", value: "Maria" });
    expect(json.attributes).toContainEqual({ trait_type: "Serial Number", value: "SER-003" });
  });
});
