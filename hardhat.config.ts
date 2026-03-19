import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";

const config: HardhatUserConfig = {
  solidity: {
    // OpenZeppelin v5 requires ^0.8.24 (uses the mcopy opcode introduced in EVM Cancun).
    // Hardhat 2.22+ supports the Cancun EVM target natively.
    version: "0.8.24",
    settings: {
      evmVersion: "cancun",
    },
  },
  networks: {
    localhost: {
      url: "http://127.0.0.1:8545",
    },
  },
};

export default config;
