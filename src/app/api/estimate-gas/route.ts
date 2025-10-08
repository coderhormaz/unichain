// API route for estimating gas costs
import { NextRequest, NextResponse } from 'next/server';
import { estimateGasCosts } from '@/lib/blockchain-service';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const count = searchParams.get('count');
    
    const numberOfCertificates = count ? parseInt(count) : 1;
    
    const result = await estimateGasCosts(numberOfCertificates);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
