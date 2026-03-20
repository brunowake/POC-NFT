# Frontend Styling Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Tailwind CSS dark theme to the NFT minting frontend, replacing all inline `style={{}}` attributes in `App.tsx` and `MintForm.tsx`.

**Architecture:** Install Tailwind CSS v3.3+ into the existing Vite + React project, create the required config files and `index.css`, then replace every inline style in the two component files with Tailwind utility classes. No logic, tests, or other files are touched.

**Tech Stack:** Tailwind CSS >= 3.3, PostCSS, Autoprefixer, Vite 5, React 18, TypeScript 5.

**Spec:** `docs/superpowers/specs/2026-03-19-frontend-styling-design.md`

---

## File Map

| File | Change |
|---|---|
| `frontend/package.json` | Add `tailwindcss@latest`, `postcss`, `autoprefixer` as devDependencies |
| `frontend/tailwind.config.js` | Create — Tailwind config with content paths |
| `frontend/postcss.config.js` | Create — PostCSS config |
| `frontend/src/index.css` | Create — three Tailwind directives only |
| `frontend/src/main.tsx` | Add `import './index.css'` |
| `frontend/src/App.tsx` | Replace all `style={{}}` with Tailwind classes |
| `frontend/src/components/MintForm.tsx` | Replace all `style={{}}` with Tailwind classes |

---

## Task 1: Install and configure Tailwind CSS

**Files:**
- Modify: `frontend/package.json`
- Create: `frontend/tailwind.config.js`
- Create: `frontend/postcss.config.js`
- Create: `frontend/src/index.css`
- Modify: `frontend/src/main.tsx`

- [ ] **Step 1: Install Tailwind and dependencies**

```bash
cd C:/Users/bruno/Documents/NFT/frontend
npm install --save-dev tailwindcss@latest postcss autoprefixer
```

Expected: packages added to `node_modules/` and `package.json` devDependencies.

- [ ] **Step 2: Create `frontend/tailwind.config.js`**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

- [ ] **Step 3: Create `frontend/postcss.config.js`**

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 4: Create `frontend/src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

This file contains only these three lines — nothing else.

- [ ] **Step 5: Add CSS import to `frontend/src/main.tsx`**

Replace the file contents with:

```typescript
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 6: Verify Tailwind is working**

```bash
cd C:/Users/bruno/Documents/NFT/frontend
npm run dev
```

Open `http://localhost:5173`. The page should still load (unstyled but functional). No console errors about missing CSS.

- [ ] **Step 7: Run tests — all must still pass**

```bash
npm test
```

Expected: 9/9 tests pass.

- [ ] **Step 8: Commit**

```bash
cd C:/Users/bruno/Documents/NFT
git add frontend/package.json frontend/package-lock.json frontend/tailwind.config.js frontend/postcss.config.js frontend/src/index.css frontend/src/main.tsx
git commit -m "chore: install and configure Tailwind CSS"
```

---

## Task 2: Style App.tsx

**Files:**
- Modify: `frontend/src/App.tsx`

Replace the entire file contents with:

```typescript
import { useState, useEffect } from "react";
import { connectWallet } from "./lib/contract";
import MintForm from "./components/MintForm";

export default function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async () => {
    try {
      setError(null);
      const addr = await connectWallet();
      setAccount(addr);
    } catch (e: unknown) {
      setError((e as { message?: string })?.message ?? "Erro ao conectar");
    }
  };

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = () => {
      setAccount(null);
      setError("Conta alterada. Recarregue a página para continuar.");
    };

    const handleChainChanged = () => {
      setAccount(null);
      setError("Rede alterada. Recarregue a página para continuar.");
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener("chainChanged", handleChainChanged);
    };
  }, []);

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <h1 className="text-3xl font-bold text-gray-100 mb-6">NFT de Escultura</h1>

        {error && (
          <p className="text-red-400 bg-red-950 px-4 py-3 rounded-lg mb-4 text-sm">
            {error}
          </p>
        )}

        {!account ? (
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
            <p className="text-gray-300 mb-4">
              Conecte sua carteira MetaMask (conta do deployer — account[0] do Hardhat) para emitir NFTs.
            </p>
            <button
              onClick={handleConnect}
              className="bg-violet-600 hover:bg-violet-700 text-white font-semibold py-2 px-4 rounded-lg w-full transition-colors"
            >
              Conectar carteira
            </button>
          </div>
        ) : (
          <div>
            <p className="text-gray-400 text-xs font-mono mb-4">
              Conectado: <code>{account}</code>
            </p>
            <MintForm account={account} />
          </div>
        )}
      </div>
    </main>
  );
}
```

- [ ] **Step 1: Replace `frontend/src/App.tsx` with the code above**

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd C:/Users/bruno/Documents/NFT/frontend
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Run tests**

```bash
npm test
```

Expected: 9/9 tests pass.

- [ ] **Step 4: Commit**

```bash
cd C:/Users/bruno/Documents/NFT
git add frontend/src/App.tsx
git commit -m "style: apply Tailwind dark theme to App.tsx"
```

---

## Task 3: Style MintForm.tsx

**Files:**
- Modify: `frontend/src/components/MintForm.tsx`

Replace the entire file contents with:

```typescript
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
```

- [ ] **Step 1: Replace `frontend/src/components/MintForm.tsx` with the code above**

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd C:/Users/bruno/Documents/NFT/frontend
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Run all tests**

```bash
npm test
```

Expected: 9/9 tests pass (the two MintForm tests rely on behaviour via mocks, not on Tailwind classes — they will continue to pass).

- [ ] **Step 4: Commit**

```bash
cd C:/Users/bruno/Documents/NFT
git add frontend/src/components/MintForm.tsx
git commit -m "style: apply Tailwind dark theme to MintForm.tsx"
```
