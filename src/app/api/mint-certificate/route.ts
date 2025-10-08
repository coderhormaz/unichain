// API route for minting certificates to blockchain
import { NextRequest, NextResponse } from 'next/server';
import { mintCertificate, batchMintCertificates, CertificateData } from '@/lib/blockchain-service';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case 'mint-single':
        return await handleSingleMint(data);
      
      case 'mint-batch':
        return await handleBatchMint(data);
      
      case 'mint-all':
        return await handleMintAll();
      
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

async function handleSingleMint(data: CertificateData) {
  // Mint single certificate
  const result = await mintCertificate(data);

  if (result.success && data.studentEmail) {
    // Save blockchain info to database
    const { error } = await supabase
      .from('certificate_students')
      .update({
        blockchain_token_id: result.tokenId,
        blockchain_tx_hash: result.transactionHash,
        blockchain_minted: true,
        blockchain_minted_at: new Date().toISOString()
      })
      .eq('name', data.studentName);

    if (error) {
      console.error('Error updating database:', error);
    }
  }

  return NextResponse.json(result);
}

async function handleBatchMint(data: { certificates: CertificateData[] }) {
  // Mint batch of certificates
  const result = await batchMintCertificates(data.certificates);

  if (result.success && result.tokenIds) {
    // Update database with blockchain info
    for (let i = 0; i < data.certificates.length; i++) {
      const cert = data.certificates[i];
      const tokenId = result.tokenIds[i];

      if (tokenId) {
        await supabase
          .from('certificate_students')
          .update({
            blockchain_token_id: tokenId,
            blockchain_tx_hash: result.transactionHash,
            blockchain_minted: true,
            blockchain_minted_at: new Date().toISOString()
          })
          .eq('name', cert.studentName);
      }
    }
  }

  return NextResponse.json(result);
}

async function handleMintAll() {
  // Get all students from database
  const { data: students, error } = await supabase
    .from('certificate_students')
    .select('*')
    .is('blockchain_minted', null);

  if (error) {
    return NextResponse.json(
      { error: 'Failed to fetch students from database' },
      { status: 500 }
    );
  }

  if (!students || students.length === 0) {
    return NextResponse.json(
      { error: 'No students found to mint certificates' },
      { status: 404 }
    );
  }

  // Prepare certificate data
  const certificates: CertificateData[] = students.map(student => ({
    studentName: student.name,
    studentEmail: student.email || undefined,
    eventName: 'Event Excellence',
    issueDate: new Date().toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }),
    description: `Certificate of Excellence awarded to ${student.name}`
  }));

  // Batch mint
  const result = await batchMintCertificates(certificates);

  if (result.success && result.tokenIds) {
    // Update database
    for (let i = 0; i < students.length; i++) {
      const student = students[i];
      const tokenId = result.tokenIds[i];

      if (tokenId) {
        await supabase
          .from('certificate_students')
          .update({
            blockchain_token_id: tokenId,
            blockchain_tx_hash: result.transactionHash,
            blockchain_minted: true,
            blockchain_minted_at: new Date().toISOString()
          })
          .eq('id', student.id);
      }
    }
  }

  return NextResponse.json(result);
}
