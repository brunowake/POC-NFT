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
