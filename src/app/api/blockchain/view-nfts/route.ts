// API Route: View NFT Certificates with Metadata from Certificate Collection
import { NextResponse } from 'next/server';
import { ethers } from 'ethers';

// Use the new Certificate Collection contract
const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS || '';
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';

const CONTRACT_ABI = [
  'function tokenURI(uint256 tokenId) public view returns (string)',
  'function totalSupply() public view returns (uint256)',
  'function ownerOf(uint256 tokenId) public view returns (address)',
  'function getCertificate(uint256 tokenId) public view returns (tuple(string eventName, string participantName, string eventDate, string ipfsHash, string pdfUrl, address recipient, uint256 mintTimestamp))',
  'function name() public view returns (string)',
  'function symbol() public view returns (string)',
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

    // Load all NFTs from Certificate Collection
    for (let tokenId = 1; tokenId <= totalSupplyNum; tokenId++) {
      try {
        const owner = await contract.ownerOf(tokenId);
        const metadataURI = await contract.tokenURI(tokenId);
        
        // Get certificate details from contract
        let certificateDetails = null;
        try {
          const cert = await contract.getCertificate(tokenId);
          certificateDetails = {
            eventName: cert.eventName,
            participantName: cert.participantName,
            eventDate: cert.eventDate,
            ipfsHash: cert.ipfsHash,
            pdfUrl: cert.pdfUrl,
            recipient: cert.recipient,
            mintTimestamp: cert.mintTimestamp.toString(),
          };
        } catch (certError) {
          console.error(`Error fetching certificate details for token ${tokenId}:`, certError);
        }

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
          certificate: certificateDetails, // Add certificate details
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
