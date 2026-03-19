import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import MintForm from "./MintForm";

// Mock the lib modules
vi.mock("../lib/ipfs", () => ({
  uploadFile: vi.fn(),
  uploadMetadata: vi.fn(),
}));

vi.mock("../lib/contract", () => ({
  mintNFT: vi.fn(),
}));

import { uploadFile, uploadMetadata } from "../lib/ipfs";
import { mintNFT } from "../lib/contract";

const mockUploadFile = uploadFile as ReturnType<typeof vi.fn>;
const mockUploadMetadata = uploadMetadata as ReturnType<typeof vi.fn>;
const mockMintNFT = mintNFT as ReturnType<typeof vi.fn>;

function renderForm() {
  return render(<MintForm account="0xOwner" />);
}

function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText(/Nome da escultura/i), {
    target: { value: "Escultura A" },
  });
  fireEvent.change(screen.getByLabelText(/Descrição/i), {
    target: { value: "Descrição" },
  });
  fireEvent.change(screen.getByLabelText(/Artista/i), {
    target: { value: "Maria" },
  });
  fireEvent.change(screen.getByLabelText(/Número de série/i), {
    target: { value: "ser-001" },
  });
  const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });
  fireEvent.change(screen.getByLabelText(/Foto/i), {
    target: { files: [file] },
  });
}

describe("MintForm retry behavior", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("does not re-upload the image when retrying after metadata upload failure", async () => {
    mockUploadFile.mockResolvedValue("QmImageCID");
    mockUploadMetadata
      .mockRejectedValueOnce(new Error("IPFS upload failed: timeout"))
      .mockResolvedValueOnce("QmMetaCID");
    mockMintNFT.mockResolvedValue(1);

    renderForm();
    fillRequiredFields();

    // First attempt — metadata upload fails
    fireEvent.click(screen.getByRole("button", { name: /Emitir NFT/i }));
    await waitFor(() => screen.getByText(/Falha no upload IPFS/i));

    expect(mockUploadFile).toHaveBeenCalledTimes(1);

    // Second attempt — should skip image upload
    fireEvent.click(screen.getByRole("button", { name: /Emitir NFT/i }));
    await waitFor(() => screen.getByText(/sucesso/i));

    // Image was NOT re-uploaded on the second attempt
    expect(mockUploadFile).toHaveBeenCalledTimes(1);
    expect(mockUploadMetadata).toHaveBeenCalledTimes(2);
  });

  it("normalizes serial number to uppercase before mint", async () => {
    mockUploadFile.mockResolvedValue("QmImg");
    mockUploadMetadata.mockResolvedValue("QmMeta");
    mockMintNFT.mockResolvedValue(42);

    renderForm();
    fillRequiredFields(); // fills "ser-001"

    fireEvent.click(screen.getByRole("button", { name: /Emitir NFT/i }));
    await waitFor(() => screen.getByText(/sucesso/i));

    const [, , serialArg] = mockMintNFT.mock.calls[0];
    expect(serialArg).toBe("SER-001");
  });
});
