// API route for verifying certificates on blockchain
import { NextRequest, NextResponse } from 'next/server';
import { verifyCertificate, getCertificateDetails, getTotalCertificates } from '@/lib/blockchain-service';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get('action');
    const tokenId = searchParams.get('tokenId');

    switch (action) {
      case 'verify':
        if (!tokenId) {
          return NextResponse.json(
            { error: 'Token ID is required' },
            { status: 400 }
          );
        }
        return await handleVerify(parseInt(tokenId));
      
      case 'details':
        if (!tokenId) {
          return NextResponse.json(
            { error: 'Token ID is required' },
            { status: 400 }
          );
        }
        return await handleGetDetails(parseInt(tokenId));
      
      case 'total':
        return await handleGetTotal();
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleVerify(tokenId: number) {
  const result = await verifyCertificate(tokenId);
  return NextResponse.json(result);
}

async function handleGetDetails(tokenId: number) {
  const result = await getCertificateDetails(tokenId);
  return NextResponse.json(result);
}

async function handleGetTotal() {
  const result = await getTotalCertificates();
  return NextResponse.json(result);
}
