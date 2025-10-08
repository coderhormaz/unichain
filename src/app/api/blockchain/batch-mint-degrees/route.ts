// API Route: Batch Mint Degree NFT Certificates with Lighthouse
import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';
import { supabase } from '@/lib/supabase';
import {
  uploadMetadataToLighthouse,
  generateCertificateMetadata,
} from '@/lib/lighthouse-service';

const DEGREE_CONTRACT_ABI = [
  'function mintDegreeCertificate(address recipient, string memory studentName, string memory degreeProgram, string memory specialization, uint256 graduationYear, string memory gpa, string memory issueDate, string memory metadataURI) public returns (uint256)',
  'function totalSupply() public view returns (uint256)',
  'function getDegreeCertificate(uint256 tokenId) public view returns (string memory studentName, string memory degreeProgram, string memory specialization, uint256 graduationYear, string memory gpa, string memory issueDate, uint256 timestamp)',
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

    // Use dedicated degree contract address
    // Prioritize environment variable for degree contract, then fall back to database
    const contractAddress = process.env.NEXT_PUBLIC_DEGREE_CONTRACT_ADDRESS || 
                           collections.contract_address;
    const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;

    if (!privateKey) {
      return NextResponse.json(
        { success: false, error: 'DEPLOYER_PRIVATE_KEY not configured in environment variables' },
        { status: 500 }
      );
    }

    if (!contractAddress) {
      return NextResponse.json(
        { success: false, error: 'Degree contract address not found. Please configure NEXT_PUBLIC_DEGREE_CONTRACT_ADDRESS in .env' },
        { status: 500 }
      );
    }

    if (!rpcUrl) {
      return NextResponse.json(
        { success: false, error: 'RPC URL not configured. Please configure NEXT_PUBLIC_RPC_URL in .env' },
        { status: 500 }
      );
    }

    // Setup blockchain connection
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(contractAddress, DEGREE_CONTRACT_ABI, wallet);

    const results = [];
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < body.degrees.length; i++) {
      const degree = body.degrees[i];
      console.log(`\n🎓 Processing degree ${i + 1}/${body.degrees.length}: ${degree.studentName}`);

      try {
        // Step 1: Generate degree certificate image as PNG
        console.log('  🎨 Generating degree certificate PNG image...');
        const { generateDegreeCertificatePNG } = await import('@/lib/certificate-image-generator');
        
        const certificateImageBuffer = await generateDegreeCertificatePNG({
          studentName: degree.studentName,
          degreeProgram: degree.degreeProgram,
          specialization: degree.specialization,
          graduationYear: degree.graduationYear,
          gpa: degree.gpa,
          honors: degree.honors,
          issueDate: degree.issueDate,
          issuerName: degree.issuerName || 'Registrar',
          issuerDesignation: degree.issuerDesignation || 'Controller of Examinations',
        });

        // Step 2: Upload degree certificate image to IPFS
        console.log('  📸 Uploading degree certificate PNG to IPFS...');
        const { uploadImageToLighthouse } = await import('@/lib/lighthouse-service');
        const imageUploadResult = await uploadImageToLighthouse(
          certificateImageBuffer,
          `degree-${degree.studentName.replace(/\s+/g, '-').toLowerCase()}-${degree.graduationYear}.png`
        );

        let imageUri = 'ipfs://QmDefaultDegreeCertificateImage'; // Fallback
        if (imageUploadResult.ipfsHash) {
          imageUri = imageUploadResult.uri;
          console.log('  ✅ Image uploaded:', imageUri);
        } else {
          console.log('  ⚠️  Image upload failed, using placeholder');
        }

        // Step 3: Generate metadata for degree certificate
        const baseMetadata = generateCertificateMetadata(
          degree.studentName,
          `${degree.degreeProgram} in ${degree.specialization}`,
          degree.issueDate,
          degree.description,
          imageUri, // Use uploaded image URI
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

        // Step 4: Upload metadata to Lighthouse
        console.log('  ☁️  Uploading metadata to Lighthouse...');
        const uploadResult = await uploadMetadataToLighthouse(metadata);
        
        if (uploadResult.error || !uploadResult.ipfsHash) {
          throw new Error(`IPFS upload failed: ${uploadResult.error}`);
        }
        
        console.log('  ✅ Metadata uploaded:', uploadResult.uri);

        // Step 5: Mint NFT on blockchain using the correct degree contract function
        console.log('  ⛓️  Minting degree NFT on blockchain...');
        const tx = await contract.mintDegreeCertificate(
          degree.recipientAddress,
          degree.studentName,
          degree.degreeProgram,
          degree.specialization,
          degree.graduationYear,
          degree.gpa.toString(),
          degree.issueDate,
          uploadResult.uri
        );

        console.log('  ⏳ Transaction sent:', tx.hash);
        const receipt = await tx.wait();
        console.log(`  ✅ Transaction confirmed in block ${receipt.blockNumber}`);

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
          metadataURI: uploadResult.uri,
          imageURI: imageUri,
          imageIPFSHash: imageUploadResult.ipfsHash || null,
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
