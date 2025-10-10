'use client';

import React, { useState, useRef } from 'react';
import { Web3Provider } from '@/components/Web3Provider';
import { CertificateTemplate } from '@/components/CertificateTemplate';
import { UploadToCertificateCollection } from '@/components/UploadToCertificateCollection';
import { CertificateCollectionViewer } from '@/components/CertificateCollectionViewer';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export default function CertificateCollectionPage() {
  const [activeTab, setActiveTab] = useState<'generate' | 'view'>('generate');
  const [certificateData, setCertificateData] = useState({
    participantName: '',
    eventName: '',
    eventDate: '',
    organizationName: 'UniChain Academy'
  });
  const [generatedPdf, setGeneratedPdf] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(false);
  const certificateRef = useRef<HTMLDivElement>(null);

  const handleInputChange = (field: string, value: string) => {
    setCertificateData(prev => ({ ...prev, [field]: value }));
  };

  const generatePDF = async () => {
    if (!certificateRef.current) return;

    setGenerating(true);
    try {
      // Generate the certificate as canvas
      const canvas = await html2canvas(certificateRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      // Create PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [210, 148] // A5 landscape
      });

      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      
      // Get PDF as blob
      const pdfBlob = pdf.output('blob');
      setGeneratedPdf(pdfBlob);
      
      console.log('PDF generated successfully');
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setGenerating(false);
    }
  };

  const downloadPDF = () => {
    if (!generatedPdf) return;
    
    const url = URL.createObjectURL(generatedPdf);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${certificateData.eventName || 'certificate'}-${certificateData.participantName || 'participant'}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const resetForm = () => {
    setCertificateData({
      participantName: '',
      eventName: '',
      eventDate: '',
      organizationName: 'UniChain Academy'
    });
    setGeneratedPdf(null);
  };

  const handleUploadSuccess = (result: any) => {
    console.log('Upload successful:', result);
    // Could show a success message or redirect
  };

  return (
    <Web3Provider>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto p-6">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Certificate Collection System
            </h1>
            <p className="text-gray-600">
              Generate certificates and mint them as NFTs to your collection
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex justify-center mb-8">
            <div className="bg-white rounded-lg p-1 shadow-sm border">
              <button
                onClick={() => setActiveTab('generate')}
                className={`px-6 py-3 rounded-md font-medium transition-colors ${
                  activeTab === 'generate'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                📝 Generate & Upload
              </button>
              <button
                onClick={() => setActiveTab('view')}
                className={`px-6 py-3 rounded-md font-medium transition-colors ${
                  activeTab === 'view'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                👁️ View Collection
              </button>
            </div>
          </div>

          {/* Content */}
          {activeTab === 'generate' && (
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Left Column - Form and Controls */}
              <div className="space-y-6">
                {/* Certificate Form */}
                <div className="bg-white rounded-lg p-6 shadow-sm border">
                  <h2 className="text-xl font-semibold mb-4">Certificate Details</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Participant Name *
                      </label>
                      <input
                        type="text"
                        value={certificateData.participantName}
                        onChange={(e) => handleInputChange('participantName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Enter participant name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Event Name *
                      </label>
                      <input
                        type="text"
                        value={certificateData.eventName}
                        onChange={(e) => handleInputChange('eventName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., Blockchain Workshop"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Event Date *
                      </label>
                      <input
                        type="date"
                        value={certificateData.eventDate}
                        onChange={(e) => handleInputChange('eventDate', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Organization Name
                      </label>
                      <input
                        type="text"
                        value={certificateData.organizationName}
                        onChange={(e) => handleInputChange('organizationName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Organization name"
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={generatePDF}
                      disabled={!certificateData.participantName || !certificateData.eventName || generating}
                      className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                      {generating ? (
                        <div className="flex items-center justify-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Generating...
                        </div>
                      ) : (
                        '📄 Generate PDF'
                      )}
                    </button>
                    
                    {generatedPdf && (
                      <button
                        onClick={downloadPDF}
                        className="px-4 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 font-medium"
                      >
                        ⬇️ Download
                      </button>
                    )}
                    
                    <button
                      onClick={resetForm}
                      className="px-4 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 font-medium"
                    >
                      🔄 Reset
                    </button>
                  </div>
                </div>

                {/* Upload to Collection */}
                {generatedPdf && (
                  <UploadToCertificateCollection
                    pdfBlob={generatedPdf}
                    eventName={certificateData.eventName}
                    participantName={certificateData.participantName}
                    eventDate={certificateData.eventDate}
                    onSuccess={handleUploadSuccess}
                  />
                )}
              </div>

              {/* Right Column - Certificate Preview */}
              <div className="bg-white rounded-lg p-6 shadow-sm border">
                <h2 className="text-xl font-semibold mb-4">Certificate Preview</h2>
                <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 overflow-auto">
                  <div className="flex justify-center">
                    <div ref={certificateRef} className="transform scale-75 origin-top">
                      <CertificateTemplate
                        studentName={certificateData.participantName || 'Participant Name'}
                        eventName={certificateData.eventName || 'Event Name'}
                        date={certificateData.eventDate ? new Date(certificateData.eventDate).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        }) : 'Event Date'}
                        organizationName={certificateData.organizationName}
                      />
                    </div>
                  </div>
                </div>

                {generatedPdf && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
                    <div className="flex items-center gap-2 text-green-800">
                      <span>✅</span>
                      <span className="font-medium">PDF Generated Successfully!</span>
                    </div>
                    <p className="text-green-700 text-sm mt-1">
                      You can now upload this certificate to the NFT collection.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'view' && (
            <CertificateCollectionViewer />
          )}
        </div>
      </div>
    </Web3Provider>
  );
}