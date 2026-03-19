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
