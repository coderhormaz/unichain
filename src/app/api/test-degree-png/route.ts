/**
 * API endpoint to test the fixed degree certificate PNG generation
 * Navigate to /api/test-degree-png to generate a sample certificate
 */

import { NextResponse } from 'next/server';
import { generateDegreeCertificatePNG } from '@/lib/unified-degree-generator-server';

export async function GET() {
  try {
    const testData = {
      studentName: 'Hormaz',
      degreeProgram: 'Bachelor of Technology',
      specialization: 'Computer Science',
      graduationYear: 2024,
      gpa: 9.75,
      issueDate: '2024-12-15',
      studentId: 123
    };

    console.log('🧪 Testing Degree Certificate PNG Generation...');
    const pngBuffer = await generateDegreeCertificatePNG(testData);

    return new NextResponse(Buffer.from(pngBuffer), {
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': 'inline; filename="test-certificate.png"',
        'Content-Length': pngBuffer.length.toString(),
      },
    });

  } catch (error: any) {
    console.error('❌ Test failed:', error);
    return NextResponse.json(
      { error: error.message, stack: error.stack },
      { status: 500 }
    );
  }
}
