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
  const msg =
    (e as { reason?: string; message?: string })?.reason ??
    (e as { message?: string })?.message ??
    "Erro desconhecido";
  if (msg.includes("Serial number already used")) return "Número de série já utilizado.";
  if (msg.includes("user rejected") || msg.includes("User denied")) return "Transação cancelada.";
  if (msg.includes("OwnableUnauthorizedAccount"))
    return "Use a conta do deployer (account[0] do Hardhat).";
  if (msg.includes("IPFS upload failed") || msg.includes("Failed to fetch"))
    return "Falha no upload IPFS. Verifique se o Kubo está rodando.";
  return msg;
};

const inputClass =
  "w-full bg-gray-700 border border-gray-600 text-gray-100 placeholder-gray-400 px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-50";

const labelClass = "text-gray-300 text-sm font-medium mb-1 block";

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
    imageCIDRef.current = null;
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
      let imageCID = imageCIDRef.current;
      if (!imageCID) {
        setStep("uploading-image");
        imageCID = await uploadFile(photoFile);
        imageCIDRef.current = imageCID;
      }

      setStep("uploading-metadata");
      const metadataCID = await uploadMetadata({
        name,
        description,
        imageCID,
        artist,
        serialNumber: normalizedSerial,
      });

      setStep("minting");
      const tokenId = await mintNFT(account, `ipfs://${metadataCID}`, normalizedSerial);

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
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 flex flex-col gap-4">
        <h2 className="text-xl font-semibold text-gray-100">NFT emitido com sucesso!</h2>
        <p className="text-gray-300">
          Token ID: <strong className="text-green-400 font-bold">{mintedTokenId}</strong>
        </p>
        <p className="text-gray-400 text-sm">
          Para ver no MetaMask: <em>NFTs → Importar NFT</em> → cole o endereço do contrato
          (em <code className="text-violet-400">frontend/.env</code>) e o Token ID acima.
        </p>
        <button
          onClick={handleReset}
          className="bg-violet-600 hover:bg-violet-700 text-white font-semibold py-2 px-4 rounded-lg w-full transition-colors"
        >
          Emitir outro NFT
        </button>
      </div>
    );
  }

  const isLoading =
    step === "uploading-image" || step === "uploading-metadata" || step === "minting";

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gray-800 border border-gray-700 rounded-xl p-6 flex flex-col gap-4"
    >
      <div>
        <label htmlFor="name" className={labelClass}>
          Nome da escultura *
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          disabled={isLoading}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>
          Descrição *
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          disabled={isLoading}
          rows={4}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="artist" className={labelClass}>
          Artista *
        </label>
        <input
          id="artist"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          required
          disabled={isLoading}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="serial" className={labelClass}>
          Número de série *
        </label>
        <input
          id="serial"
          value={serialNumber}
          onChange={(e) => setSerialNumber(e.target.value)}
          required
          disabled={isLoading}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="photo" className={labelClass}>
          Foto * (JPEG, PNG ou WebP, máx. 10 MB)
        </label>
        <input
          id="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          disabled={isLoading}
          className="disabled:opacity-50"
        />
        {photoPreviewUrl && (
          <img
            src={photoPreviewUrl}
            alt="Preview da escultura"
            className="rounded-lg mt-2 max-w-xs border border-gray-600"
          />
        )}
      </div>

      {error && (
        <p className="text-red-400 text-sm">
          {step === "error" && imageCIDRef.current
            ? `${error} (a foto já foi enviada — clique em Emitir NFT para tentar novamente a partir dos metadados)`
            : error}
        </p>
      )}

      {isLoading && (
        <p className="text-gray-400 text-sm">{STEP_LABELS[step]}</p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="bg-violet-600 hover:bg-violet-700 text-white font-semibold py-2 px-4 rounded-lg w-full transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
      >
        {isLoading ? "Processando..." : "Emitir NFT"}
      </button>
    </form>
  );
}
