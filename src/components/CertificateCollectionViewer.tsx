'use client';

import React, { useState, useEffect } from 'react';
import { useWeb3 } from './Web3Provider';
import { certificateCollectionService } from '@/lib/certificate-collection-service';

interface Certificate {
  tokenId: string;
  tokenURI: string;
  eventName: string;
  participantName: string;
  eventDate: string;
  ipfsHash: string;
  pdfUrl: string;
  recipient: string;
  mintTimestamp: string;
}

export function CertificateCollectionViewer() {
  const { address, isConnected } = useWeb3();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [searchAddress, setSearchAddress] = useState('');
  const [collectionInfo, setCollectionInfo] = useState<any>(null);

  // Load collection info on mount
  useEffect(() => {
    loadCollectionInfo();
  }, []);

  // Load user certificates when connected
  useEffect(() => {
    if (isConnected && address) {
      setSearchAddress(address);
      loadCertificates(address);
    }
  }, [isConnected, address]);

  const loadCollectionInfo = async () => {
    try {
      const info = await certificateCollectionService.getCollectionInfo();
      setCollectionInfo(info);
    } catch (err: any) {
      console.error('Error loading collection info:', err);
    }
  };

  const loadCertificates = async (ownerAddress: string) => {
    if (!ownerAddress) return;
    
    setLoading(true);
    setError('');
    
    try {
      const userCertificates = await certificateCollectionService.getCertificatesByOwner(ownerAddress);
      setCertificates(userCertificates);
    } catch (err: any) {
      setError(err.message || 'Failed to load certificates');
      setCertificates([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (searchAddress) {
      loadCertificates(searchAddress);
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(parseInt(timestamp) * 1000);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Certificate Collection Viewer</h1>
        <p className="text-gray-600 mb-4">
          View certificates from the Event Certificate Collection NFT contract
        </p>
        
        {collectionInfo && (
          <div className="bg-white border rounded-lg p-6 mb-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-xl font-semibold">
                🏆 {collectionInfo.name} ({collectionInfo.symbol})
              </h2>
              <p className="text-gray-600">
                Total Certificates Minted: {collectionInfo.totalSupply}
              </p>
            </div>
            <div className="text-sm text-gray-600">
              <span className="font-medium">Contract Address:</span>{' '}
              <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                {collectionInfo.contractAddress}
              </code>
            </div>
          </div>
        )}

        {/* Search Section */}
        <div className="bg-white border rounded-lg p-6 mb-6 shadow-sm">
          <div className="mb-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              🔍 Search Certificates
            </h2>
            <p className="text-gray-600">
              Enter a wallet address to view their certificates
            </p>
          </div>
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="Enter wallet address (0x...)"
              value={searchAddress}
              onChange={(e) => setSearchAddress(e.target.value)}
              className="flex-1 px-3 py-2 border rounded font-mono text-sm"
            />
            <button
              onClick={handleSearch}
              disabled={!searchAddress || loading}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Search'}
            </button>
          </div>
          {isConnected && (
            <button
              onClick={() => {
                setSearchAddress(address!);
                loadCertificates(address!);
              }}
              className="px-4 py-2 border rounded text-sm hover:bg-gray-50"
            >
              👛 View My Certificates
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded p-4 mb-6">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {loading && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Loading certificates...</p>
        </div>
      )}

      {!loading && certificates.length === 0 && searchAddress && (
        <div className="bg-white border rounded-lg p-8 text-center">
          <div className="text-4xl mb-4">📄</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Certificates Found</h3>
          <p className="text-gray-600">
            {searchAddress === address 
              ? "You don't have any certificates in this collection yet."
              : `No certificates found for address ${formatAddress(searchAddress)}`
            }
          </p>
        </div>
      )}

      {/* Certificates Grid */}
      {certificates.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {certificates.map((certificate) => (
            <div key={certificate.tokenId} className="bg-white border rounded-lg p-6 shadow-sm hover:shadow-lg transition-shadow">
              <div className="mb-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-semibold">
                    {certificate.eventName}
                  </h3>
                  <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm">
                    #{certificate.tokenId}
                  </span>
                </div>
                <p className="text-gray-600 text-sm">
                  Certificate NFT from the collection
                </p>
              </div>
              
              <div className="space-y-2 text-sm mb-4">
                <div className="flex items-center gap-2">
                  <span>👤</span>
                  <span className="font-medium">Participant:</span>
                  <span>{certificate.participantName}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <span>📅</span>
                  <span className="font-medium">Event Date:</span>
                  <span>{certificate.eventDate}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <span>🏆</span>
                  <span className="font-medium">Minted:</span>
                  <span>{formatDate(certificate.mintTimestamp)}</span>
                </div>
                
                <div className="text-xs text-gray-500">
                  <span className="font-medium">Owner:</span> {formatAddress(certificate.recipient)}
                </div>
              </div>

              <div className="flex gap-2 mb-2">
                <button
                  onClick={() => window.open(certificate.pdfUrl, '_blank')}
                  className="flex-1 px-3 py-2 border rounded text-sm hover:bg-gray-50 flex items-center justify-center gap-2"
                >
                  📄 View PDF
                </button>
                
                <button
                  onClick={() => window.open(
                    `${process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL}/token/${process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS}?a=${certificate.tokenId}`,
                    '_blank'
                  )}
                  className="px-3 py-2 border rounded text-sm hover:bg-gray-50"
                >
                  🔗
                </button>
              </div>

              {certificate.tokenURI && (
                <button
                  onClick={() => window.open(certificate.tokenURI, '_blank')}
                  className="w-full px-3 py-2 text-xs text-gray-600 hover:bg-gray-50 rounded"
                >
                  View Metadata
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}