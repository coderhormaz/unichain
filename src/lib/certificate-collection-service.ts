import { ethers, BrowserProvider, JsonRpcProvider, Contract } from 'ethers';

// Extend Window interface for ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

// EventCertificateCollection ABI - only the functions we need
const CERTIFICATE_COLLECTION_ABI = [
  "function mintCertificate(address to, string memory eventName, string memory participantName, string memory eventDate, string memory ipfsHash, string memory pdfUrl, string memory metadataURI) public returns (uint256)",
  "function getCertificate(uint256 tokenId) public view returns (tuple(string eventName, string participantName, string eventDate, string ipfsHash, string pdfUrl, address recipient, uint256 mintTimestamp))",
  "function getTokensByOwner(address owner) public view returns (uint256[])",
  "function totalSupply() public view returns (uint256)",
  "function certificateExists(string memory ipfsHash) public view returns (bool)",
  "function getCertificateByHash(string memory ipfsHash) public view returns (uint256, tuple(string eventName, string participantName, string eventDate, string ipfsHash, string pdfUrl, address recipient, uint256 mintTimestamp))",
  "function tokenURI(uint256 tokenId) public view returns (string)",
  "function ownerOf(uint256 tokenId) public view returns (address)",
  "function balanceOf(address owner) public view returns (uint256)",
  "function name() public view returns (string)",
  "function symbol() public view returns (string)"
];

export class CertificateCollectionService {
  private contract: Contract | null = null;
  private provider: BrowserProvider | JsonRpcProvider | null = null;
  private signer: ethers.Signer | null = null;

  constructor() {
    this.initializeProvider();
  }

  private initializeProvider() {
    if (typeof window !== 'undefined' && window.ethereum) {
      this.provider = new BrowserProvider(window.ethereum);
    } else {
      // Fallback to RPC provider for server-side
      this.provider = new JsonRpcProvider(
        process.env.NEXT_PUBLIC_RPC_URL
      );
    }
  }

  private async initializeContract(needsSigner = false) {
    if (!this.provider) {
      throw new Error('No provider available');
    }

    const contractAddress = process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS;
    if (!contractAddress) {
      throw new Error('Certificate collection contract address not configured');
    }

    if (needsSigner) {
      this.signer = await this.provider.getSigner();
      this.contract = new Contract(contractAddress, CERTIFICATE_COLLECTION_ABI, this.signer);
    } else {
      this.contract = new Contract(contractAddress, CERTIFICATE_COLLECTION_ABI, this.provider);
    }
  }

  /**
   * Mint a new certificate NFT
   */
  async mintCertificate({
    to,
    eventName,
    participantName,
    eventDate,
    ipfsHash,
    pdfUrl,
    metadataURI
  }: {
    to: string;
    eventName: string;
    participantName: string;
    eventDate: string;
    ipfsHash: string;
    pdfUrl: string;
    metadataURI: string;
  }) {
    await this.initializeContract(true);
    
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const tx = await this.contract.mintCertificate(
        to,
        eventName,
        participantName,
        eventDate,
        ipfsHash,
        pdfUrl,
        metadataURI
      );

      const receipt = await tx.wait();
      
      // Extract token ID from the event
      const mintEvent = receipt.events?.find((e: any) => e.event === 'CertificateMinted');
      const tokenId = mintEvent?.args?.tokenId?.toString();

      return {
        success: true,
        tokenId,
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber
      };
    } catch (error: any) {
      console.error('Error minting certificate:', error);
      return {
        success: false,
        error: error.message || 'Failed to mint certificate'
      };
    }
  }

  /**
   * Get certificate details by token ID
   */
  async getCertificate(tokenId: string) {
    await this.initializeContract(false);
    
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const certificate = await this.contract.getCertificate(tokenId);
      
      return {
        eventName: certificate.eventName,
        participantName: certificate.participantName,
        eventDate: certificate.eventDate,
        ipfsHash: certificate.ipfsHash,
        pdfUrl: certificate.pdfUrl,
        recipient: certificate.recipient,
        mintTimestamp: certificate.mintTimestamp.toString()
      };
    } catch (error: any) {
      console.error('Error getting certificate:', error);
      throw new Error('Certificate not found or error occurred');
    }
  }

  /**
   * Get all certificates owned by an address
   */
  async getCertificatesByOwner(owner: string) {
    await this.initializeContract(false);
    
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const tokenIds = await this.contract.getTokensByOwner(owner);
      const certificates = [];

      for (const tokenId of tokenIds) {
        try {
          const certificate = await this.getCertificate(tokenId.toString());
          const tokenURI = await this.contract.tokenURI(tokenId);
          
          certificates.push({
            tokenId: tokenId.toString(),
            tokenURI,
            ...certificate
          });
        } catch (error) {
          console.error(`Error loading certificate ${tokenId}:`, error);
        }
      }

      return certificates;
    } catch (error: any) {
      console.error('Error getting certificates by owner:', error);
      return [];
    }
  }

  /**
   * Check if a certificate with specific IPFS hash exists
   */
  async certificateExists(ipfsHash: string) {
    await this.initializeContract(false);
    
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    try {
      return await this.contract.certificateExists(ipfsHash);
    } catch (error: any) {
      console.error('Error checking certificate existence:', error);
      return false;
    }
  }

  /**
   * Get certificate by IPFS hash
   */
  async getCertificateByHash(ipfsHash: string) {
    await this.initializeContract(false);
    
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const [tokenId, certificate] = await this.contract.getCertificateByHash(ipfsHash);
      
      return {
        tokenId: tokenId.toString(),
        eventName: certificate.eventName,
        participantName: certificate.participantName,
        eventDate: certificate.eventDate,
        ipfsHash: certificate.ipfsHash,
        pdfUrl: certificate.pdfUrl,
        recipient: certificate.recipient,
        mintTimestamp: certificate.mintTimestamp.toString()
      };
    } catch (error: any) {
      console.error('Error getting certificate by hash:', error);
      throw new Error('Certificate not found');
    }
  }

  /**
   * Get total supply of certificates
   */
  async getTotalSupply() {
    await this.initializeContract(false);
    
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const totalSupply = await this.contract.totalSupply();
      return totalSupply.toString();
    } catch (error: any) {
      console.error('Error getting total supply:', error);
      return '0';
    }
  }

  /**
   * Get collection info
   */
  async getCollectionInfo() {
    await this.initializeContract(false);
    
    if (!this.contract) {
      throw new Error('Contract not initialized');
    }

    try {
      const [name, symbol, totalSupply] = await Promise.all([
        this.contract.name(),
        this.contract.symbol(),
        this.contract.totalSupply()
      ]);

      return {
        name,
        symbol,
        totalSupply: totalSupply.toString(),
        contractAddress: process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS
      };
    } catch (error: any) {
      console.error('Error getting collection info:', error);
      throw new Error('Failed to get collection info');
    }
  }
}

// Export singleton instance
export const certificateCollectionService = new CertificateCollectionService();