// scripts/deploy.js
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { network } from "hardhat";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const { ethers } = await network.connect();

  const [deployer, borrower, lender] = await ethers.getSigners();

  console.log("Deploying with:", deployer.address);
  const bal = await ethers.provider.getBalance(deployer.address);
  console.log("Balance:", ethers.formatEther(bal), "ETH");

  // 1) Deploy TokenNFT (ERC-721)
  const TokenNFT = await ethers.getContractFactory("TokenNFT");
  const tokenNft = await TokenNFT.deploy();
  await tokenNft.waitForDeployment();
  const tokenNftAddress = await tokenNft.getAddress();
  console.log("TokenNFT deployed:", tokenNftAddress);

  // 2) Deploy LendingPlatform
  const LendingPlatform = await ethers.getContractFactory("LendingPlatform");
  const lending = await LendingPlatform.deploy(tokenNftAddress);
  await lending.waitForDeployment();
  const lendingAddress = await lending.getAddress();
  console.log("LendingPlatform deployed:", lendingAddress);

  // 3) Mint a few demo NFTs
  if (borrower) {
    const tx1 = await tokenNft.connect(borrower).mint();
    await tx1.wait();
    const tx2 = await tokenNft.connect(borrower).mint();
    await tx2.wait();
    console.log("Minted 2 NFTs to borrower:", borrower.address);
  }
  if (lender) {
    const tx3 = await tokenNft.connect(lender).mint();
    await tx3.wait();
    console.log("Minted 1 NFT to lender:", lender.address);
  }

  // 4) Write addresses + ABIs for frontend
  const contractsDir = path.join(__dirname, "..", "frontend", "src", "contracts");
  if (!fs.existsSync(contractsDir)) fs.mkdirSync(contractsDir, { recursive: true });

  fs.writeFileSync(
    path.join(contractsDir, "contract-address.json"),
    JSON.stringify(
      {
        LendingPlatform: lendingAddress,
        TokenNFT: tokenNftAddress,
      },
      null,
      2
    )
  );

  const contractNames = ["LendingPlatform", "TokenNFT"];
  for (const name of contractNames) {
    const factory = await ethers.getContractFactory(name);
    const abiJson = factory.interface.formatJson();
    fs.writeFileSync(path.join(contractsDir, `${name}.abi.json`), abiJson);
  }

  console.log("Frontend contract files written to:", contractsDir);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
