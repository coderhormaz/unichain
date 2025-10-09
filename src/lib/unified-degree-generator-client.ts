// Unified Degree Certificate Generator - CLIENT SIDE (PDF only)
// This ensures PDF downloads and NFT images are IDENTICAL
// This file can be imported in client components

import jsPDF from 'jspdf';

export interface UnifiedDegreeData {
  studentName: string;
  degreeProgram: string;
  specialization: string;
  graduationYear: number;
  gpa: number;
  issueDate: string;
  studentId?: number;
}

/**
 * Generate degree certificate design (used by both PDF and PNG)
 * This is the SINGLE SOURCE OF TRUTH for certificate design
 */
export function createDegreeCertificateDesign(pdf: jsPDF, data: UnifiedDegreeData): jsPDF {
  const { studentName, degreeProgram, specialization, graduationYear, gpa, issueDate, studentId } = data;

  // Professional cream/ivory background
  pdf.setFillColor(252, 250, 245);
  pdf.rect(0, 0, 297, 210, 'F');

  // Elegant outer border - Maroon/Burgundy
  pdf.setDrawColor(128, 0, 32);
  pdf.setLineWidth(2.5);
  pdf.rect(10, 10, 277, 190);
  
  // Inner decorative border
  pdf.setDrawColor(165, 42, 42);
  pdf.setLineWidth(0.5);
  pdf.rect(15, 15, 267, 180);
  
  // Corner decorations
  const drawCornerDecoration = (x: number, y: number) => {
    pdf.setFillColor(128, 0, 32);
    const size = 10;
    pdf.rect(x, y, size, size, 'F');
    pdf.setFillColor(184, 134, 11);
    pdf.rect(x + 2.5, y + 2.5, size - 5, size - 5, 'F');
  };
  
  drawCornerDecoration(11, 11);
  drawCornerDecoration(276, 11);
  drawCornerDecoration(11, 189);
  drawCornerDecoration(276, 189);

  // University seals (left)
  pdf.setFillColor(128, 0, 32);
  pdf.circle(35, 35, 10, 'F');
  pdf.setFillColor(184, 134, 11);
  pdf.circle(35, 35, 8, 'F');
  pdf.setFillColor(128, 0, 32);
  pdf.circle(35, 35, 6, 'F');
  pdf.setTextColor(218, 165, 32);
  pdf.setFontSize(12);
  pdf.setFont('times', 'bold');
  pdf.text('★', 35, 37, { align: 'center' });

  // University seals (right)
  pdf.setFillColor(128, 0, 32);
  pdf.circle(262, 35, 10, 'F');
  pdf.setFillColor(184, 134, 11);
  pdf.circle(262, 35, 8, 'F');
  pdf.setFillColor(128, 0, 32);
  pdf.circle(262, 35, 6, 'F');
  pdf.setTextColor(218, 165, 32);
  pdf.text('★', 262, 37, { align: 'center' });

  // University Header
  pdf.setTextColor(128, 0, 32);
  pdf.setFontSize(26);
  pdf.setFont('times', 'bold');
  pdf.text('UNIVERSITY OF EXCELLENCE', 148.5, 32, { align: 'center' });
  
  pdf.setFontSize(10);
  pdf.setFont('times', 'italic');
  pdf.setTextColor(60, 60, 60);
  pdf.text('Established 1965 • Accredited by UGC • NAAC Grade A++', 148.5, 40, { align: 'center' });

  // Decorative line
  pdf.setDrawColor(184, 134, 11);
  pdf.setLineWidth(0.8);
  pdf.line(70, 43, 227, 43);

  // Title ribbon
  pdf.setFillColor(128, 0, 32);
  pdf.rect(60, 50, 177, 16, 'F');
  pdf.setDrawColor(184, 134, 11);
  pdf.setLineWidth(1);
  pdf.line(60, 51, 237, 51);
  pdf.line(60, 65, 237, 65);

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(20);
  pdf.setFont('times', 'bold');
  pdf.text('DEGREE CERTIFICATE', 148.5, 61, { align: 'center' });

  // Declaration
  pdf.setTextColor(60, 60, 60);
  pdf.setFontSize(13);
  pdf.setFont('times', 'italic');
  pdf.text('This is to certify that', 148.5, 78, { align: 'center' });

  // Student Name
  const nameLength = studentName.length;
  if (nameLength > 20) {
    pdf.setFontSize(26);
  } else if (nameLength > 15) {
    pdf.setFontSize(30);
  } else {
    pdf.setFontSize(34);
  }
  
  pdf.setTextColor(128, 0, 32);
  pdf.setFont('times', 'bold');
  pdf.text(studentName, 148.5, 94, { align: 'center' });
  
  // Name underlines
  pdf.setDrawColor(184, 134, 11);
  pdf.setLineWidth(0.8);
  const nameWidth = pdf.getTextWidth(studentName);
  pdf.line(148.5 - nameWidth/2 - 15, 97, 148.5 + nameWidth/2 + 15, 97);
  pdf.setLineWidth(0.3);
  pdf.line(148.5 - nameWidth/2 - 15, 99, 148.5 + nameWidth/2 + 15, 99);

  // Completion text
  pdf.setTextColor(60, 60, 60);
  pdf.setFontSize(12);
  pdf.setFont('times', 'normal');
  pdf.text('has successfully fulfilled all academic requirements and', 148.5, 110, { align: 'center' });
  pdf.text('demonstrated exemplary scholarship to be conferred the degree of', 148.5, 118, { align: 'center' });

  // Degree box
  pdf.setFillColor(245, 245, 240);
  pdf.setDrawColor(128, 0, 32);
  pdf.setLineWidth(0.8);
  pdf.roundedRect(55, 124, 187, 24, 2, 2, 'FD');
  
  pdf.setTextColor(128, 0, 32);
  pdf.setFontSize(18);
  pdf.setFont('times', 'bold');
  pdf.text(degreeProgram, 148.5, 135, { align: 'center' });
  
  pdf.setFontSize(14);
  pdf.setFont('times', 'normal');
  pdf.setTextColor(60, 60, 60);
  pdf.text(`in ${specialization}`, 148.5, 143, { align: 'center' });

  // GPA and honors
  pdf.setFontSize(11);
  pdf.setFont('times', 'italic');
  let honorText = `with a CGPA of ${gpa.toFixed(2)}`;
  if (gpa >= 9.5) {
    honorText += ' (First Class with Distinction)';
  } else if (gpa >= 8.5) {
    honorText += ' (First Class with Honours)';
  } else if (gpa >= 7.5) {
    honorText += ' (First Class)';
  }
  pdf.text(honorText, 148.5, 155, { align: 'center' });

  // Graduation date
  const graduationDate = new Date(graduationYear, 5, 15);
  const dateString = graduationDate.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  pdf.setFontSize(11);
  pdf.setFont('times', 'normal');
  pdf.text(`Conferred on the ${dateString}`, 148.5, 164, { align: 'center' });

  // Signatures
  pdf.setTextColor(60, 60, 60);
  pdf.setFontSize(9);
  pdf.text('Date of Issue', 70, 178, { align: 'center' });
  pdf.setDrawColor(100, 100, 100);
  pdf.setLineWidth(0.3);
  pdf.line(45, 182, 95, 182);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(10);
  pdf.text(new Date(issueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), 70, 188, { align: 'center' });

  pdf.setFont('times', 'normal');
  pdf.setFontSize(9);
  pdf.text('Controller of Examinations', 148.5, 178, { align: 'center' });
  pdf.line(118, 182, 179, 182);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(10);
  pdf.text('Dr. Sarah Johnson', 148.5, 188, { align: 'center' });
  pdf.setFont('times', 'italic');
  pdf.setFontSize(8);
  pdf.text('B.Tech, M.Tech, Ph.D.', 148.5, 193, { align: 'center' });

  pdf.setFont('times', 'normal');
  pdf.setFontSize(9);
  pdf.text('Vice-Chancellor', 227, 178, { align: 'center' });
  pdf.line(202, 182, 252, 182);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(10);
  pdf.text('Prof. Michael Smith', 227, 188, { align: 'center' });
  pdf.setFont('times', 'italic');
  pdf.setFontSize(8);
  pdf.text('M.A., Ph.D., D.Litt.', 227, 193, { align: 'center' });

  // Footer
  pdf.setFontSize(7);
  pdf.setFont('times', 'normal');
  pdf.setTextColor(100, 100, 100);
  pdf.text('University Campus, Education City, State - 123456 | www.universityofexcellence.edu', 148.5, 201, { align: 'center' });
  
  const degreeId = `DEG-${graduationYear}-${studentId || Date.now()}`;
  pdf.setFontSize(7);
  pdf.text(`Certificate No: ${degreeId} | Verified on Ethereum Blockchain`, 148.5, 206, { align: 'center' });

  return pdf;
}

/**
 * Generate degree certificate as PDF (for download)
 * Safe to use in client components
 */
export function generateDegreeCertificatePDF(data: UnifiedDegreeData): jsPDF {
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  return createDegreeCertificateDesign(pdf, data);
}

export default {
  generateDegreeCertificatePDF,
  createDegreeCertificateDesign,
};
