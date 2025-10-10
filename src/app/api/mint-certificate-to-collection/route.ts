import { NextRequest, NextResponse } from 'next/server';
import { ethers } from 'ethers';

// EventCertificateCollection ABI - minimal functions needed
const CERTIFICATE_COLLECTION_ABI = [
  "function mintCertificate(address to, string memory eventName, string memory participantName, string memory eventDate, string memory ipfsHash, string memory pdfUrl, string memory metadataURI) public returns (uint256)",
  "event CertificateMinted(uint256 indexed tokenId, address indexed recipient, string eventName, string ipfsHash, string pdfUrl)"
];

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    // Extract form data
    const pdfFile = formData.get('pdfFile') as File;
    const recipientAddress = formData.get('recipientAddress') as string;
    const eventName = formData.get('eventName') as string;
    const participantName = formData.get('participantName') as string;
    const eventDate = formData.get('eventDate') as string;

    if (!pdfFile) {
      return NextResponse.json({ error: 'PDF file is required' }, { status: 400 });
    }

    if (!recipientAddress || !eventName || !participantName || !eventDate) {
      return NextResponse.json({ 
        error: 'Missing required fields: recipientAddress, eventName, participantName, eventDate' 
      }, { status: 400 });
    }

    // Convert file to buffer for upload
    const arrayBuffer = await pdfFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    console.log('Uploading PDF to IPFS...');
    
    let ipfsHash: string;
    let pdfUrl: string;
    
    try {
      const apiKey = process.env.LIGHTHOUSE_API_KEY;
      
      if (!apiKey) {
        throw new Error('LIGHTHOUSE_API_KEY not configured in environment variables');
      }

      // Create form data for upload
      const formData = new FormData();
      const blob = new Blob([buffer], { type: 'application/pdf' });
      formData.append('file', blob, pdfFile.name);

      // Upload PDF to Lighthouse via HTTP API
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
      
      if (!uploadData || !uploadData.Hash) {
        throw new Error('Failed to upload PDF to IPFS');
      }

      ipfsHash = uploadData.Hash;
      pdfUrl = `${process.env.NEXT_PUBLIC_LIGHTHOUSE_GATEWAY}/${ipfsHash}`;
      
    } catch (error) {
      console.error('PDF upload error:', error);
      throw error;
    }

    console.log('PDF uploaded to IPFS:', pdfUrl);

    // Create metadata for the NFT
    const metadata = {
      name: `${eventName} Certificate - ${participantName}`,
      description: `Certificate of participation for ${eventName} awarded to ${participantName} on ${eventDate}`,
      image: pdfUrl, // Using PDF as the image for now
      external_url: pdfUrl,
      attributes: [
        {
          trait_type: "Event Name",
          value: eventName
        },
        {
          trait_type: "Participant Name", 
          value: participantName
        },
        {
          trait_type: "Event Date",
          value: eventDate
        },
        {
          trait_type: "Certificate Type",
          value: "Event Certificate"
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
            type: "application/pdf"
          }
        ],
        category: "document"
      }
    };

    // Upload metadata to IPFS
    console.log('Uploading metadata to IPFS...');
    
    const apiKey = process.env.LIGHTHOUSE_API_KEY;
    
    if (!apiKey) {
      throw new Error('LIGHTHOUSE_API_KEY not configured');
    }

    // Create form data for metadata upload
    const metadataFormData = new FormData();
    const metadataBlob = new Blob([JSON.stringify(metadata, null, 2)], {
      type: 'application/json',
    });
    metadataFormData.append('file', metadataBlob, `${eventName}-${participantName}-metadata.json`);

    // Upload to Lighthouse
    const metadataResponse = await fetch('https://node.lighthouse.storage/api/v0/add', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: metadataFormData,
    });

    if (!metadataResponse.ok) {
      const errorText = await metadataResponse.text();
      throw new Error(`Lighthouse metadata upload failed: ${errorText}`);
    }

    const metadataData = await metadataResponse.json();
    
    if (!metadataData || !metadataData.Hash) {
      throw new Error('Failed to upload metadata to IPFS');
    }

    const metadataHash = metadataData.Hash;
    const metadataURI = `${process.env.NEXT_PUBLIC_LIGHTHOUSE_GATEWAY}/${metadataHash}`;

    console.log('Metadata uploaded to IPFS:', metadataURI);

    // Set up provider and signer with environment wallet
    const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
    const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY!, provider);
    
    // Set up contract instance
    const contractAddress = process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS!;
    const contract = new ethers.Contract(contractAddress, CERTIFICATE_COLLECTION_ABI, wallet);
    
    try {
      // Check if certificate already exists - would need custom implementation
      // For now we'll skip this check and proceed directly to minting
      
      console.log('Minting certificate NFT using environment wallet...');
      console.log(`Using wallet: ${wallet.address}`);
      
      // Mint the NFT using environment wallet (covers gas fees)
      const tx = await contract.mintCertificate(
        recipientAddress,
        eventName,
        participantName,
        eventDate,
        ipfsHash,
        pdfUrl,
        metadataURI
      );
      
      console.log('Transaction sent:', tx.hash);
      const receipt = await tx.wait();
      console.log('Transaction mined:', receipt.hash);
      
      // Get the token ID from event logs
      let tokenId;
      for (const log of receipt.logs) {
        try {
          const parsedLog = contract.interface.parseLog(log);
          if (parsedLog && parsedLog.name === 'CertificateMinted') {
            tokenId = parsedLog.args[0];
            break;
          }
        } catch (e) {
          // Ignore logs that can't be parsed
        }
      }
      
      if (!tokenId) {
        console.log('Could not find token ID in transaction logs');
        tokenId = 'unknown';
      } else {
        console.log('Minted token ID:', tokenId.toString());
      }
      
      return NextResponse.json({
        success: true,
        message: 'Certificate uploaded to IPFS and minted as NFT successfully',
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
      console.error('Error minting NFT:', error);
      return NextResponse.json({ 
        error: 'Failed to mint certificate NFT',
        details: error.message,
        ipfsHash,
        pdfUrl,
        metadataURI
      }, { status: 500 });
    }
  } catch (error: any) {
    console.error('Error in mint-certificate-to-collection:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error.message 
    }, { status: 500 });
  }
}