# NFT de Escultura — Documento de Design

**Data:** 2026-03-19
**Status:** Em Revisão

---

## Visão Geral

Aplicação local para emissão de NFTs únicos atrelados a esculturas físicas. Roda inteiramente na máquina do usuário, sem dependência de gateways externos. Cada NFT representa uma escultura única e carrega seus metadados de forma imutável enquanto o node local estiver ativo — por ser uma rede de desenvolvimento local (Hardhat), o estado não é persistido entre reinicializações do node.

---

## Stack Tecnológica

| Componente | Tecnologia |
|---|---|
| Blockchain local | Hardhat node (EVM, porta 8545) |
| Smart contract | Solidity + OpenZeppelin ERC-721 |
| Scripts de deploy | TypeScript + Hardhat |
| Armazenamento de arquivos | Kubo (go-ipfs) local — porta 5001 (API), 8080 (gateway) |
| Frontend | React + Vite + TypeScript |
| Integração blockchain | ethers.js |
| Carteira | MetaMask (browser extension) |

---

## Arquitetura

```
┌─────────────────────────────────────────────────────┐
│                   Máquina local                      │
│                                                      │
│  ┌──────────────┐    ┌───────────────────────────┐  │
│  │  Hardhat     │    │  Kubo (IPFS local)        │  │
│  │  (node EVM)  │    │  porta 5001 (API)          │  │
│  │  porta 8545  │    │  porta 8080 (gateway)      │  │
│  └──────┬───────┘    └──────────┬────────────────┘  │
│         │                       │                    │
│  ┌──────▼───────────────────────▼────────────────┐  │
│  │           Frontend (Vite + React)              │  │
│  │           porta 5173                           │  │
│  │                                                │  │
│  │  1. Upload foto → IPFS → recebe CID            │  │
│  │  2. Monta JSON de metadados → IPFS → CID       │  │
│  │  3. Chama contrato mint(to, uri, serialNumber) │  │
│  └────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## Estrutura de Arquivos

```
nft/
├── contracts/
│   └── SculptureNFT.sol          # Contrato ERC-721
├── scripts/
│   └── deploy.ts                 # Deploy + salva endereço e ABI no frontend
├── hardhat.config.ts
├── package.json
└── frontend/
    ├── .env                      # VITE_CONTRACT_ADDRESS gerado pelo deploy.ts
    ├── src/
    │   ├── App.tsx
    │   ├── components/
    │   │   └── MintForm.tsx      # Formulário de mint
    │   ├── lib/
    │   │   ├── ipfs.ts           # Upload para Kubo local
    │   │   └── contract.ts       # Interação com contrato via ethers.js
    │   └── contracts/
    │       └── SculptureNFT.json # ABI copiado pelo deploy.ts
    ├── index.html
    └── vite.config.ts
```

---

## Smart Contract — SculptureNFT.sol

- Herda `ERC721URIStorage` e `Ownable` (OpenZeppelin)
  - `Ownable`: o endereço que faz o deploy torna-se o único dono autorizado a chamar `mint()`; a propriedade pode ser transferida a um único novo endereço no futuro se necessário
- `tokenId` auto-incremental via variável de estado `uint256 private _nextTokenId` (iniciando em 1), incrementada a cada mint — compatível com OpenZeppelin v5 (que removeu o utilitário `Counters`)
- `serialNumber` único on-chain: `mapping(string => bool) private _usedSerials` — o contrato rejeita mints com número de série já registrado
- Função `mint(address to, string calldata uri, string calldata serialNumber)` restrita ao dono (`onlyOwner`)
  - `to`: endereço que receberá o NFT — pode ser o próprio deployer ou qualquer outro endereço (ex: carteira de um colecionador); não precisa ser igual a `msg.sender`
  - `uri`: URI do metadata IPFS gravado no token via `_setTokenURI()`
  - `serialNumber`: número de série validado contra `_usedSerials` e emitido no evento
- `tokenURI` imutável após o mint (sem função de update)
- Emite evento `Minted(uint256 indexed tokenId, string serialNumber, address indexed to)`

### Ciclo de vida do contrato

1. **Deploy:** executado uma única vez via `scripts/deploy.ts`
2. **Endereço gerado:** o script escreve `VITE_CONTRACT_ADDRESS=0x...` em `frontend/.env` e extrai **apenas o array `abi`** do artefato Hardhat (`artifacts/contracts/SculptureNFT.sol/SculptureNFT.json`), salvando-o como `frontend/src/contracts/SculptureNFT.json` — não o artefato completo, pois ethers.js v6 espera um array de ABI, não o objeto completo do Hardhat
3. **Re-deploy e persistência:** o Hardhat node local **não persiste estado entre reinicializações** — ao reiniciar o node, todos os tokens mintados são apagados permanentemente. "Imutável" no contexto deste projeto significa que um token não pode ser alterado enquanto a rede estiver ativa, não que sobreviva ao reinício do node. Para um ambiente de desenvolvimento local isso é aceitável. Se re-deploy for executado com o node ativo, o novo contrato coexiste com o anterior no mesmo estado de chain; sobrescreve apenas `frontend/.env` e o ABI copiado.
4. **Mints subsequentes:** todos os NFTs de esculturas usam o mesmo contrato deployado

---

## Metadados do NFT

Formato JSON com campos padrão ERC-721 (`name`, `description`, `image`) e campos customizados em `attributes` (convenção EIP-721/OpenSea), armazenado no IPFS:

```json
{
  "name": "Nome da escultura",
  "description": "Descrição da escultura",
  "image": "http://localhost:8080/ipfs/<CID da foto>",
  "attributes": [
    { "trait_type": "Artist", "value": "Nome do artista" },
    { "trait_type": "Serial Number", "value": "SER-001" }
  ]
}
```

**Nota sobre o campo `image`:** browsers não resolvem URIs `ipfs://` nativamente. O frontend grava o campo `image` como URL do gateway Kubo local (`http://localhost:8080/ipfs/<CID>`). O preview da foto no frontend deve usar uma tag `<img src="...">` diretamente — não `fetch()` — pois tags `<img>` apontando para `localhost:8080` não precisam de configuração CORS adicional, enquanto `fetch()` exigiria headers CORS no gateway.

**Limitação com MetaMask:** ao importar o NFT no MetaMask (seção "Visualizar NFT"), a imagem pode não aparecer porque o MetaMask resolve `tokenURI` via seu próprio cliente IPFS ou gateway público, que não tem acesso ao `localhost:8080` local. Isso é uma limitação conhecida do ambiente local e não afeta a validade do token on-chain. A imagem será exibível corretamente na interface web da própria aplicação.

Os campos `artist` e `serialNumber` estão em `attributes` para compatibilidade com a convenção padrão de extensões do ERC-721. O `serialNumber` também é gravado on-chain via evento `Minted`.

### Armazenamento IPFS

- Foto da escultura → upload para Kubo local (API porta 5001) → gera `imageCID`
- `ipfs.ts` constrói o objeto de metadados com o campo `"image": "http://localhost:8080/ipfs/<imageCID>"` (URL do gateway local, não `ipfs://`) — isso é intencional para garantir exibição via `<img>` no browser da aplicação
- JSON de metadados → upload para Kubo local → gera `metadataCID`
- `tokenURI` gravado on-chain: `ipfs://<metadataCID>`

---

## Fluxo de Mint

1. Usuário conecta MetaMask com a conta do deployer (account[0] do Hardhat) à rede local
2. Preenche o formulário com os dados da escultura
3. Frontend valida os campos obrigatórios e normaliza o número de série (trim de espaços + uppercase)
4. Upload da foto para IPFS local → obtém `imageCID`
5. Montagem do JSON de metadados → upload para IPFS → obtém `metadataCID`
   - Em caso de falha neste passo: frontend exibe erro e permite ao usuário tentar novamente a partir do passo 5, reutilizando o `imageCID` já obtido (sem re-upload da foto)
6. Frontend chama `mint(endereço MetaMask, "ipfs://<metadataCID>", serialNumber)` via ethers.js
7. MetaMask exibe popup de confirmação
8. Usuário confirma → transação enviada ao Hardhat node
9. NFT mintado — frontend exibe `tokenId` gerado

---

## Formulário

| Campo | Tipo | Validação |
|---|---|---|
| Nome da escultura | Texto | Obrigatório |
| Descrição | Textarea | Obrigatório |
| Artista | Texto | Obrigatório |
| Número de série | Texto | Obrigatório; normalizado (trim + uppercase) antes do envio; case-sensitive no contrato após normalização |
| Foto | File input | Obrigatório; accept: image/jpeg, image/png, image/webp; max 10 MB |

---

## Tratamento de Erros

| Situação | Comportamento |
|---|---|
| MetaMask não conectado | Exibe botão "Conectar carteira" antes do formulário |
| Rede errada no MetaMask | Aviso: "Conecte à rede Hardhat (localhost:8545)" |
| Conta MetaMask não é o deployer | Transação revertida com "OwnableUnauthorizedAccount"; exibe "Use a conta do deployer (account[0] do Hardhat)" |
| Kubo não está rodando | Mensagem de erro no passo de upload da foto |
| Falha no upload do JSON de metadados | Mensagem de erro; frontend retém o CID da imagem e permite retry a partir do passo 5 |
| Upload IPFS ok mas transação falha/rejeitada | Dados IPFS orphanados são aceitáveis (contexto local); nenhum cleanup necessário |
| Número de série já registrado | Contrato rejeita a transação; frontend exibe "Número de série já utilizado" |
| Usuário rejeita no MetaMask | Mensagem: "Transação cancelada" |
| Campo obrigatório vazio | Validação inline no formulário |
| Usuário troca de conta ou rede no MetaMask | Frontend escuta `accountsChanged` e `chainChanged`; exibe aviso e requer reload da página (estado do formulário é descartado) |

---

## Comandos de Operação

```bash
# 1. Configurar Kubo para aceitar requisições do frontend (executar uma vez)
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Origin '["http://localhost:5173"]'
ipfs config --json API.HTTPHeaders.Access-Control-Allow-Methods '["PUT","POST","GET"]'

# 2. Iniciar nó IPFS local
ipfs daemon

# 3. Iniciar rede Ethereum local (em outro terminal)
npx hardhat node

# 4. Deploy do contrato (em outro terminal)
npx hardhat run scripts/deploy.ts --network localhost

# 5. Iniciar frontend
cd frontend && npm run dev
```

> **Nota CORS:** a configuração do passo 1 permite apenas `http://localhost:5173`. Se o Vite usar outra porta (ex: 5174 por conflito), repita o passo 1 com a porta correta antes de subir o frontend.

### Configuração inicial do MetaMask (uma vez)

1. Abrir MetaMask → Redes → Adicionar rede manualmente
   - Nome: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Símbolo: `ETH`
2. Importar a **primeira conta** exibida por `npx hardhat node` (account[0]) — essa é a conta do deployer e a única autorizada a chamar `mint()`

### Visualizar NFT no MetaMask após mint

1. MetaMask → NFTs → Importar NFT
2. Informar endereço do contrato (em `frontend/.env`) e o `tokenId` exibido pelo frontend

---

## Decisões de Design

| Decisão | Escolha | Motivo |
|---|---|---|
| Blockchain | Ethereum (Hardhat local) | Ecossistema maduro, ERC-721 estabelecido |
| tokenURI | Imutável | Garante autenticidade permanente do registro |
| Armazenamento | IPFS local (Kubo) | Sem dependência externa |
| Assinatura | MetaMask (account[0]) | Controle total pelo deployer, NFT direto na carteira |
| Campos customizados | `attributes` array | Compatibilidade com convenção ERC-721/OpenSea |
| serialNumber on-chain | Evento `Minted` + mapping de unicidade | Busca na blockchain + prevenção de duplicatas |
| Campo `image` no metadata | URL gateway local | Browsers não resolvem `ipfs://` nativamente |
| Ownable | OpenZeppelin `Ownable` | Restringe mint() ao deployer; transferível a um único novo endereço se necessário |
| Normalização do serial | trim + uppercase | Previne duplicatas por diferença de case/espaços |
