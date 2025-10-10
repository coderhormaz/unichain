'use client';

import React, { useState } from 'react';
import { useWeb3 } from './Web3Provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, Wallet, CheckCircle, ExternalLink } from '@/components/ui/lucide-react';

interface UploadToCertificateCollectionProps {
  pdfBlob?: Blob;
  eventName?: string;
  participantName?: string;
  eventDate?: string;
  onSuccess?: (result: any) => void;
}

export function UploadToCertificateCollection({
  pdfBlob,
  eventName: defaultEventName = '',
  participantName: defaultParticipantName = '',
  eventDate: defaultEventDate = '',
  onSuccess
}: UploadToCertificateCollectionProps) {
  const { address, isConnected, connect } = useWeb3();
  
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [error, setError] = useState<string>('');
  
  // Form state
  const [recipientAddress, setRecipientAddress] = useState(address || '');
  const [eventName, setEventName] = useState(defaultEventName);
  const [participantName, setParticipantName] = useState(defaultParticipantName);
  const [eventDate, setEventDate] = useState(defaultEventDate);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  // Update recipient address when wallet connects
  React.useEffect(() => {
    if (address && !recipientAddress) {
      setRecipientAddress(address);
    }
  }, [address, recipientAddress]);

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setError('');
    } else {
      setError('Please select a valid PDF file');
    }
  };

  // Create file from blob if provided
  React.useEffect(() => {
    if (pdfBlob && !pdfFile) {
      const fileName = `${eventName || 'certificate'}-${participantName || 'certificate'}.pdf`;
      const file = new File([pdfBlob], fileName, { type: 'application/pdf' });
      setPdfFile(file);
    }
  }, [pdfBlob, eventName, participantName, pdfFile]);

  const handleUpload = async () => {
    if (!isConnected) {
      setError('Please connect your wallet first');
      return;
    }

    if (!pdfFile) {
      setError('Please select or generate a PDF certificate');
      return;
    }

    if (!recipientAddress || !eventName || !participantName || !eventDate) {
      setError('Please fill in all required fields');
      return;
    }

    setIsUploading(true);
    setError('');
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append('pdfFile', pdfFile);
      formData.append('recipientAddress', recipientAddress);
      formData.append('eventName', eventName);
      formData.append('participantName', participantName);
      formData.append('eventDate', eventDate);

      const response = await fetch('/api/mint-certificate-to-collection', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed');
      }

      setUploadResult(result);
      onSuccess?.(result);
      
    } catch (err: any) {
      setError(err.message || 'Failed to upload certificate');
    } finally {
      setIsUploading(false);
    }
  };

  if (!isConnected) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Wallet className="h-5 w-5" />
            Connect Wallet
          </CardTitle>
          <CardDescription>
            Connect your wallet to upload certificates to the collection
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Button
              onClick={() => connect()}
              className="w-full"
              variant="outline"
            >
              Connect Wallet
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (uploadResult?.success) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2 text-green-600">
            <CheckCircle className="h-5 w-5" />
            Upload Successful!
          </CardTitle>
          <CardDescription>
            Certificate has been uploaded to IPFS and minted as NFT
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm space-y-2">
            <div>
              <span className="font-medium">Token ID:</span> {uploadResult.data.tokenId}
            </div>
            <div>
              <span className="font-medium">Contract:</span>{' '}
              <code className="text-xs bg-gray-100 px-1 rounded">
                {uploadResult.data.contractAddress}
              </code>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Transaction:</span>
              <a
                href={`${process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL}/tx/${uploadResult.data.transactionHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline flex items-center gap-1"
              >
                View <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">PDF:</span>
              <a
                href={uploadResult.data.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline flex items-center gap-1"
              >
                View PDF <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
          <Button 
            onClick={() => {
              setUploadResult(null);
              setError('');
            }}
            className="w-full"
            variant="outline"
          >
            Upload Another Certificate
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Upload to NFT Collection
        </CardTitle>
        <CardDescription>
          Upload your certificate PDF to IPFS and mint as NFT
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-4">
          <div>
            <Label htmlFor="recipient">Recipient Address</Label>
            <Input
              id="recipient"
              value={recipientAddress}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRecipientAddress(e.target.value)}
              placeholder="0x..."
              className="font-mono text-sm"
            />
          </div>

          <div>
            <Label htmlFor="eventName">Event Name</Label>
            <Input
              id="eventName"
              value={eventName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEventName(e.target.value)}
              placeholder="e.g., Blockchain Workshop"
            />
          </div>

          <div>
            <Label htmlFor="participantName">Participant Name</Label>
            <Input
              id="participantName"
              value={participantName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setParticipantName(e.target.value)}
              placeholder="e.g., John Doe"
            />
          </div>

          <div>
            <Label htmlFor="eventDate">Event Date</Label>
            <Input
              id="eventDate"
              type="date"
              value={eventDate}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEventDate(e.target.value)}
            />
          </div>

          {!pdfBlob && (
            <div>
              <Label htmlFor="pdfFile">Certificate PDF</Label>
              <Input
                id="pdfFile"
                type="file"
                accept=".pdf"
                onChange={handleFileSelect}
                className="cursor-pointer"
              />
            </div>
          )}

          {pdfFile && (
            <div className="text-sm text-green-600 bg-green-50 p-2 rounded">
              ✓ PDF ready: {pdfFile.name}
            </div>
          )}
        </div>

        <Button
          onClick={handleUpload}
          disabled={isUploading || !pdfFile || !recipientAddress || !eventName || !participantName || !eventDate}
          className="w-full"
        >
          {isUploading ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Uploading to IPFS & Minting...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Upload & Mint NFT
            </div>
          )}
        </Button>

        <div className="text-xs text-gray-500 text-center">
          Connected: {address?.slice(0, 6)}...{address?.slice(-4)}
        </div>
      </CardContent>
    </Card>
  );
}