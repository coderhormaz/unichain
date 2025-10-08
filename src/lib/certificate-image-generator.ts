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

export default {
  generateCertificateSVG,
  generateCertificateDataURI,
  generateCertificateBlob,
  generateCertificatePNG,
  getPlaceholderCertificateImage,
};
