// API Route: View Degree NFT Certificates with Metadata and On-Chain Data
import { NextResponse } from 'next/server';
import { ethers } from 'ethers';

const DEGREE_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_DEGREE_COLLECTION_ADDRESS || 
                                process.env.NEXT_PUBLIC_DEGREE_CONTRACT_ADDRESS ||
                                '0x5adec22Cf887974C96CA5faF93428657c0496C30';
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';

const DEGREE_CONTRACT_ABI = [
  'function tokenURI(uint256 tokenId) public view returns (string)',
  'function totalSupply() public view returns (uint256)',
  'function ownerOf(uint256 tokenId) public view returns (address)',
  'function getDegreeCertificate(uint256 tokenId) public view returns (string memory studentName, string memory degreeProgram, string memory specialization, uint256 graduationYear, string memory gpa, string memory issueDate, uint256 timestamp)',
];

// Simple in-memory cache with 5-minute expiry
let cachedData: any = null;
let cacheTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export async function GET() {
  // Return cached data if available and fresh
  if (cachedData && Date.now() - cacheTime < CACHE_DURATION) {
    console.log('📦 Returning cached degree NFT data');
    return NextResponse.json(cachedData);
  }
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(DEGREE_CONTRACT_ADDRESS, DEGREE_CONTRACT_ABI, provider);

    // Get total supply
    const totalSupply = await contract.totalSupply();
    const totalSupplyNum = Number(totalSupply);

    console.log(`🎓 Loading ${totalSupplyNum} Degree NFTs...`);

    // Load all NFTs in parallel for much faster loading
    const nftPromises = [];
    
    for (let tokenId = 1; tokenId <= totalSupplyNum; tokenId++) {
      nftPromises.push(
        (async () => {
          try {
            // Get on-chain data in parallel
            const [owner, metadataURI, degreeData] = await Promise.all([
              contract.ownerOf(tokenId),
              contract.tokenURI(tokenId),
              contract.getDegreeCertificate(tokenId).catch(() => null)
            ]);

            // Parse on-chain data if available
            let onChainData = null;
            if (degreeData) {
              onChainData = {
                studentName: degreeData[0],
                degreeProgram: degreeData[1],
                specialization: degreeData[2],
                graduationYear: Number(degreeData[3]),
                gpa: degreeData[4],
                issueDate: degreeData[5],
                timestamp: Number(degreeData[6]),
                pdfUrl: null, // Will be extracted from metadata
                recipient: owner,
                mintTimestamp: degreeData[6].toString(),
              };
            }

            // Fetch metadata from IPFS (non-blocking)
            let metadata = null;
            if (metadataURI) {
              try {
                let gatewayUrl = metadataURI;
                
                // Convert IPFS URI to HTTP gateway URL
                if (metadataURI.startsWith('ipfs://')) {
                  const ipfsHash = metadataURI.replace('ipfs://', '');
                  gatewayUrl = `https://gateway.lighthouse.storage/ipfs/${ipfsHash}`;
                }
                
                const metadataResponse = await fetch(gatewayUrl, {
                  signal: AbortSignal.timeout(5000) // 5 second timeout per metadata fetch
                });
                
                if (metadataResponse.ok) {
                  metadata = await metadataResponse.json();
                  
                  // Convert IPFS image URI to HTTP gateway URL if needed
                  if (metadata.image && metadata.image.startsWith('ipfs://')) {
                    const imageHash = metadata.image.replace('ipfs://', '');
                    metadata.image = `https://gateway.lighthouse.storage/ipfs/${imageHash}`;
                  }
                  
                  // Extract PDF URL from metadata and add to onChainData
                  if (onChainData) {
                    // Check multiple possible locations for PDF URL
                    let pdfUrl = metadata.properties?.pdfUrl || 
                                 metadata.image || 
                                 metadata.animation_url;
                    
                    // Convert IPFS URLs if needed
                    if (pdfUrl && pdfUrl.startsWith('ipfs://')) {
                      const ipfsHash = pdfUrl.replace('ipfs://', '');
                      pdfUrl = `https://gateway.lighthouse.storage/ipfs/${ipfsHash}`;
                    }
                    
                    onChainData.pdfUrl = pdfUrl;
                    console.log(`Token ${tokenId} PDF URL:`, pdfUrl);
                  }
                }
              } catch (metadataError) {
                // Silently fail metadata fetch to not block loading
              }
            }

            console.log(`✅ Loaded degree NFT #${tokenId}: ${onChainData?.studentName || 'Unknown'}`);

            return {
              tokenId,
              owner,
              metadataURI,
              onChainData,
              metadata,
            };

          } catch (error) {
            console.error(`❌ Error loading token ${tokenId}:`, error);
            return null;
          }
        })()
      );
    }

    // Wait for all NFTs to load in parallel
    const nftResults = await Promise.all(nftPromises);
    const nfts = nftResults.filter(nft => nft !== null);

    // Sort by token ID descending (newest first)
    nfts.sort((a, b) => b.tokenId - a.tokenId);

    console.log(`📊 Successfully loaded ${nfts.length} degree NFTs`);

    const responseData = {
      success: true,
      nfts,
      totalSupply: totalSupplyNum,
      contract: DEGREE_CONTRACT_ADDRESS,
    };

    // Cache the response
    cachedData = responseData;
    cacheTime = Date.now();

    return NextResponse.json(responseData);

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
