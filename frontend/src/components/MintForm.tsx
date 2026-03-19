import { useState, useRef } from "react";
import { uploadFile, uploadMetadata } from "../lib/ipfs";
import { mintNFT } from "../lib/contract";

interface MintFormProps {
  account: string;
}

type MintStep =
  | "idle"
  | "uploading-image"
  | "uploading-metadata"
  | "minting"
  | "success"
  | "error";

const STEP_LABELS: Partial<Record<MintStep, string>> = {
  "uploading-image": "Enviando foto para IPFS...",
  "uploading-metadata": "Enviando metadados para IPFS...",
  minting: "Aguardando confirmação no MetaMask...",
};

function normalizeSerial(s: string): string {
  return s.trim().toUpperCase();
}

const classifyError = (e: unknown): string => {
  const msg = (e as { reason?: string; message?: string })?.reason ??
    (e as { message?: string })?.message ?? "Erro desconhecido";
  if (msg.includes("Serial number already used")) return "Número de série já utilizado.";
  if (msg.includes("user rejected") || msg.includes("User denied")) return "Transação cancelada.";
  if (msg.includes("OwnableUnauthorizedAccount"))
    return "Use a conta do deployer (account[0] do Hardhat).";
  if (msg.includes("IPFS upload failed") || msg.includes("Failed to fetch"))
    return "Falha no upload IPFS. Verifique se o Kubo está rodando.";
  return msg;
};

export default function MintForm({ account }: MintFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [artist, setArtist] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  const [step, setStep] = useState<MintStep>("idle");
  const [error, setError] = useState<string | null>(null);
  const [mintedTokenId, setMintedTokenId] = useState<number | null>(null);

  // Retained across retries so we don't re-upload the image if metadata upload fails
  const imageCIDRef = useRef<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setError("Formato inválido. Use JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Imagem muito grande. Máximo 10 MB.");
      return;
    }

    setError(null);
    setPhotoFile(file);
    setPhotoPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    imageCIDRef.current = null; // reset cached CID when a new file is selected
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!photoFile) {
      setError("Selecione uma foto.");
      return;
    }

    const normalizedSerial = normalizeSerial(serialNumber);

    try {
      // Step 1: Upload image — reuse CID if already uploaded in a previous attempt
      let imageCID = imageCIDRef.current;
      if (!imageCID) {
        setStep("uploading-image");
        imageCID = await uploadFile(photoFile);
        imageCIDRef.current = imageCID;
      }

      // Step 2: Upload metadata JSON
      setStep("uploading-metadata");
      const metadataCID = await uploadMetadata({
        name,
        description,
        imageCID,
        artist,
        serialNumber: normalizedSerial,
      });

      // Step 3: Call mint on the contract
      setStep("minting");
      const tokenId = await mintNFT(
        account,
        `ipfs://${metadataCID}`,
        normalizedSerial
      );

      setMintedTokenId(tokenId);
      setStep("success");
    } catch (err) {
      setStep("error");
      setError(classifyError(err));
    }
  };

  const handleReset = () => {
    setStep("idle");
    setMintedTokenId(null);
    setError(null);
    imageCIDRef.current = null;
    setName("");
    setDescription("");
    setArtist("");
    setSerialNumber("");
    setPhotoFile(null);
    setPhotoPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  if (step === "success" && mintedTokenId !== null) {
    return (
      <div>
        <h2>NFT emitido com sucesso!</h2>
        <p>
          Token ID: <strong>{mintedTokenId}</strong>
        </p>
        <p>
          Para ver no MetaMask: <em>NFTs → Importar NFT</em> → cole o endereço
          do contrato (em <code>frontend/.env</code>) e o Token ID acima.
        </p>
        <button onClick={handleReset}>Emitir outro NFT</button>
      </div>
    );
  }

  const isLoading = step === "uploading-image" || step === "uploading-metadata" || step === "minting";

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 480 }}>
      <div>
        <label htmlFor="name">Nome da escultura *</label>
        <br />
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          disabled={isLoading}
          style={{ width: "100%" }}
        />
      </div>

      <div>
        <label htmlFor="description">Descrição *</label>
        <br />
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          disabled={isLoading}
          rows={4}
          style={{ width: "100%" }}
        />
      </div>

      <div>
        <label htmlFor="artist">Artista *</label>
        <br />
        <input
          id="artist"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          required
          disabled={isLoading}
          style={{ width: "100%" }}
        />
      </div>

      <div>
        <label htmlFor="serial">Número de série *</label>
        <br />
        <input
          id="serial"
          value={serialNumber}
          onChange={(e) => setSerialNumber(e.target.value)}
          required
          disabled={isLoading}
          style={{ width: "100%" }}
        />
      </div>

      <div>
        <label htmlFor="photo">Foto * (JPEG, PNG ou WebP, máx. 10 MB)</label>
        <br />
        <input
          id="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={isLoading}
        />
        {photoPreviewUrl && (
          <img
            src={photoPreviewUrl}
            alt="Preview da escultura"
            style={{ maxWidth: 200, marginTop: 8, display: "block" }}
          />
        )}
      </div>

      {error && (
        <p style={{ color: "red", margin: 0 }}>
          {step === "error" && imageCIDRef.current
            ? `${error} (a foto já foi enviada — clique em Emitir NFT para tentar novamente a partir dos metadados)`
            : error}
        </p>
      )}

      {isLoading && (
        <p style={{ color: "#666", margin: 0 }}>{STEP_LABELS[step]}</p>
      )}

      <button type="submit" disabled={isLoading}>
        {isLoading ? "Processando..." : "Emitir NFT"}
      </button>
    </form>
  );
}
