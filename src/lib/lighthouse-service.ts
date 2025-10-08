// Lighthouse IPFS Storage Service
// Cost-effective alternative to Pinata for NFT metadata storage

interface LighthouseUploadResponse {
  Name: string;
  Hash: string;
  Size: string;
}

interface CertificateMetadata {
  name: string;
  description: string;
  image: string;
  external_url?: string;
  background_color?: string;
  animation_url?: string;
  attributes: Array<{
    trait_type: string;
    value: string | number;
    display_type?: string;
  }>;
}

/**
 * Upload JSON metadata to Lighthouse IPFS
 */
export async function uploadMetadataToLighthouse(
  metadata: CertificateMetadata
): Promise<{ ipfsHash: string; uri: string; error?: string }> {
  try {
    const apiKey = process.env.LIGHTHOUSE_API_KEY;
    
    if (!apiKey) {
      throw new Error('LIGHTHOUSE_API_KEY not configured');
    }

    // Convert metadata to blob
    const blob = new Blob([JSON.stringify(metadata, null, 2)], {
      type: 'application/json',
    });

    // Create FormData
    const formData = new FormData();
    formData.append('file', blob, 'metadata.json');

    // Upload to Lighthouse
    const response = await fetch('https://node.lighthouse.storage/api/v0/add', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Lighthouse upload failed: ${errorText}`);
    }

    const data: LighthouseUploadResponse = await response.json();
    
    const ipfsHash = data.Hash;
    const uri = `ipfs://${ipfsHash}`;
    const gateway = process.env.NEXT_PUBLIC_LIGHTHOUSE_GATEWAY || 'https://gateway.lighthouse.storage/ipfs';
    const gatewayUrl = `${gateway}/${ipfsHash}`;

    console.log('✅ Metadata uploaded to Lighthouse IPFS:', {
      hash: ipfsHash,
      uri,
      gateway: gatewayUrl,
      size: data.Size
    });

    return {
      ipfsHash,
      uri,
    };

  } catch (error: any) {
    console.error('❌ Lighthouse upload error:', error);
    return {
      ipfsHash: '',
      uri: '',
      error: error.message || 'Failed to upload to Lighthouse',
    };
  }
}

/**
 * Upload certificate image to Lighthouse IPFS
 */
export async function uploadImageToLighthouse(
  imageData: Buffer | Blob,
  filename: string = 'certificate.png'
): Promise<{ ipfsHash: string; uri: string; error?: string }> {
  try {
    const apiKey = process.env.LIGHTHOUSE_API_KEY;
    
    if (!apiKey) {
      throw new Error('LIGHTHOUSE_API_KEY not configured');
    }

    const formData = new FormData();
    
    // Handle Buffer or Blob
    if (Buffer.isBuffer(imageData)) {
      const arrayBuffer = imageData.buffer.slice(
        imageData.byteOffset,
        imageData.byteOffset + imageData.byteLength
      ) as ArrayBuffer;
      const blob = new Blob([arrayBuffer], { type: 'image/png' });
      formData.append('file', blob, filename);
    } else {
      formData.append('file', imageData, filename);
    }

    const response = await fetch('https://node.lighthouse.storage/api/v0/add', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Lighthouse image upload failed: ${errorText}`);
    }

    const data: LighthouseUploadResponse = await response.json();
    
    const ipfsHash = data.Hash;
    const uri = `ipfs://${ipfsHash}`;
    const gateway = process.env.NEXT_PUBLIC_LIGHTHOUSE_GATEWAY || 'https://gateway.lighthouse.storage/ipfs';
    const gatewayUrl = `${gateway}/${ipfsHash}`;

    console.log('✅ Image uploaded to Lighthouse IPFS:', {
      hash: ipfsHash,
      uri,
      gateway: gatewayUrl,
      size: data.Size
    });

    return {
      ipfsHash,
      uri,
    };

  } catch (error: any) {
    console.error('❌ Lighthouse image upload error:', error);
    return {
      ipfsHash: '',
      uri: '',
      error: error.message || 'Failed to upload image to Lighthouse',
    };
  }
}

/**
 * Get file from Lighthouse IPFS via gateway
 */
export function getLighthouseGatewayUrl(ipfsHash: string): string {
  const gateway = process.env.NEXT_PUBLIC_LIGHTHOUSE_GATEWAY || 'https://gateway.lighthouse.storage/ipfs';
  return `${gateway}/${ipfsHash.replace('ipfs://', '')}`;
}

/**
 * Check Lighthouse API status
 */
export async function checkLighthouseStatus(): Promise<boolean> {
  try {
    const apiKey = process.env.LIGHTHOUSE_API_KEY;
    
    if (!apiKey) {
      console.error('❌ LIGHTHOUSE_API_KEY not configured');
      return false;
    }

    const response = await fetch('https://node.lighthouse.storage/api/v0/version', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (response.ok) {
      console.log('✅ Lighthouse API is operational');
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('❌ Lighthouse API check failed:', error);
    return false;
  }
}

/**
 * Get storage stats from Lighthouse
 */
export async function getLighthouseStats(): Promise<{
  success: boolean;
  data?: any;
  error?: string;
}> {
  try {
    const apiKey = process.env.LIGHTHOUSE_API_KEY;
    
    if (!apiKey) {
      throw new Error('LIGHTHOUSE_API_KEY not configured');
    }

    const response = await fetch('https://api.lighthouse.storage/api/user/user_data_usage', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch Lighthouse stats');
    }

    const data = await response.json();

    return {
      success: true,
      data,
    };

  } catch (error: any) {
    console.error('❌ Lighthouse stats error:', error);
    return {
      success: false,
      error: error.message || 'Failed to get Lighthouse stats',
    };
  }
}

/**
 * Generate certificate metadata with proper IPFS structure
 */
export function generateCertificateMetadata(
  studentName: string,
  eventName: string,
  issueDate: string,
  description: string,
  imageUri: string,
  achievement?: string,
  issuerName?: string,
  issuerDesignation?: string
): CertificateMetadata {
  // Convert IPFS URI to HTTP gateway URL for better compatibility with block explorers
  let imageUrl = imageUri;
  if (imageUri.startsWith('ipfs://')) {
    const hash = imageUri.replace('ipfs://', '');
    // Use multiple gateway options for better compatibility
    imageUrl = `https://gateway.lighthouse.storage/ipfs/${hash}`;
  }

  // OpenSea/OKX compatible metadata format
  return {
    name: `${eventName} - ${studentName}`,
    description: description || `Certificate of ${eventName} awarded to ${studentName} on ${issueDate}`,
    image: imageUrl, // HTTP URL for better explorer compatibility
    external_url: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/verify`,
    background_color: 'FFFFFF', // White background for OpenSea
    attributes: [
      {
        trait_type: 'Student Name',
        value: studentName,
      },
      {
        trait_type: 'Event Name',
        value: eventName,
      },
      {
        trait_type: 'Issue Date',
        value: issueDate,
        display_type: 'date',
      },
      {
        trait_type: 'Certificate Type',
        value: 'Event Certificate',
      },
      {
        trait_type: 'Blockchain',
        value: 'Ethereum Sepolia',
      },
      {
        trait_type: 'Storage',
        value: 'IPFS/Lighthouse',
      },
      ...(achievement ? [{
        trait_type: 'Achievement',
        value: achievement,
      }] : []),
      ...(issuerName ? [{
        trait_type: 'Issued By',
        value: issuerName,
      }] : []),
      ...(issuerDesignation ? [{
        trait_type: 'Issuer Designation',
        value: issuerDesignation,
      }] : []),
    ],
  };
}

export default {
  uploadMetadataToLighthouse,
  uploadImageToLighthouse,
  getLighthouseGatewayUrl,
  checkLighthouseStatus,
  getLighthouseStats,
  generateCertificateMetadata,
};
