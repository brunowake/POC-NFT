# Frontend Styling — Documento de Design

**Data:** 2026-03-19
**Status:** Aprovado

---

## Visão Geral

Adicionar estilo visual ao frontend existente da aplicação de NFT de esculturas. O objetivo é uma interface escura, simples e funcional no estilo crypto/web3, implementada com Tailwind CSS v3.3+. Nenhuma lógica de negócio é alterada.

---

## Stack

| Componente | Tecnologia |
|---|---|
| CSS framework | Tailwind CSS **>= 3.3** (necessário para `gray-950`) |
| Instalação | `tailwindcss@latest`, `postcss`, `autoprefixer` via npm |
| Configuração | `tailwind.config.js` + `postcss.config.js` na raiz de `frontend/` |

---

## Paleta de Cores

| Papel | Classe Tailwind |
|---|---|
| Fundo da página | `bg-gray-950` |
| Superfície (card do form) | `bg-gray-800` |
| Texto principal | `text-gray-100` |
| Texto secundário | `text-gray-400` |
| Destaque / botão primário | `bg-violet-600` (hover: `bg-violet-700`) |
| Foco de input | `focus:ring-violet-500` |
| Erro | `text-red-400` |
| Fundo do erro (App.tsx) | `bg-red-950` |
| Sucesso | `text-green-400` |
| Botão desabilitado | `bg-gray-600 cursor-not-allowed` |

---

## Layout

- Página: fundo `bg-gray-950`, altura mínima de tela cheia (`min-h-screen`)
- Conteúdo centralizado horizontalmente, `max-w-lg`, padding lateral
- Header: título "NFT de Escultura" em fonte grande, `text-gray-100`
- Form em card: `bg-gray-800`, bordas arredondadas (`rounded-xl`), padding interno, borda sutil (`border border-gray-700`)

---

## Componentes

### Inputs e Textarea
- Fundo: `bg-gray-700`
- Borda: `border border-gray-600`
- Texto: `text-gray-100`
- Placeholder: `placeholder-gray-400`
- Foco: `focus:outline-none focus:ring-2 focus:ring-violet-500`
- Desabilitado: `disabled:opacity-50`
- Largura: `w-full`
- Padding: `px-3 py-2`
- Border radius: `rounded-lg`

### Input type="file"
- Deixado com aparência nativa do browser (sem estilização customizada)
- Aplicar apenas: `disabled:opacity-50` quando desabilitado

### Labels
- `text-gray-300 text-sm font-medium mb-1 block`

### Botão primário (Emitir NFT / Conectar carteira)
- Normal: `bg-violet-600 hover:bg-violet-700 text-white font-semibold py-2 px-4 rounded-lg w-full transition-colors`
- Desabilitado: `disabled:bg-gray-600 disabled:cursor-not-allowed`

### Mensagem de erro
- `text-red-400 text-sm`

### Bloco de erro em App.tsx
- `text-red-400 bg-red-950 px-4 py-3 rounded-lg`

### Mensagem de progresso (step label)
- `text-gray-400 text-sm`

### Tela de sucesso
- Token ID em destaque: `text-green-400 font-bold`
- Botão "Emitir outro NFT": mesma classe do botão primário

### Endereço conectado
- `text-gray-400 text-xs font-mono`

### Preview da foto
- `rounded-lg mt-2 max-w-xs border border-gray-600`

---

## Arquivos Alterados

| Arquivo | Mudança |
|---|---|
| `frontend/package.json` | Adicionar `tailwindcss@latest`, `postcss`, `autoprefixer` como devDependencies |
| `frontend/tailwind.config.js` | Criar — content paths para `src/**/*.{ts,tsx}` |
| `frontend/postcss.config.js` | Criar — plugins tailwindcss + autoprefixer |
| `frontend/src/index.css` | Criar — contém **apenas** as três diretivas: `@tailwind base;`, `@tailwind components;`, `@tailwind utilities;` |
| `frontend/src/main.tsx` | Adicionar `import './index.css'` |
| `frontend/src/App.tsx` | Substituir `style={{}}` por classes Tailwind |
| `frontend/src/components/MintForm.tsx` | Substituir `style={{}}` por classes Tailwind |

**Sem alterações em:** `ipfs.ts`, `contract.ts`, `types.d.ts`, arquivos de teste, contrato Solidity, scripts Hardhat.

---

## Restrições

- Nenhuma lógica de negócio alterada
- Nenhum componente novo criado
- Testes existentes não são afetados (testam comportamento, não estilo)
- Sem dependências além do Tailwind e seus plugins obrigatórios (postcss, autoprefixer)
