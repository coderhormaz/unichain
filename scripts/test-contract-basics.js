// Test if we can call contract functions at all
const { ethers } = require('ethers');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const CONTRACT_ABI = [
  'function totalSupply() public view returns (uint256)',
  'function owner() public view returns (address)',
  'function name() public view returns (string)',
  'function symbol() public view returns (string)'
];

async function testBasicCalls() {
  try {
    console.log('🧪 Testing basic contract calls...\n');

    const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
    const contractAddress = '0x5adec22Cf887974C96CA5faF93428657c0496C30';
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, provider);

    console.log('Contract:', contractAddress);
    console.log('Network:', process.env.NEXT_PUBLIC_RPC_URL);
    console.log('');

    // Test totalSupply
    try {
      const supply = await contract.totalSupply();
      console.log('✅ totalSupply():', supply.toString());
    } catch (e) {
      console.log('❌ totalSupply() failed:', e.message);
    }

    // Test owner
    try {
      const owner = await contract.owner();
      console.log('✅ owner():', owner);
    } catch (e) {
      console.log('❌ owner() failed:', e.message);
    }

    // Test name
    try {
      const name = await contract.name();
      console.log('✅ name():', name);
    } catch (e) {
      console.log('❌ name() failed:', e.message);
    }

    // Test symbol
    try {
      const symbol = await contract.symbol();
      console.log('✅ symbol():', symbol);
    } catch (e) {
      console.log('❌ symbol() failed:', e.message);
    }

    console.log('\n📊 Summary:');
    console.log('If all functions work, the contract is fine.');
    console.log('If some fail, the contract might not be DegreeCertificateNFT.');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testBasicCalls();
