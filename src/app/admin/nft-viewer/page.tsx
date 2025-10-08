'use client';

import { useState, useEffect } from 'react';

interface NFTData {
  tokenId: number;
  owner: string;
  metadataURI: string;
  metadata?: {
    name: string;
    description: string;
    image: string;
    attributes: Array<{ trait_type: string; value: string }>;
  };
}

export default function NFTViewerPage() {
  const [nfts, setNfts] = useState<NFTData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedToken, setSelectedToken] = useState<number | null>(null);

  useEffect(() => {
    loadNFTs();
  }, []);

  const loadNFTs = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/blockchain/view-nfts');
      const data = await response.json();
      
      if (data.success) {
        setNfts(data.nfts);
      }
    } catch (error) {
      console.error('Error loading NFTs:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectedNFT = nfts.find(nft => nft.tokenId === selectedToken);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                🎨 Event Certificate NFT Viewer
              </h1>
              <p className="text-gray-600">
                View your minted event certificate NFTs with images!
              </p>
            </div>
            <a
              href="/admin/degree-nft-viewer"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              🎓 View Degree Certificates
            </a>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading NFTs...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* NFT List */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">
                  Certificates ({nfts.length})
                </h2>
                
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {nfts.map((nft) => (
                    <button
                      key={nft.tokenId}
                      onClick={() => setSelectedToken(nft.tokenId)}
                      className={`w-full text-left p-4 rounded-lg transition-all ${
                        selectedToken === nft.tokenId
                          ? 'bg-purple-100 border-2 border-purple-500'
                          : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                      }`}
                    >
                      <div className="font-semibold text-gray-800">
                        Token #{nft.tokenId}
                      </div>
                      {nft.metadata && (
                        <div className="text-sm text-gray-600 mt-1">
                          {nft.metadata.name}
                        </div>
                      )}
                      <div className="text-xs text-gray-500 mt-1 truncate">
                        {nft.owner}
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  onClick={loadNFTs}
                  className="w-full mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  🔄 Refresh
                </button>
              </div>
            </div>

            {/* NFT Detail View */}
            <div className="lg:col-span-2">
              {selectedNFT && selectedNFT.metadata ? (
                <div className="bg-white rounded-lg shadow-lg p-8">
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-3xl font-bold text-gray-800">
                        {selectedNFT.metadata.name}
                      </h2>
                      <span className="px-4 py-2 bg-purple-100 text-purple-800 rounded-full font-semibold">
                        Token #{selectedNFT.tokenId}
                      </span>
                    </div>
                    <p className="text-gray-600">
                      {selectedNFT.metadata.description}
                    </p>
                  </div>

                  {/* Certificate Image */}
                  <div className="mb-6 bg-gray-50 rounded-lg p-4">
                    <img
                      src={selectedNFT.metadata.image}
                      alt={selectedNFT.metadata.name}
                      className="w-full h-auto rounded-lg shadow-lg"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = '/placeholder-certificate.svg';
                      }}
                    />
                    <div className="mt-4 flex gap-2">
                      <a
                        href={selectedNFT.metadata.image}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-center"
                      >
                        📥 View Full Image
                      </a>
                      <a
                        href={`https://sepolia.etherscan.io/nft/0xB88631B4ae2225b86C0F75D2e968d2018dB4b052/${selectedNFT.tokenId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors text-center"
                      >
                        🔗 View on Etherscan
                      </a>
                    </div>
                  </div>

                  {/* Attributes */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-800 mb-4">
                      Certificate Details
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {selectedNFT.metadata.attributes.map((attr, index) => (
                        <div
                          key={index}
                          className="bg-gray-50 rounded-lg p-4"
                        >
                          <div className="text-sm text-gray-500 mb-1">
                            {attr.trait_type}
                          </div>
                          <div className="font-semibold text-gray-800">
                            {attr.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Owner Info */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <div className="text-sm text-gray-500 mb-1">Owner Address</div>
                    <div className="font-mono text-sm text-gray-800 bg-gray-50 p-3 rounded-lg">
                      {selectedNFT.owner}
                    </div>
                  </div>

                  {/* Metadata URI */}
                  <div className="mt-4">
                    <div className="text-sm text-gray-500 mb-1">Metadata URI</div>
                    <a
                      href={selectedNFT.metadataURI.replace('ipfs://', 'https://gateway.lighthouse.storage/ipfs/')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-sm text-blue-600 hover:text-blue-800 bg-gray-50 p-3 rounded-lg block truncate"
                    >
                      {selectedNFT.metadataURI}
                    </a>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-lg p-8 text-center">
                  <div className="text-6xl mb-4">🎨</div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">
                    Select a Certificate
                  </h3>
                  <p className="text-gray-600">
                    Choose a token from the list to view its details and image
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
