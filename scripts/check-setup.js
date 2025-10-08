require('dotenv').config();
const { ethers } = require('ethers');

async function checkSetup() {
  console.log('🔍 Checking Blockchain Setup...\n');

  // Check environment variables
  console.log('📋 Environment Variables:');
  const requiredVars = {
    'DEPLOYER_PRIVATE_KEY': process.env.DEPLOYER_PRIVATE_KEY,
    'NEXT_PUBLIC_CONTRACT_ADDRESS': process.env.NEXT_PUBLIC_CONTRACT_ADDRESS,
    'NEXT_PUBLIC_RPC_URL': process.env.NEXT_PUBLIC_RPC_URL,
    'NEXT_PUBLIC_CHAIN_ID': process.env.NEXT_PUBLIC_CHAIN_ID,
    'LIGHTHOUSE_API_KEY': process.env.LIGHTHOUSE_API_KEY
  };

  let allVarsSet = true;
  for (const [key, value] of Object.entries(requiredVars)) {
    const status = value ? '✅' : '❌';
    const displayValue = value ? 
      (key.includes('KEY') ? value.substring(0, 10) + '...' : value) : 
      'NOT SET';
    console.log(`   ${status} ${key}: ${displayValue}`);
    if (!value) allVarsSet = false;
  }

  if (!allVarsSet) {
    console.log('\n❌ Missing environment variables! Check your .env file.');
    process.exit(1);
  }

  console.log('\n💰 Wallet Information:');
  
  try {
    // Connect to provider
    const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
    const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);
    
    console.log(`   Address: ${wallet.address}`);
    
    // Check balance
    const balance = await provider.getBalance(wallet.address);
    const balanceInEth = ethers.formatEther(balance);
    console.log(`   Balance: ${balanceInEth} ETH`);
    
    if (balance === 0n) {
      console.log('\n   ⚠️  WARNING: Wallet has no ETH!');
      console.log('   Get Sepolia test ETH from: https://sepoliafaucet.com/');
    } else if (parseFloat(balanceInEth) < 0.01) {
      console.log('\n   ⚠️  WARNING: Low balance! You may need more ETH for minting.');
    } else {
      console.log('   ✅ Sufficient balance for testing');
    }

    // Check contract if address is set
    if (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS && process.env.NEXT_PUBLIC_CONTRACT_ADDRESS !== '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052') {
      console.log('\n📜 Contract Information:');
      const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
      console.log(`   Address: ${contractAddress}`);
      
      // Check if contract exists
      const code = await provider.getCode(contractAddress);
      if (code === '0x') {
        console.log('   ❌ No contract found at this address!');
        console.log('   Run: npm run deploy:sepolia');
      } else {
        console.log('   ✅ Contract deployed');
        console.log(`   View: https://sepolia.etherscan.io/address/${contractAddress}`);
        
        // Try to get contract details
        const abi = [
          'function name() view returns (string)',
          'function symbol() view returns (string)',
          'function totalSupply() view returns (uint256)',
          'function owner() view returns (address)'
        ];
        
        try {
          const contract = new ethers.Contract(contractAddress, abi, provider);
          const name = await contract.name();
          const symbol = await contract.symbol();
          const totalSupply = await contract.totalSupply();
          const owner = await contract.owner();
          
          console.log(`   Name: ${name}`);
          console.log(`   Symbol: ${symbol}`);
          console.log(`   Total Supply: ${totalSupply.toString()}`);
          console.log(`   Owner: ${owner}`);
          
          if (owner.toLowerCase() === wallet.address.toLowerCase()) {
            console.log('   ✅ You are the owner');
          } else {
            console.log('   ⚠️  WARNING: You are not the owner of this contract!');
          }
        } catch (e) {
          console.log('   ⚠️  Could not read contract details (might not be CertificateNFT)');
        }
      }
    } else {
      console.log('\n📜 Contract Status:');
      console.log('   ⚠️  Using default address or not set');
      console.log('   Run: npm run deploy:sepolia to deploy your own contract');
    }

    // Check network
    console.log('\n🌐 Network Information:');
    const network = await provider.getNetwork();
    console.log(`   Chain ID: ${network.chainId}`);
    console.log(`   Network Name: ${network.name || 'sepolia'}`);
    
    if (network.chainId.toString() !== process.env.NEXT_PUBLIC_CHAIN_ID) {
      console.log(`   ⚠️  WARNING: Chain ID mismatch!`);
      console.log(`   Expected: ${process.env.NEXT_PUBLIC_CHAIN_ID}`);
      console.log(`   Got: ${network.chainId}`);
    } else {
      console.log('   ✅ Chain ID matches');
    }

    // Check Lighthouse
    console.log('\n☁️  Lighthouse IPFS:');
    console.log(`   API Key: ${process.env.LIGHTHOUSE_API_KEY.substring(0, 10)}...`);
    console.log('   Gateway: https://gateway.lighthouse.storage/ipfs');
    console.log('   ✅ Configured');

    console.log('\n\n🎉 Setup Check Complete!');
    console.log('\n📋 Next Steps:');
    
    if (balance === 0n) {
      console.log('   1. ⚠️  Get Sepolia test ETH from https://sepoliafaucet.com/');
      console.log('   2. Run: npm run deploy:sepolia');
      console.log('   3. Update .env with new contract address');
      console.log('   4. Run: npm run dev');
    } else if (!process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || process.env.NEXT_PUBLIC_CONTRACT_ADDRESS === '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052') {
      console.log('   1. Run: npm run deploy:sepolia');
      console.log('   2. Update .env with new contract address');
      console.log('   3. Run: npm run dev');
    } else {
      console.log('   1. ✅ Run: npm run dev');
      console.log('   2. ✅ Navigate to http://localhost:3000/admin/certificates');
      console.log('   3. ✅ Upload students and mint certificates!');
    }

  } catch (error) {
    console.error('\n❌ Error checking setup:', error.message);
    process.exit(1);
  }
}

checkSetup();
