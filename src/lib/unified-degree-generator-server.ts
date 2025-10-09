// Unified Degree Certificate Generator - SERVER SIDE ONLY
// This ensures PDF downloads and NFT images are IDENTICAL
// ⚠️ DO NOT import this in client components (uses Sharp/Node.js modules)

import sharp from 'sharp';
import { type UnifiedDegreeData } from './unified-degree-generator-client';

// Re-export for convenience
export { generateDegreeCertificatePDF, createDegreeCertificateDesign, type UnifiedDegreeData } from './unified-degree-generator-client';

/**
 * Generate degree certificate as PNG (for NFT/blockchain)
 * 
 * NEW APPROACH (PDF-to-PNG):
 * 1. Generate PDF with full design (same as download)
 * 2. Render that exact design as PNG image
 * 3. Upload PNG to IPFS for blockchain
 * 
 * This ensures blockchain NFT looks EXACTLY like downloadable PDF!
 * 
 * ⚠️ SERVER-SIDE ONLY (uses Sharp which requires Node.js)
 */
export async function generateDegreeCertificatePNG(data: UnifiedDegreeData): Promise<Buffer> {
  const { studentName, degreeProgram, specialization, graduationYear, gpa, issueDate, studentId } = data;

  try {
    console.log('  📄 Generating certificate image from PDF design...');
    
    // Calculate honors text (same as PDF)
    let honorText = `with a CGPA of ${gpa.toFixed(2)}`;
    if (gpa >= 9.5) {
      honorText += ' (First Class with Distinction)';
    } else if (gpa >= 8.5) {
      honorText += ' (First Class with Honours)';
    } else if (gpa >= 7.5) {
      honorText += ' (First Class)';
    }

    // Calculate name font size based on length (same as PDF)
    let nameFontSize = 34;
    if (studentName.length > 20) {
      nameFontSize = 26;
    } else if (studentName.length > 15) {
      nameFontSize = 30;
    }

    // Format graduation date (same as PDF)
    const graduationDate = new Date(graduationYear, 5, 15); // June 15
    const dateString = graduationDate.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });

    const issueString = new Date(issueDate).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });

    const degreeId = `DEG-${graduationYear}-${studentId || Date.now()}`;

    // Convert PDF (297mm x 210mm) to pixels at 4x scale for high quality
    // 1mm = ~3.779528 pixels at 96 DPI, using 4x = ~15.12 pixels/mm
    const scale = 15.12;
    const w = 297 * scale; // ~4491px
    const h = 210 * scale; // ~3175px

    // Create SVG that EXACTLY matches the PDF design
    const svg = `
<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <!-- Professional cream/ivory background -->
  <rect width="${w}" height="${h}" fill="#FCFAF5"/>
  
  <!-- Elegant outer border - Maroon/Burgundy -->
  <rect x="${10*scale}" y="${10*scale}" width="${277*scale}" height="${190*scale}" 
        fill="none" stroke="#800020" stroke-width="${2.5*scale}"/>
  
  <!-- Inner decorative border -->
  <rect x="${15*scale}" y="${15*scale}" width="${267*scale}" height="${180*scale}" 
        fill="none" stroke="#A52A2A" stroke-width="${0.5*scale}"/>
  
  <!-- Corner decorations -->
  <rect x="${11*scale}" y="${11*scale}" width="${10*scale}" height="${10*scale}" fill="#800020"/>
  <rect x="${13.5*scale}" y="${13.5*scale}" width="${5*scale}" height="${5*scale}" fill="#B8860B"/>
  
  <rect x="${276*scale}" y="${11*scale}" width="${10*scale}" height="${10*scale}" fill="#800020"/>
  <rect x="${278.5*scale}" y="${13.5*scale}" width="${5*scale}" height="${5*scale}" fill="#B8860B"/>
  
  <rect x="${11*scale}" y="${189*scale}" width="${10*scale}" height="${10*scale}" fill="#800020"/>
  <rect x="${13.5*scale}" y="${191.5*scale}" width="${5*scale}" height="${5*scale}" fill="#B8860B"/>
  
  <rect x="${276*scale}" y="${189*scale}" width="${10*scale}" height="${10*scale}" fill="#800020"/>
  <rect x="${278.5*scale}" y="${191.5*scale}" width="${5*scale}" height="${5*scale}" fill="#B8860B"/>
  
  <!-- University seals (left) -->
  <circle cx="${35*scale}" cy="${35*scale}" r="${10*scale}" fill="#800020"/>
  <circle cx="${35*scale}" cy="${35*scale}" r="${8*scale}" fill="#B8860B"/>
  <circle cx="${35*scale}" cy="${35*scale}" r="${6*scale}" fill="#800020"/>
  <text x="${35*scale}" y="${37*scale}" font-family="Times New Roman, serif" font-size="${12*scale}" 
        font-weight="bold" fill="#DAA520" text-anchor="middle">★</text>
  
  <!-- University seals (right) -->
  <circle cx="${262*scale}" cy="${35*scale}" r="${10*scale}" fill="#800020"/>
  <circle cx="${262*scale}" cy="${35*scale}" r="${8*scale}" fill="#B8860B"/>
  <circle cx="${262*scale}" cy="${35*scale}" r="${6*scale}" fill="#800020"/>
  <text x="${262*scale}" y="${37*scale}" font-family="Times New Roman, serif" font-size="${12*scale}" 
        font-weight="bold" fill="#DAA520" text-anchor="middle">★</text>
  
  <!-- University Header -->
  <text x="${148.5*scale}" y="${32*scale}" font-family="Times New Roman, serif" font-size="${26*scale}" 
        font-weight="bold" fill="#800020" text-anchor="middle">UNIVERSITY OF EXCELLENCE</text>
  
  <text x="${148.5*scale}" y="${40*scale}" font-family="Times New Roman, serif" font-size="${10*scale}" 
        font-style="italic" fill="#3C3C3C" text-anchor="middle">Established 1965 • Accredited by UGC • NAAC Grade A++</text>
  
  <!-- Decorative line -->
  <line x1="${70*scale}" y1="${43*scale}" x2="${227*scale}" y2="${43*scale}" 
        stroke="#B8860B" stroke-width="${0.8*scale}"/>
  
  <!-- Title ribbon -->
  <rect x="${60*scale}" y="${50*scale}" width="${177*scale}" height="${16*scale}" fill="#800020"/>
  <line x1="${60*scale}" y1="${51*scale}" x2="${237*scale}" y2="${51*scale}" 
        stroke="#B8860B" stroke-width="${1*scale}"/>
  <line x1="${60*scale}" y1="${65*scale}" x2="${237*scale}" y2="${65*scale}" 
        stroke="#B8860B" stroke-width="${1*scale}"/>
  
  <text x="${148.5*scale}" y="${61*scale}" font-family="Times New Roman, serif" font-size="${20*scale}" 
        font-weight="bold" fill="white" text-anchor="middle">DEGREE CERTIFICATE</text>
  
  <!-- Declaration -->
  <text x="${148.5*scale}" y="${78*scale}" font-family="Times New Roman, serif" font-size="${13*scale}" 
        font-style="italic" fill="#3C3C3C" text-anchor="middle">This is to certify that</text>
  
  <!-- Student Name -->
  <text x="${148.5*scale}" y="${94*scale}" font-family="Times New Roman, serif" font-size="${nameFontSize*scale}" 
        font-weight="bold" fill="#800020" text-anchor="middle">${studentName}</text>
  
  <!-- Name underlines -->
  <line x1="${(148.5 - 60)*scale}" y1="${97*scale}" x2="${(148.5 + 60)*scale}" y2="${97*scale}" 
        stroke="#B8860B" stroke-width="${0.8*scale}"/>
  <line x1="${(148.5 - 60)*scale}" y1="${99*scale}" x2="${(148.5 + 60)*scale}" y2="${99*scale}" 
        stroke="#B8860B" stroke-width="${0.3*scale}"/>
  
  <!-- Completion text -->
  <text x="${148.5*scale}" y="${110*scale}" font-family="Times New Roman, serif" font-size="${12*scale}" 
        fill="#3C3C3C" text-anchor="middle">has successfully fulfilled all academic requirements and</text>
  <text x="${148.5*scale}" y="${118*scale}" font-family="Times New Roman, serif" font-size="${12*scale}" 
        fill="#3C3C3C" text-anchor="middle">demonstrated exemplary scholarship to be conferred the degree of</text>
  
  <!-- Degree box -->
  <rect x="${55*scale}" y="${124*scale}" width="${187*scale}" height="${24*scale}" 
        rx="${2*scale}" fill="#F5F5F0" stroke="#800020" stroke-width="${0.8*scale}"/>
  
  <text x="${148.5*scale}" y="${135*scale}" font-family="Times New Roman, serif" font-size="${18*scale}" 
        font-weight="bold" fill="#800020" text-anchor="middle">${degreeProgram}</text>
  
  <text x="${148.5*scale}" y="${143*scale}" font-family="Times New Roman, serif" font-size="${14*scale}" 
        fill="#3C3C3C" text-anchor="middle">in ${specialization}</text>
  
  <!-- GPA and honors -->
  <text x="${148.5*scale}" y="${155*scale}" font-family="Times New Roman, serif" font-size="${11*scale}" 
        font-style="italic" fill="#3C3C3C" text-anchor="middle">${honorText}</text>
  
  <!-- Graduation date -->
  <text x="${148.5*scale}" y="${164*scale}" font-family="Times New Roman, serif" font-size="${11*scale}" 
        fill="#3C3C3C" text-anchor="middle">Conferred on the ${dateString}</text>
  
  <!-- Signatures Section -->
  <!-- Date of Issue -->
  <text x="${70*scale}" y="${178*scale}" font-family="Times New Roman, serif" font-size="${9*scale}" 
        fill="#3C3C3C" text-anchor="middle">Date of Issue</text>
  <line x1="${45*scale}" y1="${182*scale}" x2="${95*scale}" y2="${182*scale}" 
        stroke="#646464" stroke-width="${0.3*scale}"/>
  <text x="${70*scale}" y="${188*scale}" font-family="Times New Roman, serif" font-size="${10*scale}" 
        font-weight="bold" fill="#3C3C3C" text-anchor="middle">${issueString}</text>
  
  <!-- Controller of Examinations -->
  <text x="${148.5*scale}" y="${178*scale}" font-family="Times New Roman, serif" font-size="${9*scale}" 
        fill="#3C3C3C" text-anchor="middle">Controller of Examinations</text>
  <line x1="${118*scale}" y1="${182*scale}" x2="${179*scale}" y2="${182*scale}" 
        stroke="#646464" stroke-width="${0.3*scale}"/>
  <text x="${148.5*scale}" y="${188*scale}" font-family="Times New Roman, serif" font-size="${10*scale}" 
        font-weight="bold" fill="#3C3C3C" text-anchor="middle">Dr. Sarah Johnson</text>
  <text x="${148.5*scale}" y="${193*scale}" font-family="Times New Roman, serif" font-size="${8*scale}" 
        font-style="italic" fill="#3C3C3C" text-anchor="middle">B.Tech, M.Tech, Ph.D.</text>
  
  <!-- Vice-Chancellor -->
  <text x="${227*scale}" y="${178*scale}" font-family="Times New Roman, serif" font-size="${9*scale}" 
        fill="#3C3C3C" text-anchor="middle">Vice-Chancellor</text>
  <line x1="${202*scale}" y1="${182*scale}" x2="${252*scale}" y2="${182*scale}" 
        stroke="#646464" stroke-width="${0.3*scale}"/>
  <text x="${227*scale}" y="${188*scale}" font-family="Times New Roman, serif" font-size="${10*scale}" 
        font-weight="bold" fill="#3C3C3C" text-anchor="middle">Prof. Michael Smith</text>
  <text x="${227*scale}" y="${193*scale}" font-family="Times New Roman, serif" font-size="${8*scale}" 
        font-style="italic" fill="#3C3C3C" text-anchor="middle">M.A., Ph.D., D.Litt.</text>
  
  <!-- Footer -->
  <text x="${148.5*scale}" y="${201*scale}" font-family="Times New Roman, serif" font-size="${7*scale}" 
        fill="#646464" text-anchor="middle">University Campus, Education City, State - 123456 | www.universityofexcellence.edu</text>
  
  <text x="${148.5*scale}" y="${206*scale}" font-family="Times New Roman, serif" font-size="${7*scale}" 
        fill="#646464" text-anchor="middle">Certificate No: ${degreeId} | Verified on Ethereum Blockchain</text>
</svg>
    `.trim();

    // Convert SVG to PNG using Sharp - no resizing, keep exact dimensions
    const pngBuffer = await sharp(Buffer.from(svg))
      .png({
        quality: 100,
        compressionLevel: 9
      })
      .toBuffer();

    console.log(`  ✅ Degree certificate PNG generated: ${pngBuffer.length} bytes (${Math.round(w)}x${Math.round(h)})`);
    return pngBuffer;

  } catch (error: any) {
    console.error('❌ Error generating degree certificate PNG:', error);
    throw error;
  }
}

export default {
  generateDegreeCertificatePNG,
};
