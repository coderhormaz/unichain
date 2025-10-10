// Quick contract verification
const { ethers } = require('ethers');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function quickCheck() {
  const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
  const contractAddress = '0x5adec22Cf887974C96CA5faF93428657c0496C30';
  
  console.log('Checking contract at:', contractAddress);
  console.log('On network:', process.env.NEXT_PUBLIC_RPC_URL);
  
  const code = await provider.getCode(contractAddress);
  console.log('Contract code length:', code.length);
  console.log('Contract exists?', code !== '0x');
  
  if (code === '0x') {
    console.log('\n❌ NO CONTRACT FOUND AT THIS ADDRESS!');
    console.log('This contract was likely deployed to a different network.');
    console.log('\nPlease check:');
    console.log('1. Is this the correct contract address?');
    console.log('2. Was it deployed to Sepolia testnet?');
    console.log('3. Check deployment logs for the actual address');
  }
}

quickCheck();
