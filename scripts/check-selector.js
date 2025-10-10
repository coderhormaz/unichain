// Check function selector for mintDegreeCertificate
const { ethers } = require('ethers');

// The function signature we're trying to call
const functionSignature = 'mintDegreeCertificate(address,string,string,string,uint256,string,string,string)';

// Calculate function selector (first 4 bytes of keccak256 hash)
const selector = ethers.id(functionSignature).substring(0, 10);

console.log('Function Signature:', functionSignature);
console.log('Function Selector:', selector);
console.log('\nThis selector should appear at the start of the transaction data.');
console.log('\nFrom the error logs, the transaction data starts with: 0x43c46b08');
console.log('Expected selector:', selector);
console.log('Match?', selector === '0x43c46b08' ? '✅ YES' : '❌ NO');

if (selector !== '0x43c46b08') {
  console.log('\n❌ FUNCTION SELECTOR MISMATCH!');
  console.log('The contract function signature is different than what we\'re calling.');
  console.log('This means the deployed contract has a different mintDegreeCertificate function.');
}
