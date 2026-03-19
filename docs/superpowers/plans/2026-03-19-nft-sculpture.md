# NFT de Escultura — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local NFT minting application for physical sculptures using Hardhat (local Ethereum node), Kubo IPFS, React/Vite frontend, and MetaMask for signing.

**Architecture:** A Hardhat project holds the Solidity contract and deploy script; a separate Vite/React frontend communicates with the local blockchain via ethers.js + MetaMask and uploads files to a local Kubo IPFS node. The deploy script writes the contract address and ABI directly into the frontend directory so no manual configuration is needed.

**Tech Stack:** Hardhat 2.x, Solidity 0.8.20, OpenZeppelin v5, ethers.js v6, React 18, Vite 5, TypeScript 5, Vitest, Kubo IPFS, MetaMask.

**Spec:** `docs/superpowers/specs/2026-03-19-nft-design.md`

---

## File Map

| File | Responsibility |
|---|---|
| `contracts/SculptureNFT.sol` | ERC-721 contract — mint, serial uniqueness, event |
| `scripts/deploy.ts` | Deploy contract, write address to `frontend/.env`, copy ABI |
| `test/SculptureNFT.test.ts` | Hardhat tests for the contract |
| `hardhat.config.ts` | Hardhat configuration |
| `frontend/src/lib/ipfs.ts` | Upload file and metadata JSON to local Kubo |
| `frontend/src/lib/contract.ts` | Connect MetaMask, call `mint()` via ethers.js |
| `frontend/src/components/MintForm.tsx` | Form: validation, upload, mint, error display |
| `frontend/src/App.tsx` | MetaMask connect/disconnect, network guard, renders MintForm |
| `frontend/src/types.d.ts` | `window.ethereum` type declaration |
| `frontend/src/lib/ipfs.test.ts` | Vitest unit tests for ipfs.ts |
| `frontend/src/components/MintForm.test.tsx` | Vitest + RTL test for retry behavior |

---

## Task 1: Hardhat project scaffold

**Files:**
- Create: `package.json`
- Create: `hardhat.config.ts`
- Create: `tsconfig.json`

- [ ] **Step 1: Initialize npm project in project root**

```bash
cd C:/Users/bruno/Documents/NFT
npm init -y
```

- [ ] **Step 2: Install Hardhat and toolbox**

```bash
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox typescript ts-node @types/node
```

`hardhat-toolbox` bundles: hardhat-ethers, chai, hardhat-chai-matchers, typechain, etc.

- [ ] **Step 3: Create `hardhat.config.ts`**

```typescript
import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";

const config: HardhatUserConfig = {
  solidity: "0.8.20",
  networks: {
    localhost: {
      url: "http://127.0.0.1:8545",
    },
  },
};

export default config;
```

- [ ] **Step 4: Create `tsconfig.json` (Hardhat root)**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "esModuleInterop": true,
    "strict": true,
    "outDir": "dist"
  },
  "include": ["./hardhat.config.ts", "./scripts", "./test", "./contracts"]
}
```

- [ ] **Step 5: Install OpenZeppelin contracts**

```bash
npm install @openzeppelin/contracts
```

- [ ] **Step 6: Verify Hardhat works**

```bash
npx hardhat compile
```

Expected: `Compiled 0 Solidity files` (no contracts yet — that's fine).

- [ ] **Step 7: Commit**

```bash
git init
git add hardhat.config.ts tsconfig.json package.json package-lock.json
git commit -m "chore: hardhat project scaffold"
```

---

## Task 2: Smart contract — SculptureNFT.sol

**Files:**
- Create: `contracts/SculptureNFT.sol`
- Create: `test/SculptureNFT.test.ts`

- [ ] **Step 1: Create test file first**

Create `test/SculptureNFT.test.ts`:

```typescript
import { ethers } from "hardhat";
import { expect } from "chai";
import { SculptureNFT } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("SculptureNFT", () => {
  let contract: SculptureNFT;
  let owner: HardhatEthersSigner;
  let other: HardhatEthersSigner;

  beforeEach(async () => {
    [owner, other] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("SculptureNFT");
    contract = (await Factory.deploy()) as SculptureNFT;
  });

  it("mints a token with correct tokenURI", async () => {
    await contract.mint(owner.address, "ipfs://Qm123", "SER-001");
    expect(await contract.tokenURI(1)).to.equal("ipfs://Qm123");
  });

  it("assigns token to the specified address", async () => {
    await contract.mint(other.address, "ipfs://Qm123", "SER-001");
    expect(await contract.ownerOf(1)).to.equal(other.address);
  });

  it("increments tokenId on each mint", async () => {
    await contract.mint(owner.address, "ipfs://Qm1", "SER-001");
    await contract.mint(owner.address, "ipfs://Qm2", "SER-002");
    expect(await contract.ownerOf(1)).to.equal(owner.address);
    expect(await contract.ownerOf(2)).to.equal(owner.address);
  });

  it("rejects duplicate serial numbers", async () => {
    await contract.mint(owner.address, "ipfs://Qm1", "SER-001");
    await expect(
      contract.mint(owner.address, "ipfs://Qm2", "SER-001")
    ).to.be.revertedWith("Serial number already used");
  });

  it("restricts mint to owner", async () => {
    await expect(
      contract.connect(other).mint(other.address, "ipfs://Qm1", "SER-001")
    ).to.be.revertedWithCustomError(contract, "OwnableUnauthorizedAccount");
  });

  it("emits Minted event with correct args", async () => {
    await expect(contract.mint(owner.address, "ipfs://Qm123", "SER-001"))
      .to.emit(contract, "Minted")
      .withArgs(1, "SER-001", owner.address);
  });

  it("starts tokenId at 1", async () => {
    await contract.mint(owner.address, "ipfs://Qm1", "SER-001");
    expect(await contract.ownerOf(1)).to.exist;
    await expect(contract.ownerOf(0)).to.be.reverted;
  });
});
```

- [ ] **Step 2: Run tests — expect compile error (contract doesn't exist yet)**

```bash
npx hardhat test
```

Expected: error about missing contract `SculptureNFT`.

- [ ] **Step 3: Create `contracts/SculptureNFT.sol`**

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract SculptureNFT is ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;
    mapping(string => bool) private _usedSerials;

    event Minted(uint256 indexed tokenId, string serialNumber, address indexed to);

    constructor() ERC721("SculptureNFT", "SCNFT") Ownable(msg.sender) {
        _nextTokenId = 1;
    }

    function mint(
        address to,
        string calldata uri,
        string calldata serialNumber
    ) external onlyOwner {
        require(!_usedSerials[serialNumber], "Serial number already used");

        uint256 tokenId = _nextTokenId;
        _nextTokenId++;

        _usedSerials[serialNumber] = true;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);

        emit Minted(tokenId, serialNumber, to);
    }
}
```

- [ ] **Step 4: Compile to generate typechain types**

```bash
npx hardhat compile
```

Expected: `Compiled 1 Solidity file successfully`.

- [ ] **Step 5: Run tests — all must pass**

```bash
npx hardhat test
```

Expected:
```
SculptureNFT
  ✔ mints a token with correct tokenURI
  ✔ assigns token to the specified address
  ✔ increments tokenId on each mint
  ✔ rejects duplicate serial numbers
  ✔ restricts mint to owner
  ✔ emits Minted event with correct args
  ✔ starts tokenId at 1

7 passing
```

- [ ] **Step 6: Commit**

```bash
git add contracts/SculptureNFT.sol test/SculptureNFT.test.ts artifacts/ typechain-types/
git commit -m "feat: SculptureNFT ERC-721 contract with tests"
```

---

## Task 3: Deploy script

**Files:**
- Create: `scripts/deploy.ts`

- [ ] **Step 1: Create `scripts/deploy.ts`**

```typescript
import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const Factory = await ethers.getContractFactory("SculptureNFT");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`SculptureNFT deployed to: ${address}`);

  // Write contract address to frontend/.env
  const envPath = path.join(__dirname, "../frontend/.env");
  fs.writeFileSync(envPath, `VITE_CONTRACT_ADDRESS=${address}\n`);
  console.log(`Contract address written to frontend/.env`);

  // Copy only the abi array (not the full artifact) to frontend
  const artifactPath = path.join(
    __dirname,
    "../artifacts/contracts/SculptureNFT.sol/SculptureNFT.json"
  );
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  const abiDestPath = path.join(
    __dirname,
    "../frontend/src/contracts/SculptureNFT.json"
  );
  fs.mkdirSync(path.dirname(abiDestPath), { recursive: true });
  fs.writeFileSync(abiDestPath, JSON.stringify(artifact.abi, null, 2));
  console.log(`ABI written to frontend/src/contracts/SculptureNFT.json`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

- [ ] **Step 2: Test deploy against local node**

> **Note:** The `frontend/` directory must exist before running this step. If Task 4 has not been completed yet, create the directory first:
> ```bash
> mkdir -p frontend/src/contracts
> ```

In terminal 1:
```bash
npx hardhat node
```

In terminal 2:
```bash
npx hardhat run scripts/deploy.ts --network localhost
```

Expected output:
```
SculptureNFT deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
Contract address written to frontend/.env
ABI written to frontend/src/contracts/SculptureNFT.json
```

Also verify that `frontend/.env` was created with `VITE_CONTRACT_ADDRESS=0x...` and `frontend/src/contracts/SculptureNFT.json` contains an array (starts with `[`).

- [ ] **Step 3: Commit**

```bash
git add scripts/deploy.ts
git commit -m "feat: deploy script writes address and ABI to frontend"
```

---

## Task 4: Frontend scaffold

**Files:**
- Create: `frontend/` — Vite + React + TypeScript project
- Create: `frontend/src/types.d.ts`

- [ ] **Step 1: Create Vite project inside frontend/**

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
```

- [ ] **Step 2: Install ethers.js, vitest, and testing libraries**

```bash
npm install ethers
npm install --save-dev vitest @vitest/ui jsdom @testing-library/react @testing-library/user-event @types/react @types/react-dom
```

- [ ] **Step 3: Configure Vitest in `frontend/vite.config.ts`**

Replace the contents of `frontend/vite.config.ts`:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
  },
});
```

- [ ] **Step 4: Add test script to `frontend/package.json`**

In the `"scripts"` section, add:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Create `frontend/src/types.d.ts` — window.ethereum type**

```typescript
interface Window {
  ethereum?: {
    request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    on: (event: string, handler: (...args: unknown[]) => void) => void;
    removeListener: (event: string, handler: (...args: unknown[]) => void) => void;
  };
}
```

- [ ] **Step 6: Verify frontend starts**

```bash
cd frontend
npm run dev
```

Expected: Vite dev server at `http://localhost:5173` with default React page.

- [ ] **Step 7: Commit**

```bash
cd ..
git add frontend/
git commit -m "chore: frontend scaffold with Vite + React + TypeScript + Vitest"
```

---

## Task 5: IPFS library — ipfs.ts

**Files:**
- Create: `frontend/src/lib/ipfs.ts`
- Create: `frontend/src/lib/ipfs.test.ts`

- [ ] **Step 1: Write the failing tests first**

Create `frontend/src/lib/ipfs.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests — expect failures (ipfs.ts doesn't exist yet)**

```bash
cd frontend
npm test
```

Expected: `Cannot find module './ipfs'` errors.

- [ ] **Step 3: Create `frontend/src/lib/ipfs.ts`**

```typescript
const KUBO_API = "http://localhost:5001";

export async function uploadFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${KUBO_API}/api/v0/add`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`IPFS upload failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.Hash;
}

export interface SculptureMetadata {
  name: string;
  description: string;
  imageCID: string;
  artist: string;
  serialNumber: string;
}

export async function uploadMetadata(metadata: SculptureMetadata): Promise<string> {
  const json = {
    name: metadata.name,
    description: metadata.description,
    image: `http://localhost:8080/ipfs/${metadata.imageCID}`,
    attributes: [
      { trait_type: "Artist", value: metadata.artist },
      { trait_type: "Serial Number", value: metadata.serialNumber },
    ],
  };

  const blob = new Blob([JSON.stringify(json)], { type: "application/json" });
  const file = new File([blob], "metadata.json");
  return uploadFile(file);
}
```

- [ ] **Step 4: Run tests — all must pass**

```bash
npm test
```

Expected:
```
✓ uploadFile > returns the CID from IPFS on success
✓ uploadFile > calls the Kubo API endpoint with POST
✓ uploadFile > throws when Kubo returns a non-ok response
✓ uploadFile > throws when Kubo is unreachable (network error)
✓ uploadMetadata > returns a CID for the uploaded metadata JSON
✓ uploadMetadata > writes image field as gateway URL (not ipfs://)
✓ uploadMetadata > includes artist and serialNumber in attributes array

7 tests passed
```

- [ ] **Step 5: Commit**

```bash
cd ..
git add frontend/src/lib/ipfs.ts frontend/src/lib/ipfs.test.ts
git commit -m "feat: IPFS upload library with tests"
```

---

## Task 6: Contract library — contract.ts

**Files:**
- Create: `frontend/src/lib/contract.ts`

Note: `contract.ts` is a thin wrapper around `window.ethereum` and ethers.js. Unit testing requires extensive browser API mocking with limited value. It is verified in Task 8 (end-to-end manual test).

- [ ] **Step 1: Create `frontend/src/lib/contract.ts`**

```typescript
import { BrowserProvider, Contract } from "ethers";
import ABI from "../contracts/SculptureNFT.json";

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS as string;
const HARDHAT_CHAIN_ID = 31337n;

export async function connectWallet(): Promise<string> {
  if (!window.ethereum) {
    throw new Error("MetaMask não instalado");
  }

  const accounts = (await window.ethereum.request({
    method: "eth_requestAccounts",
  })) as string[];

  const provider = new BrowserProvider(window.ethereum);
  const network = await provider.getNetwork();

  if (network.chainId !== HARDHAT_CHAIN_ID) {
    throw new Error(
      "Rede incorreta. Conecte o MetaMask à rede Hardhat (Chain ID 31337)"
    );
  }

  return accounts[0];
}

export async function mintNFT(
  toAddress: string,
  tokenURI: string,
  serialNumber: string
): Promise<number> {
  const provider = new BrowserProvider(window.ethereum!);
  const signer = await provider.getSigner();
  const contract = new Contract(CONTRACT_ADDRESS, ABI, signer);

  const tx = await contract.mint(toAddress, tokenURI, serialNumber);
  const receipt = await tx.wait();

  const event = receipt.logs
    .map((log: unknown) => {
      try {
        return contract.interface.parseLog(log as Parameters<typeof contract.interface.parseLog>[0]);
      } catch {
        return null;
      }
    })
    .find((e: { name?: string } | null) => e?.name === "Minted");

  if (!event) throw new Error("Evento Minted não encontrado no recibo");

  return Number(event.args.tokenId);
}
```

- [ ] **Step 2: Verify TypeScript compiles without errors**

If the deploy script has not been run yet (Task 3), create a placeholder ABI file:
```bash
mkdir -p frontend/src/contracts
echo "[]" > frontend/src/contracts/SculptureNFT.json
```

Then verify:
```bash
cd frontend
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
cd ..
git add frontend/src/lib/contract.ts
git commit -m "feat: contract library for MetaMask connection and mint"
```

---

## Task 7: MintForm component and App.tsx

**Files:**
- Create: `frontend/src/components/MintForm.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/components/MintForm.tsx`**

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
    setPhotoPreviewUrl(URL.createObjectURL(file));
    imageCIDRef.current = null; // reset cached CID when a new file is selected
  };

  const classifyError = (e: unknown): string => {
    const msg = (e as { reason?: string; message?: string })?.reason ??
      (e as { message?: string })?.message ?? "Erro desconhecido";
    if (msg.includes("Serial number already used")) return "Número de série já utilizado.";
    if (msg.includes("user rejected")) return "Transação cancelada.";
    if (msg.includes("OwnableUnauthorizedAccount"))
      return "Use a conta do deployer (account[0] do Hardhat).";
    if (msg.includes("IPFS upload failed") || msg.includes("Failed to fetch"))
      return "Falha no upload IPFS. Verifique se o Kubo está rodando.";
    return msg;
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
    setPhotoPreviewUrl(null);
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
```

- [ ] **Step 2: Replace `frontend/src/App.tsx`**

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
      window.ethereum!.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum!.removeListener("chainChanged", handleChainChanged);
    };
  }, []);

  return (
    <main style={{ fontFamily: "sans-serif", maxWidth: 600, margin: "40px auto", padding: "0 20px" }}>
      <h1>NFT de Escultura</h1>

      {error && (
        <p style={{ color: "red", background: "#fff0f0", padding: 12, borderRadius: 4 }}>
          {error}
        </p>
      )}

      {!account ? (
        <div>
          <p>Conecte sua carteira MetaMask (conta do deployer — account[0] do Hardhat) para emitir NFTs.</p>
          <button onClick={handleConnect}>Conectar carteira</button>
        </div>
      ) : (
        <div>
          <p style={{ color: "#666", fontSize: 14 }}>
            Conectado: <code>{account}</code>
          </p>
          <MintForm account={account} />
        </div>
      )}
    </main>
  );
}
```

- [ ] **Step 3: Remove default Vite boilerplate files**

Delete the files that came with the Vite template and are no longer needed:
```bash
rm frontend/src/App.css frontend/src/index.css frontend/src/assets/react.svg
```

Update `frontend/src/main.tsx` to remove the CSS import:
```typescript
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

Update `frontend/index.html` to remove the Vite favicon link if present (optional cleanup).

- [ ] **Step 4: Type-check the frontend**

```bash
cd frontend
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Run all frontend tests**

```bash
npm test
```

Expected: all 7 ipfs.ts tests still pass.

- [ ] **Step 6: Write MintForm retry test**

Create `frontend/src/components/MintForm.test.tsx`:

```typescript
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
```

- [ ] **Step 7: Run all frontend tests — all must pass**

```bash
cd frontend
npm test
```

Expected:
```
✓ uploadFile > ...  (7 tests)
✓ MintForm retry behavior > does not re-upload the image when retrying...
✓ MintForm retry behavior > normalizes serial number to uppercase before mint

9 tests passed
```

- [ ] **Step 8: Commit**

```bash
cd ..
git add frontend/src/components/MintForm.tsx frontend/src/App.tsx frontend/src/main.tsx frontend/src/components/MintForm.test.tsx
git commit -m "feat: MintForm component and App with MetaMask connection"
```

---

## Task 8: End-to-end manual test

This task verifies the complete flow from local Ethereum node to MetaMask to IPFS.

**Prerequisites (install if not already installed):**
- [Kubo (go-ipfs)](https://docs.ipfs.tech/install/command-line/) — `ipfs` CLI
- [MetaMask](https://metamask.io) browser extension
- Node.js 18+

- [ ] **Step 1: Configure Kubo CORS (one time only)**

**Git Bash / WSL / macOS / Linux:**
```bash
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Origin '["http://localhost:5173"]'
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Methods '["PUT","POST","GET"]'
```

**Windows PowerShell:**
```powershell
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Origin '[\"http://localhost:5173\"]'
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Methods '[\"PUT\",\"POST\",\"GET\"]'
```

**Windows CMD:**
```cmd
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Origin "[""http://localhost:5173""]"
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Methods "[""PUT"",""POST"",""GET""]"
```

- [ ] **Step 2: Start Kubo**

```bash
ipfs daemon
```

Expected: `Daemon is ready` in the output.

- [ ] **Step 3: Start Hardhat node (new terminal)**

```bash
npx hardhat node
```

Expected: 20 test accounts with private keys listed. Copy the private key of **Account #0**.

- [ ] **Step 4: Deploy the contract (new terminal)**

```bash
npx hardhat run scripts/deploy.ts --network localhost
```

Expected:
```
SculptureNFT deployed to: 0x5FbDB2315678...
Contract address written to frontend/.env
ABI written to frontend/src/contracts/SculptureNFT.json
```

- [ ] **Step 5: Configure MetaMask**

1. MetaMask → Settings → Networks → Add Network manually:
   - Name: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency Symbol: `ETH`
2. MetaMask → Import Account → paste the **Account #0 private key** from Step 3

- [ ] **Step 6: Start the frontend (new terminal)**

```bash
cd frontend
npm run dev
```

Expected: `http://localhost:5173` opens in browser.

- [ ] **Step 7: Test the mint flow**

1. Open `http://localhost:5173`
2. Click **Conectar carteira** → MetaMask popup → confirm
3. Fill the form:
   - Nome: `Escultura Teste`
   - Descrição: `Primeira escultura NFT`
   - Artista: `João Silva`
   - Número de série: `SER-001`
   - Foto: any local JPEG/PNG image
4. Click **Emitir NFT**
5. Observe the step labels: uploading image → uploading metadata → awaiting MetaMask
6. Confirm in MetaMask popup
7. Expected result: `NFT emitido com sucesso! Token ID: 1`

- [ ] **Step 8: Test error cases**

**Duplicate serial:**
- Try minting again with the same serial number `SER-001`
- Expected: `Número de série já utilizado.`

**Retry after metadata failure (simulated):**
- Stop `ipfs daemon` mid-flow after image upload
- Expected: error message mentioning Kubo not running; image CID is retained; restart Kubo and retry

- [ ] **Step 9: Import NFT in MetaMask**

1. MetaMask → NFTs tab → Import NFT
2. Contract address: value from `frontend/.env` (`VITE_CONTRACT_ADDRESS`)
3. Token ID: `1`
4. Expected: NFT appears in MetaMask (image may not display — known local gateway limitation)

- [ ] **Step 10: Final commit**

```bash
cd ..
git add .
git commit -m "docs: add end-to-end test instructions and final cleanup"
```

---

## Quick Reference — Daily startup commands

```bash
# Terminal 1
ipfs daemon

# Terminal 2
npx hardhat node

# Terminal 3 (first time only, or after node restart)
npx hardhat run scripts/deploy.ts --network localhost

# Terminal 4
cd frontend && npm run dev
```
