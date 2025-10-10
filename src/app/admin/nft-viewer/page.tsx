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
  certificate?: {
    eventName: string;
    participantName: string;
    eventDate: string;
    ipfsHash: string;
    pdfUrl: string;
    recipient: string;
    mintTimestamp: string;
  };
}

export default function NFTViewerPage() {
  const [nfts, setNfts] = useState<NFTData[]>([]);
  const [filteredNfts, setFilteredNfts] = useState<NFTData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedToken, setSelectedToken] = useState<number | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEvent, setFilterEvent] = useState('all');

  useEffect(() => {
    loadNFTs();
  }, []);

  // Filter NFTs when search query or filter changes
  useEffect(() => {
    let filtered = [...nfts];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(nft => 
        nft.certificate?.participantName?.toLowerCase().includes(query) ||
        nft.certificate?.eventName?.toLowerCase().includes(query) ||
        nft.tokenId.toString().includes(query) ||
        nft.owner.toLowerCase().includes(query)
      );
    }

    // Apply event filter
    if (filterEvent !== 'all') {
      filtered = filtered.filter(nft => 
        nft.certificate?.eventName === filterEvent
      );
    }

    setFilteredNfts(filtered);
  }, [searchQuery, filterEvent, nfts]);

  const loadNFTs = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/blockchain/view-nfts');
      const data = await response.json();
      
      console.log('NFT Data received:', data);
      
      if (data.success) {
        console.log('NFTs loaded:', data.nfts);
        setNfts(data.nfts);
        setFilteredNfts(data.nfts);
      } else {
        console.error('Failed to load NFTs:', data);
      }
    } catch (error) {
      console.error('Error loading NFTs:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get unique event names for filter dropdown
  const uniqueEvents = Array.from(
    new Set(nfts.map(nft => nft.certificate?.eventName).filter(Boolean))
  ) as string[];

  const selectedNFT = nfts.find(nft => nft.tokenId === selectedToken);
  
  // Debug selected NFT
  useEffect(() => {
    if (selectedNFT) {
      console.log('Selected NFT:', selectedNFT);
      console.log('Certificate data:', selectedNFT.certificate);
      console.log('PDF URL:', selectedNFT.certificate?.pdfUrl);
    }
  }, [selectedNFT]);

  // Reset search and filter
  const resetFilters = () => {
    setSearchQuery('');
    setFilterEvent('all');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                📄 Certificate Collection NFT Viewer
              </h1>
              <p className="text-gray-600">
                View certificates minted in the EventCertificateCollection with PDF documents
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Contract: {process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS || 'Not configured'}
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
                  Certificates ({filteredNfts.length} of {nfts.length})
                </h2>

                {/* Search Bar */}
                <div className="mb-4">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by name, event, or token..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-800"
                    />
                    <svg
                      className="absolute left-3 top-2.5 h-5 w-5 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                </div>

                {/* Event Filter Dropdown */}
                <div className="mb-4">
                  <select
                    value={filterEvent}
                    onChange={(e) => setFilterEvent(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-800 bg-white"
                  >
                    <option value="all">All Events ({nfts.length})</option>
                    {uniqueEvents.map((event) => (
                      <option key={event} value={event}>
                        {event} ({nfts.filter(n => n.certificate?.eventName === event).length})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Reset Filters Button */}
                {(searchQuery || filterEvent !== 'all') && (
                  <button
                    onClick={resetFilters}
                    className="w-full mb-4 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors text-sm"
                  >
                    ✕ Clear Filters
                  </button>
                )}
                
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {filteredNfts.length > 0 ? (
                    filteredNfts.map((nft) => (
                      <button
                        key={nft.tokenId}
                        onClick={() => {
                          setPdfLoading(true);
                          setSelectedToken(nft.tokenId);
                          // Brief delay to show loading state
                          setTimeout(() => setPdfLoading(false), 500);
                        }}
                        className={`w-full text-left p-4 rounded-lg transition-all ${
                          selectedToken === nft.tokenId
                            ? 'bg-purple-100 border-2 border-purple-500'
                            : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                        }`}
                      >
                        {/* Participant Name as Primary Title */}
                        <div className="font-bold text-lg text-gray-900">
                          {nft.certificate?.participantName || 'Unknown'}
                        </div>
                        
                        {/* Event Name */}
                        <div className="text-sm text-purple-600 mt-1 font-medium">
                          📚 {nft.certificate?.eventName || nft.metadata?.name || 'Event'}
                        </div>
                        
                        {/* Event Date */}
                        {nft.certificate?.eventDate && (
                          <div className="text-xs text-gray-600 mt-1">
                            � {new Date(nft.certificate.eventDate).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </div>
                        )}
                        
                        {/* Token ID (small, bottom) */}
                        <div className="text-xs text-gray-400 mt-2 flex items-center justify-between">
                          <span>ID: #{nft.tokenId}</span>
                          <span className="truncate ml-2" style={{ maxWidth: '120px' }}>
                            {nft.owner.slice(0, 6)}...{nft.owner.slice(-4)}
                          </span>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p className="mb-2">No certificates found</p>
                      <button
                        onClick={resetFilters}
                        className="text-purple-600 hover:underline text-sm"
                      >
                        Clear filters
                      </button>
                    </div>
                  )}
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
              {selectedNFT ? (
                <div className="bg-white rounded-lg shadow-lg p-8">
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-3xl font-bold text-gray-800">
                        {selectedNFT.certificate?.participantName || 'Certificate Holder'}
                      </h2>
                      <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full font-medium text-sm">
                        ID #{selectedNFT.tokenId}
                      </span>
                    </div>
                    <div className="text-lg text-purple-600 font-semibold mb-2">
                      📚 {selectedNFT.certificate?.eventName || selectedNFT.metadata?.name || 'Event Certificate'}
                    </div>
                    <p className="text-gray-600 text-sm">
                      {selectedNFT.metadata?.description || `Certificate awarded for ${selectedNFT.certificate?.eventName || 'event participation'}`}
                    </p>
                  </div>

                  {/* Certificate PDF or Image */}
                  <div className="mb-6 bg-gray-50 rounded-lg p-4">
                    {selectedNFT.certificate?.pdfUrl ? (
                      // Show lightweight PDF preview for certificate collection NFTs
                      <div>
                        <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-2 relative">
                          <div className="bg-blue-50 border border-blue-200 p-3 mb-2 rounded text-sm flex items-center justify-between">
                            <span><strong>📄 Certificate PDF</strong></span>
                            <a
                              href={selectedNFT.certificate.pdfUrl}
                              download
                              className="text-xs bg-white px-3 py-1 rounded hover:bg-gray-100 border"
                            >
                              ⬇️ Download
                            </a>
                          </div>
                          
                          {/* Loading overlay */}
                          {pdfLoading && (
                            <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-10">
                              <div className="text-center">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600 mx-auto mb-2"></div>
                                <p className="text-gray-600">Loading certificate...</p>
                              </div>
                            </div>
                          )}
                          
                          {/* Lightweight native PDF viewer - forces re-render on token change */}
                          <iframe
                            key={selectedNFT.tokenId}
                            src={`${selectedNFT.certificate.pdfUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                            className="w-full h-[700px] border-0 bg-white"
                            title={`Certificate PDF - Token ${selectedNFT.tokenId}`}
                            loading="lazy"
                            onLoad={() => setPdfLoading(false)}
                          />
                        </div>
                        <div className="text-xs text-gray-500 bg-white p-2 rounded font-mono break-all">
                          📎 IPFS: <a href={selectedNFT.certificate.pdfUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{selectedNFT.certificate.ipfsHash}</a>
                        </div>
                      </div>
                    ) : selectedNFT.metadata?.image ? (
                      // Show image for legacy NFTs or metadata image
                      <img
                        key={selectedNFT.tokenId}
                        src={selectedNFT.metadata.image}
                        alt={selectedNFT.metadata.name}
                        className="w-full h-auto rounded-lg shadow-lg"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = '/placeholder-certificate.svg';
                        }}
                      />
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        No preview available
                      </div>
                    )}
                    <div className="mt-4 flex gap-2">
                      {selectedNFT.certificate?.pdfUrl && (
                        <a
                          href={selectedNFT.certificate.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-center"
                        >
                          📄 View Full PDF
                        </a>
                      )}
                      {selectedNFT.metadata?.image && (
                        <a
                          href={selectedNFT.metadata.image}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-center"
                        >
                          📥 View Full Image
                        </a>
                      )}
                      <a
                        href={`${process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL}/nft/${process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS}/${selectedNFT.tokenId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors text-center"
                      >
                        🔗 View on Explorer
                      </a>
                    </div>
                  </div>

                  {/* Certificate Details from Contract */}
                  {selectedNFT.certificate && (
                    <div className="mb-6">
                      <h3 className="text-xl font-bold text-gray-800 mb-4">
                        📜 Certificate Information
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4">
                          <div className="text-sm text-blue-600 mb-1">Event Name</div>
                          <div className="font-semibold text-gray-800">
                            {selectedNFT.certificate.eventName}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-4">
                          <div className="text-sm text-purple-600 mb-1">Participant Name</div>
                          <div className="font-semibold text-gray-800">
                            {selectedNFT.certificate.participantName}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-4">
                          <div className="text-sm text-green-600 mb-1">Event Date</div>
                          <div className="font-semibold text-gray-800">
                            {selectedNFT.certificate.eventDate}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-4">
                          <div className="text-sm text-orange-600 mb-1">Minted On</div>
                          <div className="font-semibold text-gray-800">
                            {new Date(Number(selectedNFT.certificate.mintTimestamp) * 1000).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Attributes from Metadata */}
                  {selectedNFT.metadata?.attributes && selectedNFT.metadata.attributes.length > 0 && (
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 mb-4">
                        🏷️ NFT Attributes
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
