// Test Degree Contract Connection
const { ethers } = require('ethers');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const CONTRACT_ABI = [
  'function mintDegreeCertificate(address recipient, string memory studentName, string memory degreeProgram, string memory specialization, uint256 graduationYear, string memory gpa, string memory issueDate, string memory metadataURI) public returns (uint256)',
  'function totalSupply() public view returns (uint256)',
  'function owner() public view returns (address)',
];

async function testDegreeContract() {
  try {
    console.log('🔍 Testing Degree Contract Connection...\n');

    // Setup
    const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
    const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);
    const contractAddress = process.env.NEXT_PUBLIC_DEGREE_COLLECTION_ADDRESS;

    console.log('📋 Configuration:');
    console.log(`  RPC URL: ${process.env.NEXT_PUBLIC_RPC_URL}`);
    console.log(`  Wallet Address: ${wallet.address}`);
    console.log(`  Contract Address: ${contractAddress}`);
    console.log(`  Chain ID: ${process.env.NEXT_PUBLIC_CHAIN_ID}\n`);

    // Check network
    const network = await provider.getNetwork();
    console.log('🌐 Network Info:');
    console.log(`  Network Name: ${network.name}`);
    console.log(`  Chain ID: ${network.chainId}\n`);

    // Check wallet balance
    const balance = await provider.getBalance(wallet.address);
    console.log('💰 Wallet Balance:');
    console.log(`  ${ethers.formatEther(balance)} ETH\n`);

    if (balance === 0n) {
      console.log('❌ WARNING: Wallet has zero balance! Cannot pay for gas.\n');
    }

    // Check if contract exists
    const code = await provider.getCode(contractAddress);
    if (code === '0x') {
      console.log('❌ ERROR: No contract found at this address!');
      console.log('   The contract may not be deployed on this network.\n');
      return;
    }
    console.log('✅ Contract code found at address\n');

    // Create contract instance
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, wallet);

    // Check owner
    try {
      const owner = await contract.owner();
      console.log('👤 Contract Owner:');
      console.log(`  ${owner}`);
      console.log(`  Is Wallet Owner? ${owner.toLowerCase() === wallet.address.toLowerCase() ? '✅ YES' : '❌ NO'}\n`);

      if (owner.toLowerCase() !== wallet.address.toLowerCase()) {
        console.log('❌ ERROR: Your wallet is NOT the contract owner!');
        console.log('   You cannot mint certificates with this wallet.\n');
        return;
      }
    } catch (error) {
      console.log('⚠️  Could not check owner (contract might not have owner() function)\n');
    }

    // Check total supply
    try {
      const totalSupply = await contract.totalSupply();
      console.log('📊 Contract Stats:');
      console.log(`  Total Supply: ${totalSupply.toString()}\n`);
    } catch (error) {
      console.log('⚠️  Could not get total supply:', error.message, '\n');
    }

    console.log('✅ All checks passed! Contract is ready for minting.\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.code) {
      console.error('   Error Code:', error.code);
    }
  }
}

testDegreeContract();
