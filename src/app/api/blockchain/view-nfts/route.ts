// API Route: View NFT Certificates with Metadata
import { NextResponse } from 'next/server';
import { ethers } from 'ethers';

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052';
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';

const CONTRACT_ABI = [
  'function tokenURI(uint256 tokenId) public view returns (string)',
  'function totalSupply() public view returns (uint256)',
  'function ownerOf(uint256 tokenId) public view returns (address)',
];

export async function GET() {
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

    // Get total supply
    const totalSupply = await contract.totalSupply();
    const totalSupplyNum = Number(totalSupply);

    console.log(`📊 Loading ${totalSupplyNum} NFTs...`);

    const nfts = [];

    // Load all NFTs
    for (let tokenId = 1; tokenId <= totalSupplyNum; tokenId++) {
      try {
        const owner = await contract.ownerOf(tokenId);
        const metadataURI = await contract.tokenURI(tokenId);

        // Fetch metadata from IPFS
        let metadata = null;
        if (metadataURI) {
          try {
            const ipfsHash = metadataURI.replace('ipfs://', '');
            const gatewayUrl = `https://gateway.lighthouse.storage/ipfs/${ipfsHash}`;
            
            const metadataResponse = await fetch(gatewayUrl);
            if (metadataResponse.ok) {
              metadata = await metadataResponse.json();
              
              // Convert IPFS image URI to HTTP gateway URL if needed
              if (metadata.image && metadata.image.startsWith('ipfs://')) {
                const imageHash = metadata.image.replace('ipfs://', '');
                metadata.image = `https://gateway.lighthouse.storage/ipfs/${imageHash}`;
              }
            }
          } catch (metadataError) {
            console.error(`Error fetching metadata for token ${tokenId}:`, metadataError);
          }
        }

        nfts.push({
          tokenId,
          owner,
          metadataURI,
          metadata,
        });

      } catch (error) {
        console.error(`Error loading token ${tokenId}:`, error);
      }
    }

    // Sort by token ID descending (newest first)
    nfts.sort((a, b) => b.tokenId - a.tokenId);

    return NextResponse.json({
      success: true,
      nfts,
      totalSupply: totalSupplyNum,
      contract: CONTRACT_ADDRESS,
    });

  } catch (error: any) {
    console.error('❌ Error loading NFTs:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to load NFTs',
      },
      { status: 500 }
    );
  }
}
