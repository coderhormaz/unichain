// Certificate Image Generator for NFTs
// Generates a simple certificate image using Canvas API

interface CertificateImageData {
  studentName: string;
  eventName: string;
  issueDate: string;
  achievement?: string;
  issuerName?: string;
}

/**
 * Generate a certificate image as SVG (can be uploaded to IPFS)
 */
export function generateCertificateSVG(data: CertificateImageData): string {
  const { studentName, eventName, issueDate, achievement, issuerName } = data;

  const svg = `
<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="800" height="600" fill="url(#grad1)"/>
  
  <!-- Gradient Definition -->
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Border -->
  <rect x="30" y="30" width="740" height="540" fill="none" stroke="white" stroke-width="3" rx="10"/>
  <rect x="40" y="40" width="720" height="520" fill="none" stroke="white" stroke-width="1" rx="8"/>
  
  <!-- Header -->
  <text x="400" y="100" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="white" text-anchor="middle">
    CERTIFICATE
  </text>
  <text x="400" y="130" font-family="Arial, sans-serif" font-size="20" fill="white" text-anchor="middle" opacity="0.9">
    OF ${achievement || 'EXCELLENCE'}
  </text>
  
  <!-- Line -->
  <line x1="250" y1="145" x2="550" y2="145" stroke="white" stroke-width="2" opacity="0.7"/>
  
  <!-- This is to certify that -->
  <text x="400" y="200" font-family="Arial, sans-serif" font-size="18" fill="white" text-anchor="middle" opacity="0.9">
    This is to certify that
  </text>
  
  <!-- Student Name Box -->
  <rect x="150" y="220" width="500" height="80" fill="rgba(255,255,255,0.1)" rx="10"/>
  <text x="400" y="270" font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="white" text-anchor="middle">
    ${studentName.toUpperCase()}
  </text>
  
  <!-- Event Text -->
  <text x="400" y="340" font-family="Arial, sans-serif" font-size="18" fill="white" text-anchor="middle" opacity="0.9">
    has successfully completed
  </text>
  <text x="400" y="375" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="white" text-anchor="middle">
    ${eventName}
  </text>
  
  <!-- Issue Date -->
  <text x="400" y="440" font-family="Arial, sans-serif" font-size="16" fill="white" text-anchor="middle" opacity="0.8">
    Issued on: ${new Date(issueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
  </text>
  
  <!-- Issuer -->
  ${issuerName ? `
  <text x="400" y="500" font-family="Arial, sans-serif" font-size="16" fill="white" text-anchor="middle" opacity="0.8">
    ${issuerName}
  </text>
  <line x1="300" y1="510" x2="500" y2="510" stroke="white" stroke-width="1" opacity="0.6"/>
  <text x="400" y="530" font-family="Arial, sans-serif" font-size="12" fill="white" text-anchor="middle" opacity="0.7">
    Authorized Signatory
  </text>
  ` : ''}
  
  <!-- Decorative Elements -->
  <circle cx="80" cy="80" r="20" fill="rgba(255,255,255,0.1)"/>
  <circle cx="720" cy="80" r="20" fill="rgba(255,255,255,0.1)"/>
  <circle cx="80" cy="520" r="20" fill="rgba(255,255,255,0.1)"/>
  <circle cx="720" cy="520" r="20" fill="rgba(255,255,255,0.1)"/>
</svg>
  `.trim();

  return svg;
}

/**
 * Generate certificate image as base64 data URI
 */
export function generateCertificateDataURI(data: CertificateImageData): string {
  const svg = generateCertificateSVG(data);
  const base64 = Buffer.from(svg).toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
}

/**
 * Generate certificate image as PNG Buffer (better for blockchain explorers)
 * PNG format is much better supported by Etherscan and OpenSea than SVG
 */
export async function generateCertificatePNG(data: CertificateImageData): Promise<Buffer> {
  try {
    const sharp = (await import('sharp')).default;
    const svg = generateCertificateSVG(data);
    const svgBuffer = Buffer.from(svg, 'utf-8');
    
    // Convert SVG to PNG with high quality
    const pngBuffer = await sharp(svgBuffer)
      .resize(1200, 900) // Higher resolution for better quality
      .png({
        quality: 95,
        compressionLevel: 6,
      })
      .toBuffer();
    
    console.log(`  ✅ PNG generated: ${pngBuffer.length} bytes`);
    return pngBuffer;
  } catch (error: any) {
    console.error('❌ Error generating PNG:', error);
    // Fallback to SVG if PNG conversion fails
    const svg = generateCertificateSVG(data);
    return Buffer.from(svg, 'utf-8');
  }
}

/**
 * Generate certificate image as Blob for upload (SVG format)
 * @deprecated Use generateCertificatePNG() instead for better blockchain explorer compatibility
 */
export function generateCertificateBlob(data: CertificateImageData): Blob {
  const svg = generateCertificateSVG(data);
  return new Blob([svg], { type: 'image/svg+xml' });
}

/**
 * Use a public certificate placeholder image
 * This is a fallback if image generation fails
 */
export function getPlaceholderCertificateImage(): string {
  // Using a simple base64 encoded certificate icon
  return 'data:image/svg+xml;base64,' + Buffer.from(`
<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
  <rect width="400" height="300" fill="#667eea"/>
  <rect x="20" y="20" width="360" height="260" fill="none" stroke="white" stroke-width="2" rx="5"/>
  <text x="200" y="150" font-family="Arial" font-size="24" fill="white" text-anchor="middle" font-weight="bold">
    CERTIFICATE
  </text>
  <text x="200" y="180" font-family="Arial" font-size="16" fill="white" text-anchor="middle">
    Blockchain Verified
  </text>
</svg>
  `).toString('base64');
}

/**
 * Degree Certificate specific data interface
 */
interface DegreeCertificateData {
  studentName: string;
  degreeProgram: string;
  specialization: string;
  graduationYear: number;
  gpa: number;
  honors?: string;
  issueDate: string;
  issuerName?: string;
  issuerDesignation?: string;
}

/**
 * Generate a degree certificate image as SVG
 * Simple design that renders well with Sharp (like event certificates)
 */
export function generateDegreeCertificateSVG(data: DegreeCertificateData): string {
  const { studentName, degreeProgram, specialization, graduationYear, gpa, issueDate, issuerName, issuerDesignation } = data;

  // Calculate honor text based on GPA
  let honorText = `CGPA: ${gpa.toFixed(2)}`;
  if (gpa >= 9.5) {
    honorText += ' (First Class with Distinction)';
  } else if (gpa >= 8.5) {
    honorText += ' (First Class with Honours)';
  } else if (gpa >= 7.5) {
    honorText += ' (First Class)';
  }

  const svg = `
<svg width="1200" height="850" xmlns="http://www.w3.org/2000/svg">
  <!-- Background gradient with maroon/burgundy -->
  <rect width="1200" height="850" fill="url(#degreeGrad)"/>
  
  <!-- Gradient Definition -->
  <defs>
    <linearGradient id="degreeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#8B0000;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#B8860B;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Elegant borders -->
  <rect x="40" y="40" width="1120" height="770" fill="none" stroke="#FFD700" stroke-width="5" rx="15"/>
  <rect x="50" y="50" width="1100" height="750" fill="none" stroke="#FFD700" stroke-width="2" rx="12"/>
  
  <!-- Corner decorations -->
  <circle cx="90" cy="90" r="20" fill="rgba(255,215,0,0.3)"/>
  <circle cx="1110" cy="90" r="20" fill="rgba(255,215,0,0.3)"/>
  <circle cx="90" cy="760" r="20" fill="rgba(255,215,0,0.3)"/>
  <circle cx="1110" cy="760" r="20" fill="rgba(255,215,0,0.3)"/>
  
  <!-- University Header -->
  <text x="600" y="120" font-family="Georgia, serif" font-size="48" font-weight="bold" fill="#FFD700" text-anchor="middle">
    UNIVERSITY OF EXCELLENCE
  </text>
  <text x="600" y="155" font-family="Georgia, serif" font-size="20" font-style="italic" fill="white" text-anchor="middle" opacity="0.9">
    Established 1965 • Accredited by UGC • NAAC Grade A++
  </text>
  
  <!-- Decorative line -->
  <line x1="350" y1="170" x2="850" y2="170" stroke="#FFD700" stroke-width="2" opacity="0.7"/>
  
  <!-- Main Title -->
  <rect x="250" y="190" width="700" height="70" fill="rgba(139,0,0,0.8)" rx="10"/>
  <text x="600" y="235" font-family="Georgia, serif" font-size="42" font-weight="bold" fill="white" text-anchor="middle">
    DEGREE CERTIFICATE
  </text>
  
  <!-- This is to certify that -->
  <text x="600" y="300" font-family="Georgia, serif" font-size="22" font-style="italic" fill="white" text-anchor="middle" opacity="0.9">
    This is to certify that
  </text>
  
  <!-- Student Name Box -->
  <rect x="200" y="320" width="800" height="90" fill="rgba(255,255,255,0.15)" rx="12"/>
  <text x="600" y="375" font-family="Georgia, serif" font-size="44" font-weight="bold" fill="white" text-anchor="middle">
    ${studentName}
  </text>
  
  <!-- Degree text -->
  <text x="600" y="445" font-family="Georgia, serif" font-size="20" fill="white" text-anchor="middle" opacity="0.9">
    has successfully fulfilled all academic requirements and
  </text>
  <text x="600" y="475" font-family="Georgia, serif" font-size="20" fill="white" text-anchor="middle" opacity="0.9">
    demonstrated exemplary scholarship to be conferred the degree of
  </text>
  
  <!-- Degree Program Box -->
  <rect x="180" y="495" width="840" height="110" fill="rgba(255,215,0,0.15)" stroke="#FFD700" stroke-width="3" rx="12"/>
  <text x="600" y="540" font-family="Georgia, serif" font-size="36" font-weight="bold" fill="#FFD700" text-anchor="middle">
    ${degreeProgram}
  </text>
  <text x="600" y="575" font-family="Georgia, serif" font-size="28" fill="white" text-anchor="middle">
    in ${specialization}
  </text>
  
  <!-- CGPA and Honors -->
  <text x="600" y="630" font-family="Georgia, serif" font-size="22" font-style="italic" fill="white" text-anchor="middle" opacity="0.9">
    ${honorText}
  </text>
  
  <!-- Graduation Date -->
  <text x="600" y="665" font-family="Georgia, serif" font-size="20" fill="white" text-anchor="middle" opacity="0.9">
    Conferred on ${new Date(graduationYear, 5, 15).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
  </text>
  
  <!-- Issue Date -->
  <text x="600" y="700" font-family="Georgia, serif" font-size="18" fill="white" text-anchor="middle" opacity="0.8">
    Issued on: ${new Date(issueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
  </text>
  
  <!-- Signatures -->
  <text x="300" y="750" font-family="Georgia, serif" font-size="18" fill="white" text-anchor="middle" opacity="0.9">
    ${issuerName || 'Dr. Sarah Johnson'}
  </text>
  <line x1="200" y1="760" x2="400" y2="760" stroke="#FFD700" stroke-width="2" opacity="0.7"/>
  <text x="300" y="780" font-family="Georgia, serif" font-size="14" fill="white" text-anchor="middle" opacity="0.8">
    ${issuerDesignation || 'Controller of Examinations'}
  </text>
  
  <text x="900" y="750" font-family="Georgia, serif" font-size="18" fill="white" text-anchor="middle" opacity="0.9">
    Prof. Michael Smith
  </text>
  <line x1="800" y1="760" x2="1000" y2="760" stroke="#FFD700" stroke-width="2" opacity="0.7"/>
  <text x="900" y="780" font-family="Georgia, serif" font-size="14" fill="white" text-anchor="middle" opacity="0.8">
    Vice-Chancellor
  </text>
  
  <!-- Footer -->
  <text x="600" y="810" font-family="Georgia, serif" font-size="12" fill="white" text-anchor="middle" opacity="0.7">
    Certificate No: DEG-${graduationYear}-${Date.now().toString().slice(-6)} | Verified on Ethereum Blockchain
  </text>
</svg>
  `.trim();

  return svg;
}

/**
 * Generate degree certificate image as PNG Buffer
 * Uses the SAME method as event certificates (SVG + Sharp)
 */
export async function generateDegreeCertificatePNG(data: DegreeCertificateData): Promise<Buffer> {
  try {
    const sharp = (await import('sharp')).default;
    const svg = generateDegreeCertificateSVG(data);
    const svgBuffer = Buffer.from(svg, 'utf-8');
    
    // Convert SVG to PNG with high quality (same as event certificates)
    const pngBuffer = await sharp(svgBuffer)
      .resize(1800, 1275) // Higher resolution for degree certificates
      .png({
        quality: 95,
        compressionLevel: 6,
      })
      .toBuffer();
    
    console.log(`  ✅ Degree certificate PNG generated: ${pngBuffer.length} bytes`);
    return pngBuffer;
  } catch (error: any) {
    console.error('❌ Error generating degree certificate PNG:', error);
    // Fallback to SVG if PNG conversion fails
    const svg = generateDegreeCertificateSVG(data);
    return Buffer.from(svg, 'utf-8');
  }
}

export default {
  generateCertificateSVG,
  generateCertificateDataURI,
  generateCertificateBlob,
  generateCertificatePNG,
  getPlaceholderCertificateImage,
  generateDegreeCertificateSVG,
  generateDegreeCertificatePNG,
};
