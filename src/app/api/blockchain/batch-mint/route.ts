// API Route: Batch Mint NFT Certificates with Lighthouse
import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';
import { supabase } from '@/lib/supabase';
import {
  uploadMetadataToLighthouse,
  generateCertificateMetadata,
} from '@/lib/lighthouse-service';

// Use EventCertificateCollection ABI
const CONTRACT_ABI = [
  'function mintCertificate(address to, string memory eventName, string memory participantName, string memory eventDate, string memory ipfsHash, string memory pdfUrl, string memory metadataURI) public returns (uint256)',
  'function totalSupply() public view returns (uint256)',
  'function getCertificate(uint256 tokenId) public view returns (tuple(string eventName, string participantName, string eventDate, string ipfsHash, string pdfUrl, address recipient, uint256 mintTimestamp))',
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

    // Setup blockchain connection - Use Certificate Collection contract
    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
    const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
    const contractAddress = process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS;

    if (!rpcUrl || !privateKey || !contractAddress) {
      return NextResponse.json(
        { success: false, error: 'Blockchain configuration missing. Make sure NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS is set.' },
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

        // Step 5: Generate professional PDF certificate and upload to IPFS
        console.log('  📄 Generating professional PDF certificate...');
        const jsPDF = (await import('jspdf')).default;
        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'mm',
          format: 'a4'
        });

        // Professional cream/ivory background
        pdf.setFillColor(252, 250, 245);
        pdf.rect(0, 0, 297, 210, 'F');

        // Elegant outer border - Gold/Bronze
        pdf.setDrawColor(184, 134, 11); // Dark goldenrod
        pdf.setLineWidth(2);
        pdf.rect(10, 10, 277, 190);
        
        // Inner decorative border
        pdf.setDrawColor(218, 165, 32); // Goldenrod
        pdf.setLineWidth(0.5);
        pdf.rect(15, 15, 267, 180);
        
        // Corner decorations (ornamental squares)
        const drawCornerDecoration = (x: number, y: number) => {
          pdf.setFillColor(184, 134, 11);
          const size = 8;
          pdf.rect(x, y, size, size, 'F');
          pdf.setFillColor(218, 165, 32);
          pdf.rect(x + 2, y + 2, size - 4, size - 4, 'F');
        };
        
        drawCornerDecoration(12, 12);
        drawCornerDecoration(277, 12);
        drawCornerDecoration(12, 190);
        drawCornerDecoration(277, 190);

        // Top decorative ribbon background
        pdf.setFillColor(25, 55, 109); // Navy blue
        pdf.rect(40, 25, 217, 22, 'F');
        
        // Gold accent lines on ribbon
        pdf.setDrawColor(218, 165, 32);
        pdf.setLineWidth(1);
        pdf.line(40, 26, 257, 26);
        pdf.line(40, 46, 257, 46);

        // Certificate Title - Dynamic based on type
        const certType = cert.eventType || 'Event Participation';
        let certificateTitle = 'CERTIFICATE OF EXCELLENCE';
        
        if (certType === 'Event Participation') {
          certificateTitle = 'CERTIFICATE OF PARTICIPATION';
        } else if (certType === 'Achievement Award') {
          certificateTitle = 'CERTIFICATE OF ACHIEVEMENT';
        } else if (certType === 'Workshop Completion') {
          certificateTitle = 'CERTIFICATE OF COMPLETION';
        }

        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(24);
        pdf.setFont('helvetica', 'bold');
        pdf.text(certificateTitle, 148.5, 40, { align: 'center' });

        // Decorative seal/badge (circular)
        pdf.setFillColor(184, 134, 11);
        pdf.circle(30, 36, 6, 'F');
        pdf.setFillColor(218, 165, 32);
        pdf.circle(30, 36, 4, 'F');
        pdf.setTextColor(25, 55, 109);
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'bold');
        pdf.text('★', 30, 37.5, { align: 'center' });

        // Mirror seal on right
        pdf.setFillColor(184, 134, 11);
        pdf.circle(267, 36, 6, 'F');
        pdf.setFillColor(218, 165, 32);
        pdf.circle(267, 36, 4, 'F');
        pdf.setTextColor(25, 55, 109);
        pdf.text('★', 267, 37.5, { align: 'center' });

        // "This is to certify that" text
        pdf.setTextColor(60, 60, 60);
        pdf.setFontSize(14);
        pdf.setFont('times', 'italic');
        pdf.text('This is to certify that', 148.5, 68, { align: 'center' });

        // Student Name with dynamic font sizing
        const nameLength = cert.studentName.length;
        if (nameLength > 20) {
          pdf.setFontSize(28);
        } else if (nameLength > 15) {
          pdf.setFontSize(32);
        } else {
          pdf.setFontSize(36);
        }
        
        pdf.setTextColor(25, 55, 109); // Navy blue for name
        pdf.setFont('times', 'bold');
        pdf.text(cert.studentName, 148.5, 90, { align: 'center' });
        
        // Elegant underline for name
        pdf.setDrawColor(184, 134, 11);
        pdf.setLineWidth(0.8);
        const nameWidth = pdf.getTextWidth(cert.studentName);
        pdf.line(148.5 - nameWidth/2 - 10, 93, 148.5 + nameWidth/2 + 10, 93);

        // Achievement description based on certificate type
        let descriptionLine1 = '';
        
        if (certType === 'Event Participation') {
          descriptionLine1 = 'has actively participated in and successfully completed';
        } else if (certType === 'Achievement Award') {
          descriptionLine1 = 'has demonstrated outstanding excellence and achievement in';
        } else if (certType === 'Workshop Completion') {
          descriptionLine1 = 'has successfully completed all requirements of';
        }

        pdf.setTextColor(60, 60, 60);
        pdf.setFontSize(13);
        pdf.setFont('times', 'normal');
        pdf.text(descriptionLine1, 148.5, 108, { align: 'center' });

        // Event name in decorative box
        pdf.setFillColor(240, 240, 235);
        pdf.setDrawColor(184, 134, 11);
        pdf.setLineWidth(0.5);
        pdf.roundedRect(60, 115, 177, 18, 2, 2, 'FD');
        
        // Event name with dynamic font sizing
        pdf.setTextColor(25, 55, 109);
        pdf.setFont('times', 'bold');
        const eventNameLength = cert.eventName.length;
        if (eventNameLength > 40) {
          pdf.setFontSize(14);
        } else if (eventNameLength > 25) {
          pdf.setFontSize(16);
        } else {
          pdf.setFontSize(18);
        }
        pdf.text(cert.eventName, 148.5, 127, { align: 'center' });

        // Recognition text
        pdf.setTextColor(60, 60, 60);
        pdf.setFontSize(11);
        pdf.setFont('times', 'italic');
        pdf.text('In recognition of dedication, commitment, and exemplary performance', 148.5, 145, { align: 'center' });

        // Date section
        const currentDate = new Date(cert.issueDate).toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });

        // Left signature block - Date
        pdf.setTextColor(60, 60, 60);
        pdf.setFontSize(10);
        pdf.setFont('times', 'normal');
        pdf.text('Date of Issue', 70, 168, { align: 'center' });
        pdf.setDrawColor(100, 100, 100);
        pdf.setLineWidth(0.3);
        pdf.line(45, 172, 95, 172);
        pdf.setFont('times', 'bold');
        pdf.setFontSize(11);
        pdf.text(currentDate, 70, 178, { align: 'center' });

        // Right signature block
        pdf.setFont('times', 'normal');
        pdf.setFontSize(10);
        pdf.text('Authorized Signatory', 227, 168, { align: 'center' });
        pdf.line(202, 172, 252, 172);
        pdf.setFont('times', 'bold');
        pdf.setFontSize(11);
        pdf.text(cert.issuerDesignation || 'Director', 227, 178, { align: 'center' });
        pdf.setFont('times', 'italic');
        pdf.setFontSize(9);
        pdf.text('Your Organization', 227, 183, { align: 'center' });

        // Certificate ID
        pdf.setTextColor(120, 120, 120);
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`Certificate ID: CERT-${Date.now()}`, 148.5, 195, { align: 'center' });

        // Blockchain verification notice
        pdf.setFontSize(7);
        pdf.setTextColor(100, 100, 100);
        pdf.text('This certificate is verified on Ethereum Blockchain', 148.5, 200, { align: 'center' });

        const pdfBlob = pdf.output('blob');
        
        // Upload PDF to IPFS
        console.log('  ☁️  Uploading PDF to IPFS...');
        const fs = await import('fs');
        const path = await import('path');
        const os = await import('os');
        const lighthouse = await import('@lighthouse-web3/sdk');
        
        const tempDir = os.tmpdir();
        const tempFilePath = path.join(tempDir, `cert-${Date.now()}.pdf`);
        const buffer = Buffer.from(await pdfBlob.arrayBuffer());
        fs.writeFileSync(tempFilePath, buffer);
        
        const pdfUploadResponse = await lighthouse.default.upload(
          tempFilePath,
          process.env.LIGHTHOUSE_API_KEY!
        );
        
        fs.unlinkSync(tempFilePath);
        
        const pdfIpfsHash = pdfUploadResponse.data.Hash;
        const pdfUrl = `${process.env.NEXT_PUBLIC_LIGHTHOUSE_GATEWAY}/${pdfIpfsHash}`;
        
        console.log('  📄 PDF uploaded to IPFS:', pdfUrl);

        // Step 6: Mint NFT on blockchain with EventCertificateCollection signature
        console.log('  ⛓️  Minting NFT on blockchain...');
        const tx = await contract.mintCertificate(
          cert.recipientAddress,  // to
          cert.eventName,         // eventName
          cert.studentName,       // participantName
          cert.issueDate,         // eventDate
          pdfIpfsHash,           // ipfsHash
          pdfUrl,                // pdfUrl
          uploadResult.uri       // metadataURI
        );
        const receipt = await tx.wait();

        // Get token ID from the transaction receipt
        let tokenId;
        for (const log of receipt.logs) {
          try {
            const parsedLog = contract.interface.parseLog(log);
            if (parsedLog && parsedLog.name === 'CertificateMinted') {
              tokenId = parsedLog.args[0].toString();
              break;
            }
          } catch (e) {
            // Ignore logs that can't be parsed
          }
        }
        
        if (!tokenId) {
          // Fallback: use totalSupply
          tokenId = ((await contract.totalSupply()) - BigInt(1)).toString();
        }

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
