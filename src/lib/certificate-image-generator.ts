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
 */
export function generateDegreeCertificateSVG(data: DegreeCertificateData): string {
  const { studentName, degreeProgram, specialization, graduationYear, gpa, honors, issueDate, issuerName, issuerDesignation } = data;

  const svg = `
<svg width="900" height="650" xmlns="http://www.w3.org/2000/svg">
  <!-- Background with gradient -->
  <rect width="900" height="650" fill="url(#degreeGrad)"/>
  
  <!-- Gradient Definition -->
  <defs>
    <linearGradient id="degreeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e3c72;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#2a5298;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Outer Border -->
  <rect x="30" y="30" width="840" height="590" fill="none" stroke="#FFD700" stroke-width="4" rx="15"/>
  <rect x="40" y="40" width="820" height="570" fill="none" stroke="#FFD700" stroke-width="2" rx="12"/>
  
  <!-- University Header -->
  <text x="450" y="90" font-family="Georgia, serif" font-size="42" font-weight="bold" fill="#FFD700" text-anchor="middle">
    DEGREE CERTIFICATE
  </text>
  <text x="450" y="120" font-family="Georgia, serif" font-size="18" fill="white" text-anchor="middle" opacity="0.9">
    This is to certify that
  </text>
  
  <!-- Decorative Line -->
  <line x1="280" y1="135" x2="620" y2="135" stroke="#FFD700" stroke-width="2" opacity="0.7"/>
  
  <!-- Student Name Box -->
  <rect x="150" y="155" width="600" height="90" fill="rgba(255,255,255,0.15)" rx="12"/>
  <text x="450" y="210" font-family="Georgia, serif" font-size="38" font-weight="bold" fill="white" text-anchor="middle">
    ${studentName.toUpperCase()}
  </text>
  
  <!-- Degree Award Text -->
  <text x="450" y="280" font-family="Georgia, serif" font-size="20" fill="white" text-anchor="middle" opacity="0.9">
    has been awarded the degree of
  </text>
  
  <!-- Degree Program Box -->
  <rect x="120" y="295" width="660" height="100" fill="rgba(255,215,0,0.1)" stroke="#FFD700" stroke-width="2" rx="10"/>
  <text x="450" y="335" font-family="Georgia, serif" font-size="28" font-weight="bold" fill="#FFD700" text-anchor="middle">
    ${degreeProgram}
  </text>
  <text x="450" y="370" font-family="Georgia, serif" font-size="22" fill="white" text-anchor="middle">
    ${specialization}
  </text>
  
  <!-- Academic Performance -->
  <g transform="translate(120, 420)">
    <text x="0" y="0" font-family="Georgia, serif" font-size="18" fill="white" opacity="0.9">
      <tspan x="0" dy="0">Graduation Year: </tspan>
      <tspan font-weight="bold" fill="#FFD700">${graduationYear}</tspan>
    </text>
    <text x="0" y="25" font-family="Georgia, serif" font-size="18" fill="white" opacity="0.9">
      <tspan x="0" dy="0">CGPA: </tspan>
      <tspan font-weight="bold" fill="#FFD700">${gpa.toFixed(2)}</tspan>
    </text>
    ${honors ? `
    <text x="0" y="50" font-family="Georgia, serif" font-size="18" fill="white" opacity="0.9">
      <tspan x="0" dy="0">Honors: </tspan>
      <tspan font-weight="bold" fill="#FFD700">${honors}</tspan>
    </text>
    ` : ''}
  </g>
  
  <!-- Issue Date -->
  <text x="450" y="${honors ? 510 : 485}" font-family="Georgia, serif" font-size="16" fill="white" text-anchor="middle" opacity="0.8">
    Issued on: ${new Date(issueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
  </text>
  
  <!-- Issuer Signature -->
  ${issuerName ? `
  <g transform="translate(450, ${honors ? 540 : 515})">
    <text x="0" y="0" font-family="Georgia, serif" font-size="18" fill="white" text-anchor="middle" font-weight="bold">
      ${issuerName}
    </text>
    <line x1="-100" y1="10" x2="100" y2="10" stroke="#FFD700" stroke-width="2" opacity="0.8"/>
    <text x="0" y="30" font-family="Georgia, serif" font-size="14" fill="white" text-anchor="middle" opacity="0.8">
      ${issuerDesignation || 'Authorized Signatory'}
    </text>
  </g>
  ` : ''}
  
  <!-- Decorative Corner Elements -->
  <circle cx="70" cy="70" r="15" fill="rgba(255,215,0,0.2)"/>
  <circle cx="830" cy="70" r="15" fill="rgba(255,215,0,0.2)"/>
  <circle cx="70" cy="580" r="15" fill="rgba(255,215,0,0.2)"/>
  <circle cx="830" cy="580" r="15" fill="rgba(255,215,0,0.2)"/>
  
  <!-- Academic Seal (decorative) -->
  <circle cx="800" cy="450" r="40" fill="none" stroke="#FFD700" stroke-width="2" opacity="0.5"/>
  <circle cx="800" cy="450" r="35" fill="none" stroke="#FFD700" stroke-width="1" opacity="0.3"/>
  <text x="800" y="455" font-family="Georgia, serif" font-size="12" fill="#FFD700" text-anchor="middle" font-weight="bold">VERIFIED</text>
</svg>
  `.trim();

  return svg;
}

/**
 * Generate degree certificate image as PNG Buffer
 */
export async function generateDegreeCertificatePNG(data: DegreeCertificateData): Promise<Buffer> {
  try {
    const sharp = (await import('sharp')).default;
    const svg = generateDegreeCertificateSVG(data);
    const svgBuffer = Buffer.from(svg, 'utf-8');
    
    // Convert SVG to PNG with high quality
    const pngBuffer = await sharp(svgBuffer)
      .resize(1350, 975) // Higher resolution for degree certificates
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
