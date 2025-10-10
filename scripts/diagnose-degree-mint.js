// Diagnostic Script: Check Degree Minting Parameters
const { ethers } = require('ethers');
require('dotenv').config();

async function diagnose() {
  console.log('========== DEGREE MINTING DIAGNOSTIC ==========\n');

  const contractAddress = process.env.NEXT_PUBLIC_DEGREE_COLLECTION_ADDRESS || 
                         '0x5adec22Cf887974C96CA5faF93428657c0496C30';
  
  const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
  const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);

  console.log('Wallet Address:', wallet.address);
  console.log('Contract Address:', contractAddress);
  console.log('RPC URL:', process.env.NEXT_PUBLIC_RPC_URL);
  console.log();

  // Check wallet balance
  const balance = await provider.getBalance(wallet.address);
  console.log('Wallet Balance:', ethers.formatEther(balance), 'ETH');
  console.log();

  // Check contract code exists
  const code = await provider.getCode(contractAddress);
  console.log('Contract Code Length:', code.length);
  console.log('Contract Exists:', code !== '0x');
  console.log();

  // Define the ABI
  const ABI = [
    'function mintCertificate(address to, string memory eventName, string memory participantName, string memory eventDate, string memory ipfsHash, string memory pdfUrl, string memory metadataURI) public returns (uint256)',
    'function owner() public view returns (address)',
    'function totalSupply() public view returns (uint256)',
  ];

  const contract = new ethers.Contract(contractAddress, ABI, wallet);

  // Check owner
  try {
    const owner = await contract.owner();
    console.log('Contract Owner:', owner);
    console.log('Is Wallet Owner?', owner.toLowerCase() === wallet.address.toLowerCase());
    console.log();
  } catch (error) {
    console.error('Error checking owner:', error.message);
  }

  // Check total supply
  try {
    const supply = await contract.totalSupply();
    console.log('Total Supply:', supply.toString());
    console.log();
  } catch (error) {
    console.error('Error checking supply:', error.message);
  }

  // Test parameters that will be sent
  console.log('========== TEST PARAMETERS ==========');
  const testParams = {
    to: '0x0bd4c930cb9f5845930e270d1a50c58ce76055a1',
    eventName: 'Bachelor of Technology - 2024',
    participantName: 'Test Student',
    eventDate: '2024-10-10',
    ipfsHash: 'QmTest123',
    pdfUrl: 'https://gateway.lighthouse.storage/ipfs/QmTest123',
    metadataURI: 'ipfs://QmTestMetadata456'
  };

  console.log('Parameters to send:');
  console.log(JSON.stringify(testParams, null, 2));
  console.log();

  // Try to estimate gas
  console.log('========== ESTIMATING GAS ==========');
  try {
    const gasEstimate = await contract.mintCertificate.estimateGas(
      testParams.to,
      testParams.eventName,
      testParams.participantName,
      testParams.eventDate,
      testParams.ipfsHash,
      testParams.pdfUrl,
      testParams.metadataURI
    );
    console.log('✅ Gas Estimate:', gasEstimate.toString());
    console.log('✅ Minting should work!');
  } catch (error) {
    console.error('❌ GAS ESTIMATION FAILED');
    console.error('Error Code:', error.code);
    console.error('Error Reason:', error.reason);
    console.error('Error Message:', error.message);
    console.error();
    
    // Additional diagnostics
    if (error.code === 'CALL_EXCEPTION') {
      console.log('CALL_EXCEPTION detected. Possible causes:');
      console.log('1. Contract has access control (only owner can mint)');
      console.log('2. Contract is paused');
      console.log('3. Invalid parameters or parameter types');
      console.log('4. Contract require() statement failing');
      console.log();

      // Check if wallet is owner
      try {
        const owner = await contract.owner();
        if (owner.toLowerCase() !== wallet.address.toLowerCase()) {
          console.log('⚠️ WALLET IS NOT CONTRACT OWNER!');
          console.log('   Contract Owner:', owner);
          console.log('   Your Wallet:', wallet.address);
          console.log('   → This might be the issue if contract has onlyOwner modifier');
        }
      } catch (e) {
        console.log('Could not check owner:', e.message);
      }
    }

    console.error('\nFull Error:', error);
  }
}

diagnose().catch(console.error);
