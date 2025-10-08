const hre = require("hardhat");

async function main() {
  console.log("Deploying EventCertificateNFT contract...");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  // Deploy the contract
  const EventCertificateNFT = await hre.ethers.getContractFactory("EventCertificateNFT");
  const contract = await EventCertificateNFT.deploy();

  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log("EventCertificateNFT deployed to:", contractAddress);
  console.log("\nSave this address to your .env.local file:");
  console.log(`NEXT_PUBLIC_CONTRACT_ADDRESS=${contractAddress}`);

  // Wait for a few block confirmations
  console.log("\nWaiting for block confirmations...");
  await contract.deploymentTransaction().wait(5);

  console.log("\n✅ Contract deployed and verified!");
  console.log("\nNext steps:");
  console.log("1. Update NEXT_PUBLIC_CONTRACT_ADDRESS in .env.local");
  console.log("2. Fund your deployer wallet with ETH for gas");
  console.log("3. Start minting certificates!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
