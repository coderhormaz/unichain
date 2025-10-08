require('dotenv').config();
const { ethers } = require('ethers');

async function diagnoseMinting() {
  console.log('🔍 Diagnosing Blockchain Minting Issue...\n');

  // Check configuration
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
  const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
  const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
  const chainId = process.env.NEXT_PUBLIC_CHAIN_ID;

  console.log('📋 Configuration:');
  console.log(`   Contract: ${contractAddress}`);
  console.log(`   RPC: ${rpcUrl}`);
  console.log(`   Chain ID: ${chainId}`);
  console.log(`   Explorer: https://sepolia.etherscan.io/address/${contractAddress}\n`);

  try {
    // Connect to blockchain
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    
    console.log('💰 Wallet Info:');
    console.log(`   Address: ${wallet.address}`);
    const balance = await provider.getBalance(wallet.address);
    console.log(`   Balance: ${ethers.formatEther(balance)} ETH\n`);

    // Check if contract exists
    console.log('📜 Contract Status:');
    const code = await provider.getCode(contractAddress);
    
    if (code === '0x') {
      console.log('   ❌ CONTRACT DOES NOT EXIST AT THIS ADDRESS!');
      console.log('   🔧 This is why transactions don\'t appear on explorer.');
      console.log('\n   Solutions:');
      console.log('   1. Deploy contract: npm run deploy:sepolia');
      console.log('   2. Update .env with deployed address\n');
      return;
    } else {
      console.log('   ✅ Contract exists');
      console.log(`   📦 Code size: ${(code.length - 2) / 2} bytes\n`);
    }

    // Try to interact with contract
    const abi = [
      'function name() view returns (string)',
      'function symbol() view returns (string)',
      'function totalSupply() view returns (uint256)',
      'function owner() view returns (address)'
    ];

    try {
      const contract = new ethers.Contract(contractAddress, abi, provider);
      
      console.log('🔗 Contract Details:');
      const name = await contract.name();
      const symbol = await contract.symbol();
      const totalSupply = await contract.totalSupply();
      const owner = await contract.owner();
      
      console.log(`   Name: ${name}`);
      console.log(`   Symbol: ${symbol}`);
      console.log(`   Total Supply: ${totalSupply.toString()}`);
      console.log(`   Owner: ${owner}`);
      
      if (owner.toLowerCase() === wallet.address.toLowerCase()) {
        console.log('   ✅ You are the owner\n');
      } else {
        console.log('   ⚠️  You are NOT the owner!');
        console.log(`   Owner: ${owner}`);
        console.log(`   Your address: ${wallet.address}\n`);
      }

      // Check recent transactions
      console.log('🔍 Checking Recent Transactions:');
      const currentBlock = await provider.getBlockNumber();
      console.log(`   Current Block: ${currentBlock}`);
      
      // Get transaction count
      const txCount = await provider.getTransactionCount(wallet.address);
      console.log(`   Wallet TX Count: ${txCount}`);
      
      if (txCount === 0) {
        console.log('   ⚠️  No transactions from this wallet yet!\n');
      } else {
        console.log('   ✅ Wallet has sent transactions\n');
      }

    } catch (error) {
      console.log('   ⚠️  Could not read contract (might not be ERC-721)');
      console.log(`   Error: ${error.message}\n`);
    }

    // Test network connection
    console.log('🌐 Network Test:');
    const network = await provider.getNetwork();
    console.log(`   Connected to Chain ID: ${network.chainId.toString()}`);
    
    if (network.chainId.toString() !== chainId) {
      console.log(`   ⚠️  WARNING: Chain ID mismatch!`);
      console.log(`   Expected: ${chainId}`);
      console.log(`   Got: ${network.chainId.toString()}\n`);
    } else {
      console.log('   ✅ Chain ID matches\n');
    }

    // Summary
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 DIAGNOSIS SUMMARY:\n');
    
    if (code === '0x') {
      console.log('❌ PROBLEM: Contract not deployed at specified address');
      console.log('\n🔧 FIX:');
      console.log('   1. Run: npm run compile:contract');
      console.log('   2. Run: npm run deploy:sepolia');
      console.log('   3. Copy new contract address');
      console.log('   4. Update .env: NEXT_PUBLIC_CONTRACT_ADDRESS=0xNewAddress');
      console.log('   5. Restart dev server: npm run dev\n');
    } else if (balance === 0n) {
      console.log('❌ PROBLEM: Wallet has no ETH for gas fees');
      console.log('\n🔧 FIX:');
      console.log('   1. Get Sepolia test ETH from: https://sepoliafaucet.com/');
      console.log(`   2. Send to: ${wallet.address}\n`);
    } else {
      console.log('✅ Everything looks good!');
      console.log('\n💡 If transactions still not showing:');
      console.log('   1. Check server logs for actual minting errors');
      console.log('   2. Verify transaction hash on Etherscan');
      console.log('   3. Make sure you\'re checking correct network (Sepolia)');
      console.log(`   4. Explorer: https://sepolia.etherscan.io/address/${contractAddress}\n`);
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  }
}

diagnoseMinting();
