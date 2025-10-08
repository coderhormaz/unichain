// Check NFT Metadata Format for OKX Compatibility
// Usage: node scripts/check-okx-metadata.js [TOKEN_ID]

const { ethers } = require('ethers');
require('dotenv').config();

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS || '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052';
const RPC_URL = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || 'https://eth-sepolia.g.alchemy.com/v2/demo';

const CONTRACT_ABI = [
  'function tokenURI(uint256 tokenId) external view returns (string memory)',
  'function ownerOf(uint256 tokenId) external view returns (address)',
  'function name() external view returns (string memory)',
  'function symbol() external view returns (string memory)',
];

async function checkMetadata(tokenId) {
  console.log('🔍 Checking NFT Metadata for OKX Compatibility\n');
  console.log('═'.repeat(60));
  
  try {
    // Connect to contract
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

    // Get contract info
    const name = await contract.name();
    const symbol = await contract.symbol();
    console.log(`📜 Contract: ${name} (${symbol})`);
    console.log(`📍 Address: ${CONTRACT_ADDRESS}`);
    console.log(`🆔 Token ID: ${tokenId}\n`);

    // Get owner
    try {
      const owner = await contract.ownerOf(tokenId);
      console.log(`👤 Owner: ${owner}`);
    } catch (error) {
      console.log('❌ Token does not exist or is not minted yet');
      return;
    }

    // Get token URI
    const tokenURI = await contract.tokenURI(tokenId);
    console.log(`🔗 Token URI: ${tokenURI}\n`);

    // Parse URI
    let metadataUrl = tokenURI;
    if (tokenURI.startsWith('ipfs://')) {
      const hash = tokenURI.replace('ipfs://', '');
      metadataUrl = `https://gateway.lighthouse.storage/ipfs/${hash}`;
      console.log(`🌐 Gateway URL: ${metadataUrl}\n`);
    }

    // Fetch metadata
    console.log('📥 Fetching metadata...');
    const response = await fetch(metadataUrl);
    
    if (!response.ok) {
      console.log(`❌ Failed to fetch metadata: ${response.status} ${response.statusText}`);
      return;
    }

    const metadata = await response.json();
    console.log('✅ Metadata fetched successfully\n');

    // Check OpenSea/OKX compatibility
    console.log('═'.repeat(60));
    console.log('🔍 OKX COMPATIBILITY CHECK\n');

    const checks = {
      'name': metadata.name !== undefined,
      'description': metadata.description !== undefined,
      'image': metadata.image !== undefined,
      'image_is_http': metadata.image && (metadata.image.startsWith('http://') || metadata.image.startsWith('https://')),
      'attributes': Array.isArray(metadata.attributes),
      'external_url': metadata.external_url !== undefined,
      'background_color': metadata.background_color !== undefined,
    };

    console.log('Required Fields:');
    console.log(`  ${checks.name ? '✅' : '❌'} name: ${metadata.name || 'MISSING'}`);
    console.log(`  ${checks.description ? '✅' : '❌'} description: ${metadata.description?.substring(0, 60) || 'MISSING'}...`);
    console.log(`  ${checks.image ? '✅' : '❌'} image: ${metadata.image?.substring(0, 60) || 'MISSING'}...`);
    console.log(`  ${checks.image_is_http ? '✅' : '❌'} image uses HTTP URL (not ipfs://): ${checks.image_is_http}`);
    console.log(`  ${checks.attributes ? '✅' : '❌'} attributes: ${checks.attributes ? metadata.attributes.length + ' attributes' : 'MISSING'}`);
    console.log(`\nOptional Fields:`);
    console.log(`  ${checks.external_url ? '✅' : '⚠️'} external_url: ${metadata.external_url || 'not set'}`);
    console.log(`  ${checks.background_color ? '✅' : '⚠️'} background_color: ${metadata.background_color || 'not set'}`);

    // Display attributes
    if (metadata.attributes && metadata.attributes.length > 0) {
      console.log(`\n📊 Attributes (${metadata.attributes.length}):`);
      metadata.attributes.forEach((attr, index) => {
        const displayType = attr.display_type ? ` [${attr.display_type}]` : '';
        console.log(`  ${index + 1}. ${attr.trait_type}${displayType}: ${attr.value}`);
      });
    }

    // Check image accessibility
    console.log('\n═'.repeat(60));
    console.log('🖼️  IMAGE ACCESSIBILITY CHECK\n');
    
    if (metadata.image) {
      console.log(`Testing image URL: ${metadata.image}`);
      try {
        const imageResponse = await fetch(metadata.image, { method: 'HEAD' });
        if (imageResponse.ok) {
          const contentType = imageResponse.headers.get('content-type');
          const contentLength = imageResponse.headers.get('content-length');
          const size = contentLength ? (parseInt(contentLength) / 1024).toFixed(2) + ' KB' : 'unknown';
          
          console.log(`✅ Image accessible`);
          console.log(`   Content-Type: ${contentType}`);
          console.log(`   Size: ${size}`);
        } else {
          console.log(`❌ Image not accessible: ${imageResponse.status} ${imageResponse.statusText}`);
        }
      } catch (error) {
        console.log(`❌ Image fetch failed: ${error.message}`);
      }
    }

    // Overall compatibility score
    console.log('\n═'.repeat(60));
    console.log('📈 COMPATIBILITY SCORE\n');
    
    const totalChecks = Object.keys(checks).length;
    const passedChecks = Object.values(checks).filter(v => v).length;
    const score = (passedChecks / totalChecks * 100).toFixed(0);
    
    console.log(`Score: ${passedChecks}/${totalChecks} (${score}%)`);
    
    if (score >= 85) {
      console.log('✅ EXCELLENT - Should work perfectly on OKX Web3');
    } else if (score >= 70) {
      console.log('⚠️  GOOD - Should work on OKX Web3 with minor issues');
    } else {
      console.log('❌ POOR - May not display properly on OKX Web3');
    }

    // Display full metadata
    console.log('\n═'.repeat(60));
    console.log('📄 FULL METADATA JSON\n');
    console.log(JSON.stringify(metadata, null, 2));

    // OKX Web3 Links
    console.log('\n═'.repeat(60));
    console.log('🔗 EXPLORER LINKS\n');
    console.log(`OKX Web3: https://www.okx.com/web3/explorer/sepolia/token-nft/${CONTRACT_ADDRESS}/${tokenId}`);
    console.log(`Etherscan: https://sepolia.etherscan.io/token/${CONTRACT_ADDRESS}?a=${tokenId}`);
    console.log(`OpenSea Testnet: https://testnets.opensea.io/assets/sepolia/${CONTRACT_ADDRESS}/${tokenId}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  }
}

// Get token ID from command line
const tokenId = process.argv[2] || '1';

console.log('\n');
checkMetadata(tokenId).then(() => {
  console.log('\n✅ Check complete\n');
}).catch(error => {
  console.error('\n❌ Check failed:', error);
  process.exit(1);
});
