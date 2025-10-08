// Check NFT Image on Blockchain Explorer
// This script helps verify that NFT images are accessible and properly formatted

const ethers = require('ethers');

const CONTRACT_ADDRESS = '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052';
const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';

const CONTRACT_ABI = [
  'function tokenURI(uint256 tokenId) public view returns (string)',
  'function totalSupply() public view returns (uint256)',
  'function ownerOf(uint256 tokenId) public view returns (address)',
];

async function checkNFTImages() {
  try {
    console.log('🔍 Checking NFT Images on Blockchain...\n');

    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

    const totalSupply = await contract.totalSupply();
    console.log(`📊 Total Supply: ${totalSupply} NFTs\n`);

    if (totalSupply === 0n) {
      console.log('❌ No NFTs minted yet. Mint some first!');
      return;
    }

    // Check the last 5 NFTs (or all if less than 5)
    const tokensToCheck = Math.min(5, Number(totalSupply));
    
    for (let i = 0; i < tokensToCheck; i++) {
      const tokenId = Number(totalSupply) - i;
      console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`📜 Token ID: ${tokenId}`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

      try {
        // Get owner
        const owner = await contract.ownerOf(tokenId);
        console.log(`👤 Owner: ${owner}`);

        // Get metadata URI
        const metadataUri = await contract.tokenURI(tokenId);
        console.log(`📋 Metadata URI: ${metadataUri}`);

        // Fetch metadata from IPFS
        if (metadataUri.startsWith('ipfs://')) {
          const ipfsHash = metadataUri.replace('ipfs://', '');
          const gatewayUrl = `https://gateway.lighthouse.storage/ipfs/${ipfsHash}`;
          
          console.log(`\n🌐 Gateway URL: ${gatewayUrl}`);

          // Fetch the metadata
          const response = await fetch(gatewayUrl);
          if (response.ok) {
            const metadata = await response.json();
            
            console.log(`\n📸 Metadata Content:`);
            console.log(`   Name: ${metadata.name}`);
            console.log(`   Description: ${metadata.description}`);
            console.log(`   Image URI: ${metadata.image}`);

            // Check if image exists
            if (metadata.image) {
              const imageHash = metadata.image.replace('ipfs://', '');
              const imageGatewayUrl = `https://gateway.lighthouse.storage/ipfs/${imageHash}`;
              
              console.log(`\n🖼️  Image Gateway URL: ${imageGatewayUrl}`);

              // Try to fetch the image
              const imageResponse = await fetch(imageGatewayUrl);
              if (imageResponse.ok) {
                const contentType = imageResponse.headers.get('content-type');
                const imageSize = imageResponse.headers.get('content-length');
                
                console.log(`   ✅ Image accessible!`);
                console.log(`   Content-Type: ${contentType}`);
                console.log(`   Size: ${imageSize} bytes`);

                // Check if it's SVG
                if (contentType?.includes('svg')) {
                  console.log(`   ⚠️  Format: SVG (some explorers may not display SVG)`);
                  console.log(`   💡 Recommendation: Convert to PNG for better compatibility`);
                } else if (contentType?.includes('png') || contentType?.includes('jpeg')) {
                  console.log(`   ✅ Format: ${contentType.split('/')[1].toUpperCase()} (explorer-friendly!)`);
                }
              } else {
                console.log(`   ❌ Image not accessible: ${imageResponse.status} ${imageResponse.statusText}`);
              }
            } else {
              console.log(`   ❌ No image URI in metadata!`);
            }

            // Show attributes
            if (metadata.attributes && metadata.attributes.length > 0) {
              console.log(`\n📋 Attributes:`);
              metadata.attributes.forEach((attr) => {
                console.log(`   • ${attr.trait_type}: ${attr.value}`);
              });
            }

          } else {
            console.log(`   ❌ Failed to fetch metadata: ${response.status} ${response.statusText}`);
          }
        }

      } catch (error) {
        console.log(`❌ Error checking token ${tokenId}:`, error.message);
      }
    }

    console.log(`\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`📊 Summary`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`✅ Contract: ${CONTRACT_ADDRESS}`);
    console.log(`✅ Total NFTs: ${totalSupply}`);
    console.log(`\n🔗 View on Etherscan:`);
    console.log(`   https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}\n`);

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkNFTImages();
