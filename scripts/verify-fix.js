require('dotenv').config();
const { ethers } = require('ethers');

async function verifyFix() {
  console.log('🔍 Verifying Blockchain Minting Fix...\n');

  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
  const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  
  const abi = [
    'function name() view returns (string)',
    'function symbol() view returns (string)',
    'function totalSupply() view returns (uint256)',
    'function owner() view returns (address)',
    'function certificates(uint256) view returns (string studentName, string eventName, string issueDate, uint256 timestamp, bool isValid)'
  ];

  const contract = new ethers.Contract(contractAddress, abi, provider);

  console.log('📜 Contract Information:');
  console.log(`   Address: ${contractAddress}`);
  console.log(`   Explorer: https://sepolia.etherscan.io/address/${contractAddress}\n`);

  const name = await contract.name();
  const symbol = await contract.symbol();
  const totalSupply = await contract.totalSupply();
  const owner = await contract.owner();

  console.log(`   Name: ${name}`);
  console.log(`   Symbol: ${symbol}`);
  console.log(`   Owner: ${owner}`);
  console.log(`   Total Supply: ${totalSupply.toString()}\n`);

  if (totalSupply === 0n) {
    console.log('⚠️  Total Supply is 0');
    console.log('   This means NO certificates have been minted yet.\n');
    console.log('📋 To test the fix:');
    console.log('   1. Make sure dev server is running: npm run dev');
    console.log('   2. Go to: http://localhost:3000/admin/certificates');
    console.log('   3. Upload students');
    console.log('   4. Click "Mint X NFTs"');
    console.log('   5. Run this script again: npm run verify\n');
  } else {
    console.log(`✅ Total Supply: ${totalSupply.toString()} certificates minted!`);
    console.log('\n🎉 SUCCESS! The fix is working!\n');
    
    // Show details of first few certificates
    const numToShow = totalSupply < 5n ? Number(totalSupply) : 5;
    console.log(`📋 Certificate Details (showing first ${numToShow}):\n`);
    
    for (let i = 1; i <= numToShow; i++) {
      try {
        const cert = await contract.certificates(i);
        console.log(`   Token ID ${i}:`);
        console.log(`      Student: ${cert.studentName}`);
        console.log(`      Event: ${cert.eventName}`);
        console.log(`      Issue Date: ${cert.issueDate}`);
        console.log(`      Valid: ${cert.isValid ? '✅' : '❌'}\n`);
      } catch (error) {
        console.log(`   Token ID ${i}: Could not retrieve\n`);
      }
    }

    console.log(`🔗 View all transactions:`);
    console.log(`   https://sepolia.etherscan.io/address/${contractAddress}#events\n`);
  }

  // Check recent blocks for transactions
  console.log('🔍 Checking for recent transactions...');
  const currentBlock = await provider.getBlockNumber();
  console.log(`   Current Block: ${currentBlock}`);
  
  const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);
  const txCount = await provider.getTransactionCount(wallet.address);
  console.log(`   Your Wallet TX Count: ${txCount}\n`);

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  if (totalSupply > 0n) {
    console.log('✅ FIX VERIFIED! Certificates are minting on blockchain!');
  } else {
    console.log('⏳ Ready to test! Mint some certificates to verify the fix.');
  }
}

verifyFix().catch(console.error);
