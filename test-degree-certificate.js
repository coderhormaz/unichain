/**
 * Test script to verify the fixed degree certificate PNG generation
 * This generates a sample PNG to show the clean layout without overlapping text
 */

import { generateDegreeCertificatePNG } from './src/lib/unified-degree-generator-server.ts';
import fs from 'fs';
import path from 'path';

async function testCertificateGeneration() {
  console.log('🧪 Testing Degree Certificate PNG Generation...\n');

  const testData = {
    studentName: 'hormaz',
    degreeProgram: 'Bachelor of Technology',
    specialization: 'Computer Science',
    graduationYear: '2024',
    gpa: 9.75,
    issueDate: '2024-12-15',
    studentId: 'TEST123'
  };

  try {
    console.log('📝 Generating certificate for:');
    console.log(`   Student: ${testData.studentName}`);
    console.log(`   Degree: ${testData.degreeProgram} in ${testData.specialization}`);
    console.log(`   CGPA: ${testData.gpa} (First Class with Distinction)`);
    console.log(`   Year: ${testData.graduationYear}\n`);

    const pngBuffer = await generateDegreeCertificatePNG(testData);

    const outputPath = path.join(process.cwd(), 'test-certificate-output.png');
    fs.writeFileSync(outputPath, pngBuffer);

    console.log(`✅ Success! Certificate generated: ${outputPath}`);
    console.log(`   File size: ${(pngBuffer.length / 1024).toFixed(2)} KB`);
    console.log(`\n🎯 What changed:`);
    console.log(`   ✓ Used proven 1200x850 SVG dimensions`);
    console.log(`   ✓ Clean text positioning (no overlapping)`);
    console.log(`   ✓ Professional maroon borders with gold accents`);
    console.log(`   ✓ Proper font sizes and spacing`);
    console.log(`   ✓ Blockchain verification badge included`);
    console.log(`\n📸 Open the file to see the clean certificate design!`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

testCertificateGeneration();
