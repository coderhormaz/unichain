// API Route: Mint NFT Certificate with Lighthouse IPFS
import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';
import { supabase } from '@/lib/supabase';
import {
  uploadMetadataToLighthouse,
  generateCertificateMetadata,
  getLighthouseGatewayUrl,
} from '@/lib/lighthouse-service';

const CONTRACT_ABI = [
  'function mintCertificate(address recipient, string memory studentName, string memory eventName, string memory issueDate, string memory metadataURI) public returns (uint256)',
  'function totalSupply() public view returns (uint256)',
  'event CertificateMinted(uint256 indexed tokenId, address indexed recipient, string studentName, string eventName, string tokenURI)',
];

interface MintRequest {
  // Student Info
  studentId?: number;
  studentName: string;
  rollNumber?: string;
  recipientAddress: string;
  
  // Event/Certificate Info
  eventName: string;
  eventType?: string;
  eventDate?: string;
  achievement?: string;
  description: string;
  issueDate: string;
  
  // Issuer Info
  issuerName?: string;
  issuerDesignation?: string;
  
  // Optional
  imageUri?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: MintRequest = await request.json();

    // Validation
    if (!body.studentName || !body.eventName || !body.recipientAddress || !body.issueDate) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: studentName, eventName, recipientAddress, issueDate' },
        { status: 400 }
      );
    }

    // Validate Ethereum address
    if (!ethers.isAddress(body.recipientAddress)) {
      return NextResponse.json(
        { success: false, error: 'Invalid Ethereum address' },
        { status: 400 }
      );
    }

    // Get collection from database
    const { data: collections } = await supabase
      .from('certificate_collections')
      .select('*')
      .eq('is_active', true)
      .limit(1);

    if (!collections || collections.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No active certificate collection found' },
        { status: 404 }
      );
    }

    const collection = collections[0];

    // Step 1: Generate metadata
    console.log('📝 Generating certificate metadata...');
    const metadata = generateCertificateMetadata(
      body.studentName,
      body.eventName,
      body.issueDate,
      body.description,
      body.imageUri || 'ipfs://QmDefaultCertificateImage', // You can generate/upload image here
      body.achievement,
      body.issuerName,
      body.issuerDesignation
    );

    // Step 2: Upload metadata to Lighthouse IPFS
    console.log('☁️  Uploading metadata to Lighthouse IPFS...');
    const uploadResult = await uploadMetadataToLighthouse(metadata);

    if (uploadResult.error || !uploadResult.ipfsHash) {
      return NextResponse.json(
        { success: false, error: `Failed to upload metadata: ${uploadResult.error}` },
        { status: 500 }
      );
    }

    console.log('✅ Metadata uploaded:', uploadResult.ipfsHash);

    // Step 3: Save metadata to database
    const { data: metadataRecord, error: metadataError } = await supabase
      .from('certificate_metadata')
      .insert({
        collection_id: collection.id,
        student_id: body.studentId,
        roll_number: body.rollNumber,
        student_name: body.studentName,
        event_name: body.eventName,
        event_type: body.eventType,
        event_date: body.eventDate,
        achievement: body.achievement,
        description: body.description,
        issue_date: body.issueDate,
        issuer_name: body.issuerName,
        issuer_designation: body.issuerDesignation,
        metadata_uri: uploadResult.uri,
        ipfs_hash: uploadResult.ipfsHash,
      })
      .select()
      .single();

    if (metadataError) {
      console.error('❌ Database error:', metadataError);
      return NextResponse.json(
        { success: false, error: 'Failed to save metadata to database' },
        { status: 500 }
      );
    }

    // Step 4: Mint NFT on blockchain
    console.log('⛓️  Minting NFT certificate on blockchain...');
    
    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
    const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
    const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;

    if (!rpcUrl || !privateKey || !contractAddress) {
      return NextResponse.json(
        { success: false, error: 'Blockchain configuration missing' },
        { status: 500 }
      );
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const signer = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);

    // Mint transaction with correct parameters
    const tx = await contract.mintCertificate(
      body.recipientAddress,
      body.studentName,
      body.eventName,
      body.issueDate,
      uploadResult.uri
    );
    console.log('📤 Transaction sent:', tx.hash);

    // Wait for confirmation
    const receipt = await tx.wait();
    console.log('✅ Transaction confirmed in block:', receipt?.blockNumber);

    // Extract token ID from event
    let tokenId: bigint | undefined;
    if (receipt?.logs) {
      for (const log of receipt.logs) {
        try {
          const parsed = contract.interface.parseLog({
            topics: log.topics as string[],
            data: log.data,
          });
          if (parsed?.name === 'CertificateMinted') {
            tokenId = parsed.args[0];
            break;
          }
        } catch (e) {
          // Not our event
        }
      }
    }

    if (!tokenId) {
      // Fallback: get total supply
      tokenId = (await contract.totalSupply()) - BigInt(1);
    }

    // Step 5: Save certificate to database
    const { data: certificate, error: certError } = await supabase
      .from('blockchain_certificates')
      .insert({
        collection_id: collection.id,
        metadata_id: metadataRecord.id,
        token_id: tokenId.toString(),
        recipient_address: body.recipientAddress,
        student_id: body.studentId,
        roll_number: body.rollNumber,
        student_name: body.studentName,
        certificate_type: 'event',
        event_name: body.eventName,
        issue_date: body.issueDate,
        mint_tx_hash: tx.hash,
        mint_block_number: receipt?.blockNumber,
        mint_timestamp: new Date(),
        gas_used: receipt?.gasUsed?.toString(),
        gas_price: receipt?.gasPrice?.toString(),
        token_uri: uploadResult.uri,
        metadata_uri: uploadResult.uri,
        ipfs_hash: uploadResult.ipfsHash,
        status: 'minted',
        is_verified: true,
        verification_date: new Date(),
        metadata_json: metadata,
      })
      .select()
      .single();

    if (certError) {
      console.error('❌ Failed to save certificate:', certError);
    }

    // Step 6: Log transaction
    await supabase.from('blockchain_transactions').insert({
      transaction_type: 'mint',
      tx_hash: tx.hash,
      from_address: signer.address,
      to_address: contractAddress,
      contract_address: contractAddress,
      chain_id: parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || '11155111'),
      block_number: receipt?.blockNumber,
      gas_used: receipt?.gasUsed?.toString(),
      gas_price: receipt?.gasPrice?.toString(),
      status: 'confirmed',
      metadata: {
        tokenId: tokenId.toString(),
        recipient: body.recipientAddress,
        studentName: body.studentName,
        eventName: body.eventName,
      },
      confirmed_at: new Date(),
    });

    // Step 7: Update collection stats
    await supabase.rpc('execute_sql', {
      query: `UPDATE certificate_collections 
              SET total_minted = total_minted + 1 
              WHERE id = '${collection.id}'`,
    });

    console.log('🎉 Certificate minted successfully!');

    return NextResponse.json({
      success: true,
      tokenId: tokenId.toString(),
      transactionHash: tx.hash,
      blockNumber: receipt?.blockNumber,
      ipfsHash: uploadResult.ipfsHash,
      metadataUri: uploadResult.uri,
      gatewayUrl: getLighthouseGatewayUrl(uploadResult.ipfsHash),
      explorerUrl: `${process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL}/tx/${tx.hash}`,
      certificate: certificate,
    });

  } catch (error: any) {
    console.error('❌ Minting error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to mint certificate',
        details: error.toString(),
      },
      { status: 500 }
    );
  }
}

// Get certificate by token ID
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tokenId = searchParams.get('tokenId');

    if (!tokenId) {
      return NextResponse.json(
        { success: false, error: 'Token ID required' },
        { status: 400 }
      );
    }

    const { data: certificate, error } = await supabase
      .from('blockchain_certificates')
      .select('*, certificate_collections(*)')
      .eq('token_id', tokenId)
      .single();

    if (error || !certificate) {
      return NextResponse.json(
        { success: false, error: 'Certificate not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      certificate,
    });

  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
