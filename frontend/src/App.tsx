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
