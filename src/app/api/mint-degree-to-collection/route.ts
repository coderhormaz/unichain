// API Route: Mint Degree Certificate to Unified Collection
import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { generateDegreeCertificatePDF } from '@/lib/unified-degree-generator-server';
import { uploadMetadataToLighthouse, uploadImageToLighthouse } from '@/lib/lighthouse-service';

// Event Certificate Collection Contract ABI (works for both events and degrees)
const COLLECTION_ABI = [
  'function mintCertificate(address to, string memory eventName, string memory participantName, string memory eventDate, string memory ipfsHash, string memory pdfUrl, string memory metadataURI) public returns (uint256)',
  'function totalSupply() public view returns (uint256)',
  'function certificates(uint256 tokenId) public view returns (string eventName, string participantName, string eventDate, string ipfsHash, string pdfUrl, address recipient, uint256 mintTimestamp)',
];

export async function POST(request: NextRequest) {
  try {
    console.log('========== DEGREE MINTING API CALLED ==========');
    const body = await request.json();
    const { studentName, degreeProgram, specialization, graduationYear, gpa, recipientAddress } = body;

    console.log('Request body:', JSON.stringify(body, null, 2));
    console.log('Minting degree certificate for:', studentName);

    // Validate inputs
    if (!studentName || !degreeProgram || !recipientAddress) {
      return NextResponse.json({
        error: 'Missing required fields: studentName, degreeProgram, recipientAddress'
      }, { status: 400 });
    }

    if (!ethers.isAddress(recipientAddress)) {
      return NextResponse.json({
        error: 'Invalid Ethereum address'
      }, { status: 400 });
    }

    // Generate PDF on server side
    console.log('Generating degree certificate PDF...');
    const pdf = generateDegreeCertificatePDF({
      studentName,
      degreeProgram,
      specialization: specialization || '',
      graduationYear: graduationYear || new Date().getFullYear(),
      gpa: parseFloat(gpa) || 0.00,
      issueDate: new Date().toISOString().split('T')[0]
    });
    
    // Convert jsPDF to Buffer for Node.js
    const pdfBuffer = Buffer.from(pdf.output('arraybuffer'));

    // Upload PDF to IPFS using Lighthouse HTTP API
    console.log('Uploading PDF to IPFS...');
    
    let ipfsHash: string;
    let pdfUrl: string;
    
    try {
      const apiKey = process.env.LIGHTHOUSE_API_KEY;
      
      if (!apiKey) {
        throw new Error('LIGHTHOUSE_API_KEY not configured in environment variables');
      }

      console.log('Lighthouse API Key present:', !!apiKey);
      console.log('Uploading PDF buffer, size:', pdfBuffer.length, 'bytes');
      
      // Create form data for upload
      const formData = new FormData();
      const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
      formData.append('file', blob, `degree-cert-${studentName}-${Date.now()}.pdf`);

      // Upload to Lighthouse via HTTP API
      const uploadResponse = await fetch('https://node.lighthouse.storage/api/v0/add', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
        body: formData,
      });

      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text();
        throw new Error(`Lighthouse upload failed (${uploadResponse.status}): ${errorText}`);
      }

      const uploadData = await uploadResponse.json();
      console.log('Upload response:', uploadData);
      
      if (!uploadData || !uploadData.Hash) {
        throw new Error('Invalid response from Lighthouse: ' + JSON.stringify(uploadData));
      }

      ipfsHash = uploadData.Hash;
      pdfUrl = `${process.env.NEXT_PUBLIC_LIGHTHOUSE_GATEWAY}/${ipfsHash}`;
      
      console.log('PDF uploaded successfully. IPFS Hash:', ipfsHash);
      console.log('PDF URL:', pdfUrl);
      
    } catch (error: any) {
      console.error('Lighthouse upload error:', error);
      console.error('Error details:', error.message, error.stack);
      
      return NextResponse.json({
        error: 'Failed to upload PDF to IPFS',
        details: error.message || 'Unknown error',
        lighthouse_key_present: !!process.env.LIGHTHOUSE_API_KEY
      }, { status: 500 });
    }

    console.log('PDF uploaded to IPFS:', pdfUrl);

    // Create metadata for the NFT
    const issueDate = new Date().toISOString().split('T')[0];
    
    const metadata = {
      name: `${degreeProgram} - ${studentName}`,
      description: `Degree Certificate for ${studentName}, ${degreeProgram} with specialization in ${specialization}. Graduated in ${graduationYear} with GPA ${gpa}`,
      image: pdfUrl, // The PDF itself serves as the image
      external_url: pdfUrl,
      animation_url: pdfUrl, // Some marketplaces use this for documents
      attributes: [
        {
          trait_type: "Student Name",
          value: studentName
        },
        {
          trait_type: "Degree Program", 
          value: degreeProgram
        },
        {
          trait_type: "Specialization",
          value: specialization || 'N/A'
        },
        {
          trait_type: "Graduation Year",
          value: graduationYear,
          display_type: "number"
        },
        {
          trait_type: "GPA",
          value: gpa
        },
        {
          trait_type: "Issue Date",
          value: issueDate
        },
        {
          trait_type: "Certificate Type",
          value: "Degree Certificate"
        },
        {
          trait_type: "File Type",
          value: "PDF"
        }
      ],
      properties: {
        files: [
          {
            uri: pdfUrl,
            type: "application/pdf",
            name: `${studentName}_Degree_Certificate.pdf`
          }
        ],
        category: "degree",
        pdfUrl: pdfUrl // Store PDF URL in properties for easy access
      }
    };

    // Upload metadata to IPFS using Lighthouse service
    console.log('Uploading metadata to IPFS...');
    const metadataUploadResult = await uploadMetadataToLighthouse(metadata);

    if (metadataUploadResult.error) {
      throw new Error(`Metadata upload failed: ${metadataUploadResult.error}`);
    }

    const metadataHash = metadataUploadResult.ipfsHash;
    // Use ipfs:// protocol for NFT standards compatibility
    const metadataURI = `ipfs://${metadataHash}`;
    const metadataGatewayURL = `${process.env.NEXT_PUBLIC_LIGHTHOUSE_GATEWAY}/${metadataHash}`;

    console.log('Metadata uploaded to IPFS (Gateway):', metadataGatewayURL);
    console.log('Metadata URI for contract:', metadataURI);

    // Set up provider and signer with environment wallet
    const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
    const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY!, provider);
    
    // Set up contract instance for degree collection
    const contractAddress = process.env.NEXT_PUBLIC_DEGREE_COLLECTION_ADDRESS || 
                           process.env.NEXT_PUBLIC_DEGREE_CONTRACT_ADDRESS || 
                           '0x5adec22Cf887974C96CA5faF93428657c0496C30';
    
    if (!contractAddress || contractAddress === '0x5adec22Cf887974C96CA5faF93428657c0496C30') {
      console.log('⚠️ Using default contract address. Please set NEXT_PUBLIC_DEGREE_COLLECTION_ADDRESS in .env');
    }
    
    const contract = new ethers.Contract(contractAddress, COLLECTION_ABI, wallet);
    
    console.log('Minting degree certificate NFT using environment wallet...');
    console.log(`Using wallet: ${wallet.address}`);
    console.log(`Contract: ${contractAddress}`);
    
    // Format degree info as event name (for the certificate collection)
    const eventName = `${degreeProgram} - ${graduationYear}`;
    const participantName = studentName;
    const eventDate = issueDate;
    
    // Mint using EventCertificateCollection.mintCertificate()
    const tx = await contract.mintCertificate(
      recipientAddress,     // to
      eventName,            // eventName (degree info)
      participantName,      // participantName (student name)
      eventDate,            // eventDate (issue date)
      ipfsHash,             // ipfsHash
      pdfUrl,               // pdfUrl
      metadataURI           // metadataURI
    );
    
    console.log('Transaction sent:', tx.hash);
    const receipt = await tx.wait();
    console.log('Transaction mined:', receipt.hash);
    
    // Get the token ID from event logs
    let tokenId;
    for (const log of receipt.logs) {
      try {
        const parsedLog = contract.interface.parseLog(log);
        if (parsedLog && parsedLog.name === 'DegreeCertificateMinted') {
          tokenId = parsedLog.args[0];
          break;
        }
      } catch (e) {
        // Ignore logs that can't be parsed
      }
    }
    
    if (!tokenId) {
      console.log('Could not find token ID in transaction logs, using totalSupply');
      try {
        tokenId = await contract.totalSupply();
      } catch (e) {
        tokenId = 'unknown';
      }
    } else {
      console.log('Minted token ID:', tokenId.toString());
    }
    
    return NextResponse.json({
      success: true,
      message: 'Degree certificate uploaded to IPFS and minted as NFT successfully',
      data: {
        tokenId: tokenId.toString(),
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        ipfsHash,
        pdfUrl,
        metadataURI,
        contractAddress
      }
    });
  } catch (error: any) {
    console.error('========== ERROR MINTING DEGREE NFT ==========');
    console.error('Error type:', error.constructor.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Full error:', error);
    
    return NextResponse.json({ 
      error: 'Failed to mint degree certificate NFT',
      details: error.message,
      errorType: error.constructor.name,
      stack: error.stack
    }, { status: 500 });
  }
}
