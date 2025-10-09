/**
 * Test page to view the generated PNG certificate image
 * Navigate to /test-certificate-view to see the exact PNG that gets uploaded to blockchain
 */
'use client';

import { useState } from 'react';

export default function TestCertificateView() {
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const testData = {
    studentName: 'Hormaz',
    degreeProgram: 'Bachelor of Technology',
    specialization: 'Computer Science',
    graduationYear: 2024,
    gpa: 9.75,
    issueDate: '2024-12-15',
    studentId: 123
  };

  const generatePNG = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/test-degree-png');
      
      if (!response.ok) {
        throw new Error('Failed to generate certificate');
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setImageUrl(url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            🎓 Degree Certificate PNG Viewer
          </h1>
          
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
            <p className="text-blue-700">
              <strong>This is the EXACT image</strong> that gets uploaded to IPFS and shown on blockchain explorers (OpenSea, etc.)
            </p>
          </div>

          <div className="mb-6 bg-gray-100 p-4 rounded">
            <h3 className="font-semibold mb-2">Test Data:</h3>
            <pre className="text-sm">{JSON.stringify(testData, null, 2)}</pre>
          </div>

          <button
            onClick={generatePNG}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed mb-6"
          >
            {loading ? '⏳ Generating...' : '🖼️ Generate Certificate PNG'}
          </button>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
              <p className="text-red-700">❌ Error: {error}</p>
            </div>
          )}

          {imageUrl && (
            <div className="space-y-6">
              <div className="bg-green-50 border-l-4 border-green-500 p-4">
                <p className="text-green-700">
                  ✅ Certificate generated successfully! This is what appears on the blockchain.
                </p>
              </div>

              <div className="border-4 border-gray-300 rounded-lg p-4 bg-white">
                <h3 className="text-xl font-semibold mb-4">Certificate Preview:</h3>
                <img 
                  src={imageUrl} 
                  alt="Degree Certificate" 
                  className="w-full shadow-xl rounded"
                />
              </div>

              <div className="flex gap-4">
                <a
                  href={imageUrl}
                  download="degree-certificate.png"
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
                >
                  💾 Download PNG
                </a>
                
                <button
                  onClick={() => window.open(imageUrl, '_blank')}
                  className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded"
                >
                  🔍 View Full Size
                </button>
              </div>

              <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4">
                <h4 className="font-semibold text-yellow-800 mb-2">💡 What to check:</h4>
                <ul className="list-disc list-inside text-yellow-700 space-y-1">
                  <li>All text is readable and not overlapping</li>
                  <li>Maroon borders and gold accents are visible</li>
                  <li>University header and seals are present</li>
                  <li>Student name with underline is clear</li>
                  <li>Degree program box is properly formatted</li>
                  <li>Three signatures at bottom (Date, Controller, Vice-Chancellor)</li>
                  <li>Footer with certificate number and blockchain verification</li>
                </ul>
              </div>

              <div className="bg-purple-50 border-l-4 border-purple-500 p-4">
                <h4 className="font-semibold text-purple-800 mb-2">🔗 View on Blockchain:</h4>
                <p className="text-purple-700 mb-2">
                  Go to <a href="/admin/degree-nft-viewer" className="underline font-semibold">NFT Viewer</a> to see your minted certificates
                </p>
                <p className="text-sm text-purple-600">
                  The recently minted certificates (hormaz, prachi, rutuja, soham, abuzaid) are now on Sepolia blockchain!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
