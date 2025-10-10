// Test Degree Minting API
const fetch = require('node-fetch');

async function testDegreeMinting() {
  try {
    console.log('🧪 Testing Degree Minting API...\n');

    const testData = {
      studentName: 'Test Student',
      degreeProgram: 'Bachelor of Technology',
      specialization: 'Computer Science Engineering',
      graduationYear: 2024,
      gpa: '8.50',
      recipientAddress: '0x0bd4c930cb9f5845930e270d1a50c58ce76055a1'
    };

    console.log('📤 Sending request to http://localhost:3001/api/mint-degree-to-collection');
    console.log('📋 Data:', JSON.stringify(testData, null, 2), '\n');

    const response = await fetch('http://localhost:3001/api/mint-degree-to-collection', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });

    console.log(`📊 Response Status: ${response.status} ${response.statusText}\n`);

    const result = await response.json();
    console.log('📥 Response:', JSON.stringify(result, null, 2));

    if (response.ok) {
      console.log('\n✅ Success!');
    } else {
      console.log('\n❌ Failed!');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.stack) {
      console.error('\nStack trace:', error.stack);
    }
  }
}

testDegreeMinting();
