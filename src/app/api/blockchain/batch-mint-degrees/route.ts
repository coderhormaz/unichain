// API Route: Batch Mint Degree NFT Certificates with Lighthouse
import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';
import { supabase } from '@/lib/supabase';
import {
  uploadMetadataToLighthouse,
  generateCertificateMetadata,
} from '@/lib/lighthouse-service';

const CONTRACT_ABI = [
  'function mintCertificate(address recipient, string memory studentName, string memory eventName, string memory issueDate, string memory metadataURI) public returns (uint256)',
  'function totalSupply() public view returns (uint256)',
];

interface DegreeRequest {
  studentId?: number;
  studentName: string;
  rollNumber?: string;
  recipientAddress: string;
  degreeProgram: string;
  specialization: string;
  graduationYear: number;
  gpa: number;
  honors: string;
  description: string;
  issueDate: string;
  issuerName?: string;
  issuerDesignation?: string;
}

interface BatchMintRequest {
  degrees: DegreeRequest[];
}

export async function POST(request: NextRequest) {
  try {
    const body: BatchMintRequest = await request.json();

    if (!body.degrees || !Array.isArray(body.degrees) || body.degrees.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No degrees provided' },
        { status: 400 }
      );
    }

    // Limit batch size
    const MAX_BATCH_SIZE = 50;
    if (body.degrees.length > MAX_BATCH_SIZE) {
      return NextResponse.json(
        { success: false, error: `Maximum batch size is ${MAX_BATCH_SIZE} degrees` },
        { status: 400 }
      );
    }

    console.log(`🎓 Starting batch mint for ${body.degrees.length} degree certificates...`);

    // Get active degree collection (separate from event certificates)
    const { data: collections } = await supabase
      .from('certificate_collections')
      .select('*')
      .eq('is_active', true)
      .eq('collection_type', 'degree') // Filter for degree collection
      .single();

    if (!collections) {
      return NextResponse.json(
        { success: false, error: 'No active degree certificate collection found. Please run database setup first.' },
        { status: 400 }
      );
    }

    // Use the event contract address for now since they share the same contract
    // The database stores them separately for organization purposes
    const { data: eventCollection } = await supabase
      .from('certificate_collections')
      .select('contract_address')
      .eq('is_active', true)
      .eq('collection_type', 'event')
      .single();

    const contractAddress = eventCollection?.contract_address || collections.contract_address;
    const privateKey = process.env.WALLET_PRIVATE_KEY;
    const rpcUrl = process.env.RPC_URL || 'https://sepolia.infura.io/v3/YOUR_INFURA_KEY';

    if (!privateKey) {
      return NextResponse.json(
        { success: false, error: 'Wallet private key not configured' },
        { status: 500 }
      );
    }

    // Setup blockchain connection
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, wallet);

    const results = [];
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < body.degrees.length; i++) {
      const degree = body.degrees[i];
      console.log(`\n🎓 Processing degree ${i + 1}/${body.degrees.length}: ${degree.studentName}`);

      try {
        // Generate a placeholder image URI (you can generate actual degree images later)
        const placeholderImage = 'https://gateway.lighthouse.storage/ipfs/QmYourDegreeImageHash';
        
        // Generate metadata for degree certificate using the correct function signature
        const baseMetadata = generateCertificateMetadata(
          degree.studentName,
          `${degree.degreeProgram} - ${degree.specialization}`,
          degree.issueDate,
          degree.description,
          placeholderImage,
          degree.honors,
          degree.issuerName || 'Registrar',
          degree.issuerDesignation || 'Controller of Examinations'
        );

        // Enhance metadata with degree-specific attributes
        const metadata = {
          ...baseMetadata,
          attributes: [
            ...baseMetadata.attributes,
            {
              trait_type: 'Certificate Type',
              value: 'Academic Degree',
            },
            {
              trait_type: 'Degree Program',
              value: degree.degreeProgram,
            },
            {
              trait_type: 'Specialization',
              value: degree.specialization,
            },
            {
              trait_type: 'Graduation Year',
              value: degree.graduationYear.toString(),
              display_type: 'number'
            },
            {
              trait_type: 'CGPA',
              value: degree.gpa.toString(),
              display_type: 'number'
            },
            {
              trait_type: 'Academic Honors',
              value: degree.honors,
            },
          ],
        };

        // Upload metadata to Lighthouse
        console.log(`📤 Uploading metadata to Lighthouse...`);
        const metadataURI = await uploadMetadataToLighthouse(metadata);
        console.log(`✅ Metadata uploaded: ${metadataURI}`);

        // Mint NFT on blockchain
        console.log(`⛓️  Minting NFT on blockchain...`);
        const tx = await contract.mintCertificate(
          degree.recipientAddress,
          degree.studentName,
          `${degree.degreeProgram} in ${degree.specialization}`,
          degree.issueDate,
          metadataURI
        );

        console.log(`⏳ Transaction sent: ${tx.hash}`);
        const receipt = await tx.wait();
        console.log(`✅ Transaction confirmed in block ${receipt.blockNumber}`);

        // Get token ID from logs
        const totalSupply = await contract.totalSupply();
        const tokenId = totalSupply.toString();

        results.push({
          success: true,
          studentName: degree.studentName,
          degreeProgram: degree.degreeProgram,
          specialization: degree.specialization,
          tokenId,
          transactionHash: tx.hash,
          metadataURI,
        });

        successCount++;
      } catch (error: any) {
        console.error(`❌ Error minting degree for ${degree.studentName}:`, error);
        results.push({
          success: false,
          studentName: degree.studentName,
          error: error.message || 'Unknown error',
        });
        failCount++;
      }
    }

    return NextResponse.json({
      success: true,
      total: body.degrees.length,
      successful: successCount,
      failed: failCount,
      results,
      message: `Successfully minted ${successCount} out of ${body.degrees.length} degree certificates`,
    });
  } catch (error: any) {
    console.error('❌ Batch mint error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to mint degree certificates',
      },
      { status: 500 }
    );
  }
}
