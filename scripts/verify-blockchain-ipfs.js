// Comprehensive Blockchain + IPFS Verification Script
// Checks if metadata and images are properly accessible from blockchain

const ethers = require('ethers');
const fetch = require('node-fetch');

const CONTRACT_ADDRESS = '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052';
const RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com';

const CONTRACT_ABI = [
  'function tokenURI(uint256 tokenId) public view returns (string)',
  'function totalSupply() public view returns (uint256)',
  'function ownerOf(uint256 tokenId) public view returns (address)',
];

async function verifyBlockchainToIPFS() {
  console.log('🔍 COMPLETE BLOCKCHAIN + IPFS VERIFICATION\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

    const totalSupply = await contract.totalSupply();
    console.log(`📊 Total Supply: ${totalSupply} NFTs\n`);

    if (totalSupply === 0n) {
      console.log('❌ No NFTs minted yet!');
      return;
    }

    // Check last 3 NFTs
    const tokensToCheck = Math.min(3, Number(totalSupply));
    let allPassed = true;

    for (let i = 0; i < tokensToCheck; i++) {
      const tokenId = Number(totalSupply) - i;
      
      console.log(`\n${'='.repeat(60)}`);
      console.log(`🔍 VERIFYING TOKEN ID: ${tokenId}`);
      console.log('='.repeat(60));

      try {
        // Step 1: Get owner
        console.log('\n📋 Step 1: Check Owner on Blockchain');
        const owner = await contract.ownerOf(tokenId);
        console.log(`   ✅ Owner: ${owner}`);

        // Step 2: Get metadata URI from blockchain
        console.log('\n📋 Step 2: Get Metadata URI from Blockchain');
        const metadataURI = await contract.tokenURI(tokenId);
        console.log(`   📝 Metadata URI: ${metadataURI}`);

        if (!metadataURI || metadataURI === '') {
          console.log('   ❌ ERROR: Empty metadata URI!');
          allPassed = false;
          continue;
        }

        // Step 3: Convert IPFS URI to HTTP gateway
        console.log('\n📋 Step 3: Convert to HTTP Gateway URL');
        let gatewayUrl;
        if (metadataURI.startsWith('ipfs://')) {
          const ipfsHash = metadataURI.replace('ipfs://', '');
          gatewayUrl = `https://gateway.lighthouse.storage/ipfs/${ipfsHash}`;
          console.log(`   🌐 Gateway URL: ${gatewayUrl}`);
        } else if (metadataURI.startsWith('http://') || metadataURI.startsWith('https://')) {
          gatewayUrl = metadataURI;
          console.log(`   🌐 Already HTTP: ${gatewayUrl}`);
        } else {
          console.log(`   ❌ ERROR: Unknown URI format: ${metadataURI}`);
          allPassed = false;
          continue;
        }

        // Step 4: Fetch metadata from IPFS
        console.log('\n📋 Step 4: Fetch Metadata from IPFS/Lighthouse');
        const metadataResponse = await fetch(gatewayUrl);
        
        if (!metadataResponse.ok) {
          console.log(`   ❌ ERROR: Failed to fetch metadata`);
          console.log(`   Status: ${metadataResponse.status} ${metadataResponse.statusText}`);
          allPassed = false;
          continue;
        }

        const metadata = await metadataResponse.json();
        console.log('   ✅ Metadata fetched successfully!');
        console.log(`   📝 Name: ${metadata.name}`);
        console.log(`   📝 Description: ${metadata.description}`);

        // Step 5: Check image field
        console.log('\n📋 Step 5: Check Image Field in Metadata');
        if (!metadata.image) {
          console.log('   ❌ ERROR: No image field in metadata!');
          allPassed = false;
          continue;
        }

        console.log(`   📸 Image URI: ${metadata.image}`);

        // Step 6: Verify image format
        console.log('\n📋 Step 6: Verify Image URI Format');
        let imageGatewayUrl;
        
        if (metadata.image.startsWith('ipfs://')) {
          const imageHash = metadata.image.replace('ipfs://', '');
          imageGatewayUrl = `https://gateway.lighthouse.storage/ipfs/${imageHash}`;
          console.log(`   ⚠️  Image is IPFS URI (needs conversion)`);
          console.log(`   🔄 Converting to: ${imageGatewayUrl}`);
        } else if (metadata.image.startsWith('http://') || metadata.image.startsWith('https://')) {
          imageGatewayUrl = metadata.image;
          console.log(`   ✅ Image is HTTP URL (good for Etherscan!)`);
        } else {
          console.log(`   ❌ ERROR: Unknown image format: ${metadata.image}`);
          allPassed = false;
          continue;
        }

        // Step 7: Fetch actual image
        console.log('\n📋 Step 7: Fetch Image from IPFS/Lighthouse');
        const imageResponse = await fetch(imageGatewayUrl);
        
        if (!imageResponse.ok) {
          console.log(`   ❌ ERROR: Failed to fetch image`);
          console.log(`   Status: ${imageResponse.status} ${imageResponse.statusText}`);
          allPassed = false;
          continue;
        }

        const contentType = imageResponse.headers.get('content-type');
        const contentLength = imageResponse.headers.get('content-length');

        console.log('   ✅ Image fetched successfully!');
        console.log(`   📦 Content-Type: ${contentType}`);
        console.log(`   📦 Size: ${contentLength} bytes`);

        // Step 8: Verify image format
        console.log('\n📋 Step 8: Verify Image Format');
        if (contentType?.includes('png')) {
          console.log('   ✅ Format: PNG (perfect for Etherscan!)');
        } else if (contentType?.includes('svg')) {
          console.log('   ⚠️  Format: SVG (Etherscan may not display!)');
          console.log('   💡 Recommendation: Convert to PNG');
        } else if (contentType?.includes('jpeg') || contentType?.includes('jpg')) {
          console.log('   ✅ Format: JPEG (good for Etherscan!)');
        } else {
          console.log(`   ⚠️  Format: ${contentType} (unknown compatibility)`);
        }

        // Step 9: Check attributes
        console.log('\n📋 Step 9: Check Metadata Attributes');
        if (metadata.attributes && Array.isArray(metadata.attributes)) {
          console.log(`   ✅ Attributes: ${metadata.attributes.length} found`);
          metadata.attributes.forEach(attr => {
            console.log(`      • ${attr.trait_type}: ${attr.value}`);
          });
        } else {
          console.log('   ⚠️  No attributes found');
        }

        // Step 10: Final verification
        console.log('\n📋 Step 10: Final Verification Summary');
        console.log('   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`   Token ID: ${tokenId}`);
        console.log(`   Owner: ${owner.substring(0, 10)}...`);
        console.log(`   Metadata: ✅ Accessible`);
        console.log(`   Image: ✅ Accessible`);
        console.log(`   Format: ${contentType}`);
        console.log(`   Size: ${contentLength} bytes`);
        
        // Check if Etherscan will display it
        const etherscanCompatible = 
          (contentType?.includes('png') || contentType?.includes('jpeg')) &&
          (metadata.image.startsWith('http://') || metadata.image.startsWith('https://'));

        if (etherscanCompatible) {
          console.log(`   🎉 Etherscan Compatible: ✅ YES`);
        } else {
          console.log(`   ⚠️  Etherscan Compatible: ❌ NO`);
          
          if (metadata.image.startsWith('ipfs://')) {
            console.log(`   📝 Issue: Metadata uses ipfs:// instead of https://`);
            console.log(`   🔧 Fix: Update metadata to use HTTP gateway URLs`);
          }
          
          if (contentType?.includes('svg')) {
            console.log(`   📝 Issue: SVG format not well-supported`);
            console.log(`   🔧 Fix: Convert images to PNG`);
          }
        }

      } catch (error) {
        console.log(`\n❌ ERROR checking token ${tokenId}:`, error.message);
        allPassed = false;
      }
    }

    // Final Summary
    console.log('\n\n' + '='.repeat(60));
    console.log('📊 FINAL SUMMARY');
    console.log('='.repeat(60));

    if (allPassed) {
      console.log('✅ ALL CHECKS PASSED!');
      console.log('\n✨ Your NFTs are properly configured and accessible!');
      console.log('✨ Images are on IPFS and working correctly!');
    } else {
      console.log('⚠️  SOME ISSUES FOUND');
      console.log('\n📋 Common Solutions:');
      console.log('   1. If metadata uses ipfs:// URIs:');
      console.log('      → Restart server with HTTP gateway fix');
      console.log('      → Mint new NFTs (they will use https://)');
      console.log('');
      console.log('   2. If images are SVG format:');
      console.log('      → Server already configured for PNG');
      console.log('      → Mint new NFTs (they will be PNG)');
      console.log('');
      console.log('   3. For Etherscan display:');
      console.log('      → Use OpenSea Testnet instead');
      console.log('      → Wait 24-48 hours for Etherscan indexing');
      console.log('      → Use custom NFT viewer at /admin/nft-viewer');
    }

    console.log('\n🔗 Quick Links:');
    console.log(`   Etherscan: https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`);
    console.log(`   OpenSea: https://testnets.opensea.io/assets/sepolia/${CONTRACT_ADDRESS}/1`);
    console.log(`   Custom Viewer: http://localhost:3001/admin/nft-viewer`);

  } catch (error) {
    console.error('\n❌ FATAL ERROR:', error);
  }
}

verifyBlockchainToIPFS();
