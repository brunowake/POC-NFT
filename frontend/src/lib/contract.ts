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
  if (!window.ethereum) {
    throw new Error("MetaMask não instalado");
  }
  const provider = new BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const contract = new Contract(CONTRACT_ADDRESS, ABI, signer);

  const tx = await contract.mint(toAddress, tokenURI, serialNumber);
  const receipt = await tx.wait();
  if (!receipt) throw new Error("Transação não confirmada (receipt nulo)");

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
