// API Route: View Degree NFT Certificates with Metadata and On-Chain Data
import { NextResponse } from 'next/server';
import { ethers } from 'ethers';

const DEGREE_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_DEGREE_CONTRACT_ADDRESS || '0xa14c87B3afcE76D5D6dB9e5c51650bA722E3957b';
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';

const DEGREE_CONTRACT_ABI = [
  'function tokenURI(uint256 tokenId) public view returns (string)',
  'function totalSupply() public view returns (uint256)',
  'function ownerOf(uint256 tokenId) public view returns (address)',
  'function getDegreeCertificate(uint256 tokenId) public view returns (string memory studentName, string memory degreeProgram, string memory specialization, uint256 graduationYear, string memory gpa, string memory issueDate, uint256 timestamp)',
];

export async function GET() {
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(DEGREE_CONTRACT_ADDRESS, DEGREE_CONTRACT_ABI, provider);

    // Get total supply
    const totalSupply = await contract.totalSupply();
    const totalSupplyNum = Number(totalSupply);

    console.log(`🎓 Loading ${totalSupplyNum} Degree NFTs...`);

    const nfts = [];

    // Load all degree NFTs
    for (let tokenId = 1; tokenId <= totalSupplyNum; tokenId++) {
      try {
        // Get on-chain data
        const owner = await contract.ownerOf(tokenId);
        const metadataURI = await contract.tokenURI(tokenId);
        
        // Get degree certificate details from blockchain
        let onChainData = null;
        try {
          const degreeData = await contract.getDegreeCertificate(tokenId);
          onChainData = {
            studentName: degreeData[0],
            degreeProgram: degreeData[1],
            specialization: degreeData[2],
            graduationYear: Number(degreeData[3]),
            gpa: degreeData[4],
            issueDate: degreeData[5],
            timestamp: Number(degreeData[6]),
          };
        } catch (error) {
          console.error(`Error fetching on-chain data for token ${tokenId}:`, error);
        }

        // Fetch metadata from IPFS
        let metadata = null;
        if (metadataURI) {
          try {
            let gatewayUrl = metadataURI;
            
            // Convert IPFS URI to HTTP gateway URL
            if (metadataURI.startsWith('ipfs://')) {
              const ipfsHash = metadataURI.replace('ipfs://', '');
              gatewayUrl = `https://gateway.lighthouse.storage/ipfs/${ipfsHash}`;
            }
            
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
          onChainData,
          metadata,
        });

        console.log(`✅ Loaded degree NFT #${tokenId}: ${onChainData?.studentName || 'Unknown'}`);

      } catch (error) {
        console.error(`❌ Error loading token ${tokenId}:`, error);
      }
    }

    // Sort by token ID descending (newest first)
    nfts.sort((a, b) => b.tokenId - a.tokenId);

    console.log(`📊 Successfully loaded ${nfts.length} degree NFTs`);

    return NextResponse.json({
      success: true,
      nfts,
      totalSupply: totalSupplyNum,
      contract: DEGREE_CONTRACT_ADDRESS,
    });

  } catch (error: any) {
    console.error('❌ Error loading degree NFTs:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to load degree NFTs',
      },
      { status: 500 }
    );
  }
}
