// Blockchain service for automated certificate minting
import { ethers } from 'ethers';

const CONTRACT_ABI = [
  "function mintCertificate(address recipient, string studentName, string eventName, string achievement, string tokenURI, string ipfsHash) public returns (uint256)",
  "function batchMintCertificates(address[] recipients, string[] studentNames, string[] eventNames, string[] achievements, string[] tokenURIs, string[] ipfsHashes) public returns (uint256[])",
  "function getCertificateDetails(uint256 tokenId) public view returns (string studentName, string eventName, string achievement, uint256 issueDate, address recipient, string ipfsHash)",
  "function verifyCertificate(uint256 tokenId) public view returns (bool)",
  "function getStudentCertificates(address student) public view returns (uint256[])",
  "function totalSupply() public view returns (uint256)",
  "event CertificateMinted(uint256 indexed tokenId, address indexed recipient, string studentName, string eventName, string ipfsHash)"
];

export interface CertificateData {
  studentName: string;
  studentEmail?: string;
  eventName: string;
  issueDate: string;
  description?: string;
  recipientAddress?: string;
}

export interface MintResult {
  success: boolean;
  tokenId?: number;
  transactionHash?: string;
  error?: string;
}

export interface BatchMintResult {
  success: boolean;
  tokenIds?: number[];
  transactionHash?: string;
  failedIndices?: number[];
  error?: string;
}

/**
 * Get provider and signer using server-side private key
 */
function getProviderAndSigner() {
  const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || 'https://sepolia.unichain.org';
  const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
  
  if (!privateKey) {
    throw new Error('DEPLOYER_PRIVATE_KEY not configured in environment variables');
  }

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const signer = new ethers.Wallet(privateKey, provider);
  
  return { provider, signer };
}

/**
 * Get contract instance
 */
function getContract() {
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    throw new Error('CONTRACT_ADDRESS not configured in environment variables');
  }

  const { signer } = getProviderAndSigner();
  return new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
}

/**
 * Generate metadata JSON for certificate
 */
export function generateCertificateMetadata(data: CertificateData): object {
  return {
    name: `Certificate - ${data.studentName}`,
    description: data.description || `Certificate of ${data.eventName} awarded to ${data.studentName}`,
    image: "", // Will be uploaded to IPFS
    attributes: [
      {
        trait_type: "Student Name",
        value: data.studentName
      },
      {
        trait_type: "Event Name",
        value: data.eventName
      },
      {
        trait_type: "Issue Date",
        value: data.issueDate
      },
      {
        trait_type: "Type",
        value: "Event Certificate"
      }
    ]
  };
}

/**
 * Upload metadata to IPFS using Lighthouse
 */
export async function uploadMetadata(metadata: object): Promise<string> {
  try {
    // Dynamic import to avoid issues with server-side code
    const { uploadMetadataToLighthouse } = await import('./lighthouse-service');
    
    const result = await uploadMetadataToLighthouse(metadata as any);
    
    if (result.error || !result.uri) {
      console.warn('Failed to upload to Lighthouse, using fallback');
      // Fallback to data URI if Lighthouse fails
      const jsonString = JSON.stringify(metadata);
      const base64 = Buffer.from(jsonString).toString('base64');
      return `data:application/json;base64,${base64}`;
    }
    
    return result.uri;
  } catch (error) {
    console.error('Error uploading metadata:', error);
    // Fallback to data URI
    const jsonString = JSON.stringify(metadata);
    const base64 = Buffer.from(jsonString).toString('base64');
    return `data:application/json;base64,${base64}`;
  }
}

/**
 * Mint a single certificate NFT
 */
export async function mintCertificate(data: CertificateData): Promise<MintResult> {
  try {
    const contract = getContract();
    
    // Generate recipient address (create new wallet if not provided)
    let recipientAddress = data.recipientAddress;
    if (!recipientAddress) {
      const newWallet = ethers.Wallet.createRandom();
      recipientAddress = newWallet.address;
      console.log(`Generated new wallet for ${data.studentName}:`, recipientAddress);
      console.log(`Private key (save this securely):`, newWallet.privateKey);
    }

    // Generate and upload metadata
    const metadata = generateCertificateMetadata(data);
    const metadataURI = await uploadMetadata(metadata);
    
    // Extract IPFS hash from metadata URI (format: ipfs://QmHash or https://gateway.../ipfs/QmHash)
    let ipfsHash = '';
    if (typeof metadataURI === 'string') {
      if (metadataURI.startsWith('ipfs://')) {
        ipfsHash = metadataURI.replace('ipfs://', '');
      } else if (metadataURI.includes('/ipfs/')) {
        ipfsHash = metadataURI.split('/ipfs/')[1];
      } else {
        ipfsHash = metadataURI;
      }
    }

    console.log(`Minting certificate for ${data.studentName} to ${recipientAddress}...`);

    // Mint the certificate with all required parameters
    const tx = await contract.mintCertificate(
      recipientAddress,
      data.studentName,
      data.eventName,
      data.description || `Certificate of ${data.eventName}`, // achievement
      metadataURI,
      ipfsHash
    );

    console.log(`Transaction sent: ${tx.hash}`);
    const receipt = await tx.wait();
    console.log(`Transaction confirmed in block ${receipt.blockNumber}`);

    // Extract token ID from event
    const event = receipt.logs.find((log: any) => {
      try {
        const parsed = contract.interface.parseLog(log);
        return parsed?.name === 'CertificateMinted';
      } catch {
        return false;
      }
    });

    let tokenId: number | undefined;
    if (event) {
      const parsed = contract.interface.parseLog(event);
      tokenId = parsed?.args?.tokenId ? Number(parsed.args.tokenId) : undefined;
    }

    return {
      success: true,
      tokenId,
      transactionHash: tx.hash
    };

  } catch (error: any) {
    console.error('Error minting certificate:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}

/**
 * Batch mint multiple certificates
 */
export async function batchMintCertificates(certificates: CertificateData[]): Promise<BatchMintResult> {
  try {
    const contract = getContract();

    // Prepare arrays for batch minting
    const recipients: string[] = [];
    const studentNames: string[] = [];
    const eventNames: string[] = [];
    const achievements: string[] = [];
    const tokenURIs: string[] = [];
    const ipfsHashes: string[] = [];
    const walletInfo: Array<{ address: string; privateKey?: string; studentName: string }> = [];

    for (const cert of certificates) {
      // Generate recipient address if not provided
      let recipientAddress = cert.recipientAddress;
      let privateKey: string | undefined;
      
      if (!recipientAddress) {
        const newWallet = ethers.Wallet.createRandom();
        recipientAddress = newWallet.address;
        privateKey = newWallet.privateKey;
      }

      walletInfo.push({
        address: recipientAddress,
        privateKey,
        studentName: cert.studentName
      });

      // Generate metadata
      const metadata = generateCertificateMetadata(cert);
      const metadataURI = await uploadMetadata(metadata);
      
      // Extract IPFS hash from metadata URI
      let ipfsHash = '';
      if (typeof metadataURI === 'string') {
        if (metadataURI.startsWith('ipfs://')) {
          ipfsHash = metadataURI.replace('ipfs://', '');
        } else if (metadataURI.includes('/ipfs/')) {
          ipfsHash = metadataURI.split('/ipfs/')[1];
        } else {
          ipfsHash = metadataURI;
        }
      }

      recipients.push(recipientAddress);
      studentNames.push(cert.studentName);
      eventNames.push(cert.eventName);
      achievements.push(cert.description || `Certificate of ${cert.eventName}`);
      tokenURIs.push(metadataURI);
      ipfsHashes.push(ipfsHash);
    }

    console.log(`Batch minting ${certificates.length} certificates...`);

    // Execute batch mint
    const tx = await contract.batchMintCertificates(
      recipients,
      studentNames,
      eventNames,
      achievements,
      tokenURIs,
      ipfsHashes
    );

    console.log(`Batch mint transaction sent: ${tx.hash}`);
    const receipt = await tx.wait();
    console.log(`Transaction confirmed in block ${receipt.blockNumber}`);

    // Extract token IDs from events
    const tokenIds: number[] = [];
    for (const log of receipt.logs) {
      try {
        const parsed = contract.interface.parseLog(log);
        if (parsed?.name === 'CertificateMinted') {
          const tokenId = parsed.args?.tokenId ? Number(parsed.args.tokenId) : undefined;
          if (tokenId !== undefined) {
            tokenIds.push(tokenId);
          }
        }
      } catch {
        // Skip logs that can't be parsed
      }
    }

    // Log wallet information
    console.log('\n=== Generated Wallets ===');
    walletInfo.forEach((info, index) => {
      console.log(`${index + 1}. ${info.studentName}`);
      console.log(`   Address: ${info.address}`);
      if (info.privateKey) {
        console.log(`   Private Key: ${info.privateKey}`);
      }
      if (tokenIds[index]) {
        console.log(`   Token ID: ${tokenIds[index]}`);
      }
      console.log('');
    });

    return {
      success: true,
      tokenIds,
      transactionHash: tx.hash
    };

  } catch (error: any) {
    console.error('Error batch minting certificates:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}

/**
 * Get certificate details from blockchain
 */
export async function getCertificateDetails(tokenId: number) {
  try {
    const contract = getContract();
    const details = await contract.getCertificateDetails(tokenId);
    
    return {
      success: true,
      data: {
        studentName: details.studentName,
        eventName: details.eventName,
        issueDate: details.issueDate,
        timestamp: Number(details.timestamp),
        isValid: details.isValid
      }
    };
  } catch (error: any) {
    console.error('Error getting certificate details:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}

/**
 * Verify certificate validity
 */
export async function verifyCertificate(tokenId: number) {
  try {
    const contract = getContract();
    const isValid = await contract.verifyCertificate(tokenId);
    
    return {
      success: true,
      isValid
    };
  } catch (error: any) {
    console.error('Error verifying certificate:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}

/**
 * Get total supply of certificates
 */
export async function getTotalCertificates() {
  try {
    const contract = getContract();
    const total = await contract.totalSupply();
    
    return {
      success: true,
      total: Number(total)
    };
  } catch (error: any) {
    console.error('Error getting total certificates:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}

/**
 * Get gas price and estimate costs
 */
export async function estimateGasCosts(numberOfCertificates: number = 1) {
  try {
    const { provider } = getProviderAndSigner();
    const feeData = await provider.getFeeData();
    
    // Rough estimates (in gas units)
    const singleMintGas = 150000n;
    const batchMintGasPerCert = 100000n;
    
    const estimatedGas = numberOfCertificates === 1 
      ? singleMintGas 
      : batchMintGasPerCert * BigInt(numberOfCertificates);

    const gasPrice = feeData.gasPrice || 0n;
    const estimatedCost = estimatedGas * gasPrice;

    return {
      success: true,
      gasPrice: ethers.formatUnits(gasPrice, 'gwei'),
      estimatedGas: estimatedGas.toString(),
      estimatedCostETH: ethers.formatEther(estimatedCost),
      estimatedCostWei: estimatedCost.toString()
    };
  } catch (error: any) {
    console.error('Error estimating gas costs:', error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
}
