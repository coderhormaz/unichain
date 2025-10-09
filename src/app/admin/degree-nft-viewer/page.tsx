'use client';

import { useState, useEffect } from 'react';

interface DegreeNFTData {
  tokenId: number;
  owner: string;
  metadataURI: string;
  onChainData?: {
    studentName: string;
    degreeProgram: string;
    specialization: string;
    graduationYear: number;
    gpa: string;
    issueDate: string;
    timestamp: number;
  };
  metadata?: {
    name: string;
    description: string;
    image: string;
    attributes: Array<{ trait_type: string; value: string; display_type?: string }>;
  };
}

export default function DegreeNFTViewerPage() {
  const [nfts, setNfts] = useState<DegreeNFTData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedToken, setSelectedToken] = useState<number | null>(null);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadDegreeNFTs();
  }, []);

  const loadDegreeNFTs = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/blockchain/view-degree-nfts');
      const data = await response.json();
      
      if (data.success) {
        setNfts(data.nfts);
      }
    } catch (error) {
      console.error('Error loading degree NFTs:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectedNFT = nfts.find(nft => nft.tokenId === selectedToken);

  const filteredNFTs = filter === 'all' 
    ? nfts 
    : nfts.filter(nft => {
        const year = nft.onChainData?.graduationYear || nft.metadata?.attributes.find(a => a.trait_type === 'Graduation Year')?.value;
        return year?.toString() === filter;
      });

  const graduationYears = Array.from(
    new Set(
      nfts.map(nft => 
        nft.onChainData?.graduationYear || 
        nft.metadata?.attributes.find(a => a.trait_type === 'Graduation Year')?.value
      ).filter(Boolean)
    )
  ).sort((a, b) => Number(b) - Number(a));

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                🎓 Degree Certificate NFT Viewer
              </h1>
              <p className="text-gray-600">
                View your minted degree certificate NFTs with images and on-chain verification
              </p>
            </div>
            <a
              href="/admin/nft-viewer"
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              📜 View Event Certificates
            </a>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading Degree NFTs...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* NFT List */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-800">
                    Degrees ({filteredNFTs.length})
                  </h2>
                </div>

                {/* Filter by Graduation Year */}
                {graduationYears.length > 0 && (
                  <div className="mb-4">
                    <select
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Years</option>
                      {graduationYears.map(year => (
                        <option key={year} value={String(year)}>
                          Class of {year}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {filteredNFTs.map((nft) => (
                    <button
                      key={nft.tokenId}
                      onClick={() => setSelectedToken(nft.tokenId)}
                      className={`w-full text-left p-4 rounded-lg transition-all ${
                        selectedToken === nft.tokenId
                          ? 'bg-blue-100 border-2 border-blue-500'
                          : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-gray-800">
                          Token #{nft.tokenId}
                        </span>
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {nft.onChainData?.graduationYear || 'N/A'}
                        </span>
                      </div>
                      {nft.onChainData && (
                        <>
                          <div className="text-sm font-medium text-gray-700">
                            {nft.onChainData.studentName}
                          </div>
                          <div className="text-xs text-gray-600 mt-1">
                            {nft.onChainData.degreeProgram}
                          </div>
                          <div className="text-xs text-blue-600 mt-1">
                            CGPA: {nft.onChainData.gpa}
                          </div>
                        </>
                      )}
                      {!nft.onChainData && nft.metadata && (
                        <div className="text-sm text-gray-600 mt-1">
                          {nft.metadata.name}
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                <button
                  onClick={loadDegreeNFTs}
                  className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  🔄 Refresh
                </button>
              </div>
            </div>

            {/* NFT Detail View */}
            <div className="lg:col-span-2">
              {selectedNFT ? (
                <div className="bg-white rounded-lg shadow-lg p-8">
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-3xl font-bold text-gray-800">
                          {selectedNFT.onChainData?.studentName || selectedNFT.metadata?.name || 'Degree Certificate'}
                        </h2>
                        {selectedNFT.onChainData && (
                          <p className="text-lg text-gray-600 mt-1">
                            {selectedNFT.onChainData.degreeProgram} in {selectedNFT.onChainData.specialization}
                          </p>
                        )}
                      </div>
                      <span className="px-4 py-2 bg-blue-100 text-blue-800 rounded-full font-semibold">
                        Token #{selectedNFT.tokenId}
                      </span>
                    </div>
                    {selectedNFT.metadata?.description && (
                      <p className="text-gray-600">
                        {selectedNFT.metadata.description}
                      </p>
                    )}
                  </div>

                  {/* Certificate Image */}
                  {selectedNFT.metadata?.image && (
                    <div className="mb-6 bg-gray-50 rounded-lg p-4">
                      <img
                        src={selectedNFT.metadata.image}
                        alt={selectedNFT.metadata.name || 'Degree Certificate'}
                        className="w-full h-auto rounded-lg shadow-lg"
                        loading="lazy"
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
                          href={`https://sepolia.etherscan.io/nft/${process.env.NEXT_PUBLIC_DEGREE_CONTRACT_ADDRESS || '0xa14c87B3afcE76D5D6dB9e5c51650bA722E3957b'}/${selectedNFT.tokenId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors text-center"
                        >
                          🔗 View on Etherscan
                        </a>
                      </div>
                    </div>
                  )}

                  {/* On-Chain Data */}
                  {selectedNFT.onChainData && (
                    <div className="mb-6">
                      <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                        ⛓️ Blockchain Verified Data
                      </h3>
                      <div className="grid grid-cols-2 gap-4 bg-blue-50 p-4 rounded-lg">
                        <div>
                          <div className="text-sm text-gray-600 mb-1">Student Name</div>
                          <div className="font-semibold text-gray-800">
                            {selectedNFT.onChainData.studentName}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">Degree Program</div>
                          <div className="font-semibold text-gray-800">
                            {selectedNFT.onChainData.degreeProgram}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">Specialization</div>
                          <div className="font-semibold text-gray-800">
                            {selectedNFT.onChainData.specialization}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">Graduation Year</div>
                          <div className="font-semibold text-gray-800">
                            {selectedNFT.onChainData.graduationYear}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">CGPA</div>
                          <div className="font-semibold text-gray-800">
                            {selectedNFT.onChainData.gpa}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">Issue Date</div>
                          <div className="font-semibold text-gray-800">
                            {new Date(selectedNFT.onChainData.issueDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Metadata Attributes */}
                  {selectedNFT.metadata?.attributes && (
                    <div className="mb-6">
                      <h3 className="text-xl font-bold text-gray-800 mb-4">
                        📋 Certificate Details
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
                  )}

                  {/* Owner Info */}
                  <div className="pt-6 border-t border-gray-200">
                    <div className="text-sm text-gray-500 mb-1">Owner Address</div>
                    <div className="font-mono text-sm text-gray-800 bg-gray-50 p-3 rounded-lg break-all">
                      {selectedNFT.owner}
                    </div>
                  </div>

                  {/* Metadata URI */}
                  {selectedNFT.metadataURI && (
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
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-lg p-8 text-center">
                  <div className="text-6xl mb-4">🎓</div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-2">
                    Select a Degree Certificate
                  </h3>
                  <p className="text-gray-600">
                    Choose a token from the list to view its details, image, and blockchain verification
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
