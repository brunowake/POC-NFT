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
