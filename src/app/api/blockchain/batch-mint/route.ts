// API Route: Batch Mint NFT Certificates with Lighthouse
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

interface CertificateRequest {
  studentId?: number;
  studentName: string;
  rollNumber?: string;
  recipientAddress: string;
  eventName: string;
  eventType?: string;
  eventDate?: string;
  achievement?: string;
  description: string;
  issueDate: string;
  issuerName?: string;
  issuerDesignation?: string;
}

interface BatchMintRequest {
  certificates: CertificateRequest[];
}

export async function POST(request: NextRequest) {
  try {
    const body: BatchMintRequest = await request.json();

    if (!body.certificates || !Array.isArray(body.certificates) || body.certificates.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No certificates provided' },
        { status: 400 }
      );
    }

    // Limit batch size
    const MAX_BATCH_SIZE = 50;
    if (body.certificates.length > MAX_BATCH_SIZE) {
      return NextResponse.json(
        { success: false, error: `Maximum batch size is ${MAX_BATCH_SIZE} certificates` },
        { status: 400 }
      );
    }

    console.log(`🚀 Starting batch mint for ${body.certificates.length} certificates...`);

    // Get active collection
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

    // Setup blockchain connection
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

    const results: Array<{
      success: boolean;
      studentName: string;
      tokenId?: string;
      txHash?: string;
      error?: string;
    }> = [];

    let successCount = 0;
    let failureCount = 0;

    // Process each certificate
    for (let i = 0; i < body.certificates.length; i++) {
      const cert = body.certificates[i];
      console.log(`\n[${i + 1}/${body.certificates.length}] Processing ${cert.studentName}...`);

      try {
        // Validate
        if (!cert.studentName || !cert.eventName || !cert.recipientAddress || !cert.issueDate) {
          throw new Error('Missing required fields');
        }

        if (!ethers.isAddress(cert.recipientAddress)) {
          throw new Error('Invalid Ethereum address');
        }

        // Step 1: Generate certificate image as PNG (better for blockchain explorers)
        console.log('  🎨 Generating certificate PNG image...');
        const { generateCertificatePNG } = await import('@/lib/certificate-image-generator');
        
        const certificateImageBuffer = await generateCertificatePNG({
          studentName: cert.studentName,
          eventName: cert.eventName,
          issueDate: cert.issueDate,
          achievement: cert.achievement,
          issuerName: cert.issuerName,
        });

        // Step 2: Upload certificate image to IPFS
        console.log('  📸 Uploading certificate PNG to IPFS...');
        const { uploadImageToLighthouse } = await import('@/lib/lighthouse-service');
        const imageUploadResult = await uploadImageToLighthouse(
          certificateImageBuffer,
          `certificate-${cert.studentName.replace(/\s+/g, '-').toLowerCase()}.png`
        );

        let imageUri = 'ipfs://QmDefaultCertificateImage'; // Fallback
        if (imageUploadResult.ipfsHash) {
          imageUri = imageUploadResult.uri;
          console.log('  ✅ Image uploaded:', imageUri);
        } else {
          console.log('  ⚠️  Image upload failed, using placeholder');
        }

        // Step 3: Generate and upload metadata with image
        const metadata = generateCertificateMetadata(
          cert.studentName,
          cert.eventName,
          cert.issueDate,
          cert.description,
          imageUri, // Use uploaded image URI
          cert.achievement,
          cert.issuerName,
          cert.issuerDesignation
        );

        console.log('  ☁️  Uploading metadata to Lighthouse...');
        const uploadResult = await uploadMetadataToLighthouse(metadata);

        if (uploadResult.error || !uploadResult.ipfsHash) {
          throw new Error(`IPFS upload failed: ${uploadResult.error}`);
        }

        // Step 4: Save metadata with image hash
        const { data: metadataRecord } = await supabase
          .from('certificate_metadata')
          .insert({
            collection_id: collection.id,
            student_id: cert.studentId,
            roll_number: cert.rollNumber,
            student_name: cert.studentName,
            event_name: cert.eventName,
            event_type: cert.eventType,
            event_date: cert.eventDate,
            achievement: cert.achievement,
            description: cert.description,
            issue_date: cert.issueDate,
            issuer_name: cert.issuerName,
            issuer_designation: cert.issuerDesignation,
            metadata_uri: uploadResult.uri,
            ipfs_hash: uploadResult.ipfsHash,
            image_uri: imageUri,
            image_ipfs_hash: imageUploadResult.ipfsHash || null,
          })
          .select()
          .single();

        // Step 5: Mint NFT on blockchain
        console.log('  ⛓️  Minting NFT on blockchain...');
        const tx = await contract.mintCertificate(
          cert.recipientAddress,
          cert.studentName,
          cert.eventName,
          cert.issueDate,
          uploadResult.uri
        );
        const receipt = await tx.wait();

        // Get token ID
        const tokenId = ((await contract.totalSupply()) - BigInt(1)).toString();

        // Step 6: Save certificate to database
        await supabase.from('blockchain_certificates').insert({
          collection_id: collection.id,
          metadata_id: metadataRecord?.id,
          token_id: tokenId,
          recipient_address: cert.recipientAddress,
          student_id: cert.studentId,
          roll_number: cert.rollNumber,
          student_name: cert.studentName,
          certificate_type: 'event',
          event_name: cert.eventName,
          issue_date: cert.issueDate,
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
          metadata_json: metadata,
        });

        // Log transaction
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
            tokenId,
            recipient: cert.recipientAddress,
            studentName: cert.studentName,
            eventName: cert.eventName,
          },
          confirmed_at: new Date(),
        });

        console.log(`  ✅ Success! Token ID: ${tokenId}`);
        results.push({
          success: true,
          studentName: cert.studentName,
          tokenId,
          txHash: tx.hash,
        });
        successCount++;

      } catch (error: any) {
        console.error(`  ❌ Error:`, error.message);
        results.push({
          success: false,
          studentName: cert.studentName,
          error: error.message,
        });
        failureCount++;
      }

      // Small delay between mints to avoid rate limits
      if (i < body.certificates.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // Update collection stats
    if (successCount > 0) {
      await supabase
        .from('certificate_collections')
        .update({ total_minted: collection.total_minted + successCount })
        .eq('id', collection.id);
    }

    console.log(`\n🎉 Batch mint complete: ${successCount} success, ${failureCount} failed`);

    return NextResponse.json({
      success: failureCount === 0,
      totalProcessed: body.certificates.length,
      successCount,
      failureCount,
      results,
    });

  } catch (error: any) {
    console.error('❌ Batch mint error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Batch mint failed',
      },
      { status: 500 }
    );
  }
}
