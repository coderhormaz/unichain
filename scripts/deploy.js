require('dotenv').config();
const { ethers } = require('hardhat');

async function main() {
  console.log('🚀 Deploying CertificateNFT to Sepolia testnet...\n');

  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log('📍 Deploying with account:', deployer.address);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log('💰 Account balance:', ethers.formatEther(balance), 'ETH\n');

  if (balance === 0n) {
    console.error('❌ ERROR: Deployer account has no ETH!');
    console.log('💡 Get Sepolia test ETH from: https://sepoliafaucet.com/');
    process.exit(1);
  }

  // Deploy the contract
  console.log('📝 Deploying CertificateNFT contract...');
  const CertificateNFT = await ethers.getContractFactory('CertificateNFT');
  const certificate = await CertificateNFT.deploy();
  
  await certificate.waitForDeployment();
  const contractAddress = await certificate.getAddress();

  console.log('\n✅ CertificateNFT deployed successfully!');
  console.log('📍 Contract Address:', contractAddress);
  console.log('🔗 View on Etherscan:', `https://sepolia.etherscan.io/address/${contractAddress}`);
  
  // Verify deployment
  console.log('\n🔍 Verifying deployment...');
  const name = await certificate.name();
  const symbol = await certificate.symbol();
  const owner = await certificate.owner();
  const totalSupply = await certificate.totalSupply();
  
  console.log('   Name:', name);
  console.log('   Symbol:', symbol);
  console.log('   Owner:', owner);
  console.log('   Total Supply:', totalSupply.toString());

  console.log('\n📋 Next steps:');
  console.log('1. Update .env file with:');
  console.log(`   NEXT_PUBLIC_CONTRACT_ADDRESS=${contractAddress}`);
  console.log('\n2. Verify contract on Etherscan (optional):');
  console.log(`   npx hardhat verify --network sepolia ${contractAddress}`);
  console.log('\n3. Test minting a certificate!');

  // Save deployment info
  const fs = require('fs');
  const deploymentInfo = {
    contractAddress,
    network: 'sepolia',
    chainId: 11155111,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    name,
    symbol,
    blockExplorer: `https://sepolia.etherscan.io/address/${contractAddress}`
  };
  
  fs.writeFileSync(
    'deployment-info.json',
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log('\n💾 Deployment info saved to deployment-info.json');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n❌ Deployment failed:', error);
    process.exit(1);
  });
