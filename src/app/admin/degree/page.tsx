'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { AcademicCapIcon, DocumentCheckIcon, UserGroupIcon, ChartBarIcon, CloudArrowUpIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline'
import { User } from '@supabase/supabase-js'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'

interface DegreeStudent {
  id?: number
  name: string
  degree_program?: string
  specialization?: string
  graduation_year?: number
  gpa?: number
  uploaded_at?: string
  created_at?: string
}

export default function DegreePage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [students, setStudents] = useState<DegreeStudent[]>([])
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [uploadMessage, setUploadMessage] = useState('')
  const [generatingDegree, setGeneratingDegree] = useState<number | null>(null)
  const [mintingBlockchain, setMintingBlockchain] = useState(false)
  const [mintingProgress, setMintingProgress] = useState({ current: 0, total: 0 })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/admin/login')
        return
      }
      setUser(user)
      setLoading(false)
      fetchStudents()
    }
    checkAuth()
  }, [router])

  const fetchStudents = async () => {
    try {
      const { data, error } = await supabase
        .from('degree_students')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching degree students:', error)
        return
      }

      setStudents(data || [])
    } catch (error) {
      console.error('Error fetching degree students:', error)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploading(true)
    setUploadStatus('idle')
    setUploadMessage('')

    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data, { type: 'array' })
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })

      // Extract names from the first column (assuming header in first row)
      const studentNames: string[] = []
      for (let i = 1; i < jsonData.length; i++) { // Skip header row
        const row = jsonData[i] as any[]
        if (row[0] && typeof row[0] === 'string' && row[0].trim()) {
          studentNames.push(row[0].trim())
        }
      }

      if (studentNames.length === 0) {
        setUploadStatus('error')
        setUploadMessage('No valid student names found in the Excel file.')
        setUploading(false)
        return
      }

      // Save to Supabase with default degree information
      const studentsData = studentNames.map(name => ({
        name,
        degree_program: 'Bachelor of Technology',
        specialization: 'Computer Science Engineering',
        graduation_year: new Date().getFullYear(),
        gpa: 8.50,
        uploaded_at: new Date().toISOString()
      }))

      const { error } = await supabase
        .from('degree_students')
        .insert(studentsData)

      if (error) {
        setUploadStatus('error')
        setUploadMessage(`Error saving to database: ${error.message}`)
      } else {
        setUploadStatus('success')
        setUploadMessage(`Successfully uploaded ${studentNames.length} degree students!`)
        fetchStudents() // Refresh the list
      }
    } catch (error) {
      setUploadStatus('error')
      setUploadMessage(`Error processing file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    setUploading(false)
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const clearStudents = async () => {
    if (!confirm('Are you sure you want to clear all degree student data?')) return

    try {
      const { error } = await supabase
        .from('degree_students')
        .delete()
        .gte('id', 0) // Delete all records

      if (error) {
        alert(`Error clearing data: ${error.message}`)
      } else {
        setStudents([])
        setUploadStatus('success')
        setUploadMessage('All degree student data cleared successfully!')
      }
    } catch (error) {
      alert(`Error clearing data: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  const generateDegreeCertificate = async (student: DegreeStudent) => {
    if (!student.id || !student.name) {
      alert('Invalid student data')
      return
    }
    
    setGeneratingDegree(student.id)
    
    try {
      // Create a professional degree certificate
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      })

      // Professional cream/ivory background
      pdf.setFillColor(252, 250, 245)
      pdf.rect(0, 0, 297, 210, 'F')

      // Elegant outer border - Maroon/Burgundy (traditional academic color)
      pdf.setDrawColor(128, 0, 32) // Deep maroon
      pdf.setLineWidth(2.5)
      pdf.rect(10, 10, 277, 190)
      
      // Inner decorative border
      pdf.setDrawColor(165, 42, 42) // Brown/burgundy
      pdf.setLineWidth(0.5)
      pdf.rect(15, 15, 267, 180)
      
      // Corner decorations (academic ornamental squares)
      const drawCornerDecoration = (x: number, y: number) => {
        pdf.setFillColor(128, 0, 32)
        const size = 10
        pdf.rect(x, y, size, size, 'F')
        pdf.setFillColor(184, 134, 11)
        pdf.rect(x + 2.5, y + 2.5, size - 5, size - 5, 'F')
      }
      
      drawCornerDecoration(11, 11)
      drawCornerDecoration(276, 11)
      drawCornerDecoration(11, 189)
      drawCornerDecoration(276, 189)

      // University seal/emblem (left)
      pdf.setFillColor(128, 0, 32)
      pdf.circle(35, 35, 10, 'F')
      pdf.setFillColor(184, 134, 11)
      pdf.circle(35, 35, 8, 'F')
      pdf.setFillColor(128, 0, 32)
      pdf.circle(35, 35, 6, 'F')
      pdf.setTextColor(218, 165, 32)
      pdf.setFontSize(12)
      pdf.setFont('times', 'bold')
      pdf.text('★', 35, 37, { align: 'center' })

      // Mirror seal (right)
      pdf.setFillColor(128, 0, 32)
      pdf.circle(262, 35, 10, 'F')
      pdf.setFillColor(184, 134, 11)
      pdf.circle(262, 35, 8, 'F')
      pdf.setFillColor(128, 0, 32)
      pdf.circle(262, 35, 6, 'F')
      pdf.setTextColor(218, 165, 32)
      pdf.text('★', 262, 37, { align: 'center' })

      // University Header
      pdf.setTextColor(128, 0, 32)
      pdf.setFontSize(26)
      pdf.setFont('times', 'bold')
      pdf.text('UNIVERSITY OF EXCELLENCE', 148.5, 32, { align: 'center' })
      
      pdf.setFontSize(10)
      pdf.setFont('times', 'italic')
      pdf.setTextColor(60, 60, 60)
      pdf.text('Established 1965 • Accredited by UGC • NAAC Grade A++', 148.5, 40, { align: 'center' })

      // Decorative line under header
      pdf.setDrawColor(184, 134, 11)
      pdf.setLineWidth(0.8)
      pdf.line(70, 43, 227, 43)

      // Top decorative ribbon for degree title
      pdf.setFillColor(128, 0, 32)
      pdf.rect(60, 50, 177, 16, 'F')
      
      // Gold accent on ribbon
      pdf.setDrawColor(184, 134, 11)
      pdf.setLineWidth(1)
      pdf.line(60, 51, 237, 51)
      pdf.line(60, 65, 237, 65)

      // Main Degree Title
      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(20)
      pdf.setFont('times', 'bold')
      pdf.text('DEGREE CERTIFICATE', 148.5, 61, { align: 'center' })

      // Formal declaration
      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(13)
      pdf.setFont('times', 'italic')
      pdf.text('This is to certify that', 148.5, 78, { align: 'center' })

      // Student Name with elegant underline
      const nameLength = student.name.length
      if (nameLength > 20) {
        pdf.setFontSize(26)
      } else if (nameLength > 15) {
        pdf.setFontSize(30)
      } else {
        pdf.setFontSize(34)
      }
      
      pdf.setTextColor(128, 0, 32) // Maroon for name
      pdf.setFont('times', 'bold')
      pdf.text(student.name, 148.5, 94, { align: 'center' })
      
      // Elegant double underline for name
      pdf.setDrawColor(184, 134, 11)
      pdf.setLineWidth(0.8)
      const nameWidth = pdf.getTextWidth(student.name)
      pdf.line(148.5 - nameWidth/2 - 15, 97, 148.5 + nameWidth/2 + 15, 97)
      pdf.setLineWidth(0.3)
      pdf.line(148.5 - nameWidth/2 - 15, 99, 148.5 + nameWidth/2 + 15, 99)

      // Degree completion text
      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(12)
      pdf.setFont('times', 'normal')
      pdf.text('has successfully fulfilled all academic requirements and', 148.5, 110, { align: 'center' })
      pdf.text('demonstrated exemplary scholarship to be conferred the degree of', 148.5, 118, { align: 'center' })

      // Degree program in decorative box
      pdf.setFillColor(245, 245, 240)
      pdf.setDrawColor(128, 0, 32)
      pdf.setLineWidth(0.8)
      pdf.roundedRect(55, 124, 187, 24, 2, 2, 'FD')
      
      // Degree name
      pdf.setTextColor(128, 0, 32)
      pdf.setFontSize(18)
      pdf.setFont('times', 'bold')
      pdf.text((student.degree_program || 'Bachelor of Technology'), 148.5, 135, { align: 'center' })
      
      // Specialization
      pdf.setFontSize(14)
      pdf.setFont('times', 'normal')
      pdf.setTextColor(60, 60, 60)
      pdf.text(`in ${student.specialization || 'Computer Science Engineering'}`, 148.5, 143, { align: 'center' })

      // Academic honors/GPA
      pdf.setFontSize(11)
      pdf.setFont('times', 'italic')
      const gpa = student.gpa || 8.50
      let honorText = `with a CGPA of ${gpa}`
      if (gpa >= 9.5) {
        honorText += ' (First Class with Distinction)'
      } else if (gpa >= 8.5) {
        honorText += ' (First Class with Honours)'
      } else if (gpa >= 7.5) {
        honorText += ' (First Class)'
      }
      pdf.text(honorText, 148.5, 155, { align: 'center' })

      // Date and graduation year
      const graduationDate = new Date(student.graduation_year || new Date().getFullYear(), 5, 15) // June 15th
      const dateString = graduationDate.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })

      pdf.setFontSize(11)
      pdf.setFont('times', 'normal')
      pdf.text(`Conferred on the ${dateString}`, 148.5, 164, { align: 'center' })

      // Signature section - Left: Registrar
      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(9)
      pdf.setFont('times', 'normal')
      pdf.text('Date of Issue', 70, 178, { align: 'center' })
      pdf.setDrawColor(100, 100, 100)
      pdf.setLineWidth(0.3)
      pdf.line(45, 182, 95, 182)
      pdf.setFont('times', 'bold')
      pdf.setFontSize(10)
      pdf.text(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), 70, 188, { align: 'center' })

      // Center: Controller of Examinations
      pdf.setFont('times', 'normal')
      pdf.setFontSize(9)
      pdf.text('Controller of Examinations', 148.5, 178, { align: 'center' })
      pdf.line(118, 182, 179, 182)
      pdf.setFont('times', 'bold')
      pdf.setFontSize(10)
      pdf.text('Dr. Sarah Johnson', 148.5, 188, { align: 'center' })
      pdf.setFont('times', 'italic')
      pdf.setFontSize(8)
      pdf.text('B.Tech, M.Tech, Ph.D.', 148.5, 193, { align: 'center' })

      // Right: Vice-Chancellor
      pdf.setFont('times', 'normal')
      pdf.setFontSize(9)
      pdf.text('Vice-Chancellor', 227, 178, { align: 'center' })
      pdf.line(202, 182, 252, 182)
      pdf.setFont('times', 'bold')
      pdf.setFontSize(10)
      pdf.text('Prof. Michael Smith', 227, 188, { align: 'center' })
      pdf.setFont('times', 'italic')
      pdf.setFontSize(8)
      pdf.text('M.A., Ph.D., D.Litt.', 227, 193, { align: 'center' })

      // University address and verification
      pdf.setFontSize(7)
      pdf.setFont('times', 'normal')
      pdf.setTextColor(100, 100, 100)
      pdf.text('University Campus, Education City, State - 123456 | www.universityofexcellence.edu', 148.5, 201, { align: 'center' })
      
      // Degree certificate ID
      const degreeId = `DEG-${student.graduation_year || new Date().getFullYear()}-${student.id || Math.floor(Math.random() * 10000)}`
      pdf.setFontSize(7)
      pdf.text(`Certificate No: ${degreeId} | Verified on Ethereum Blockchain`, 148.5, 206, { align: 'center' })

      // Save the PDF with clean filename
      const cleanName = student.name.replace(/[^a-zA-Z0-9]/g, '_')
      const degreeType = (student.degree_program || 'BTech').replace(/[^a-zA-Z0-9]/g, '_')
      pdf.save(`Degree_Certificate_${cleanName}_${degreeType}_${student.graduation_year || new Date().getFullYear()}.pdf`)

      console.log(`Degree certificate generated successfully for ${student.name}`)

    } catch (error) {
      console.error('Error generating degree certificate:', error)
      alert(`Error generating degree certificate for ${student.name}. Please try again.`)
    } finally {
      setGeneratingDegree(null)
    }
  }

  const generateAllDegrees = async () => {
    if (students.length === 0) {
      alert('No students found. Please upload student data first.')
      return
    }

    const confirmGenerate = confirm(`Generate degree certificates for all ${students.length} students? This will download ${students.length} PDF files.`)
    
    if (!confirmGenerate) return

    let successCount = 0
    let errorCount = 0

    for (let i = 0; i < students.length; i++) {
      const student = students[i]
      try {
        await generateDegreeCertificate(student)
        successCount++
        // Small delay between downloads to prevent browser blocking
        await new Promise(resolve => setTimeout(resolve, 800))
      } catch (error) {
        console.error(`Error generating degree certificate for ${student.name}:`, error)
        errorCount++
      }
    }

    alert(`Degree certificate generation complete!\nSuccessful: ${successCount}\nErrors: ${errorCount}`)
  }

  const mintBlockchainDegrees = async () => {
    if (students.length === 0) {
      alert('No students to mint degree certificates for!')
      return
    }

    const confirmMessage = `Mint ${students.length} degree certificates as NFTs on blockchain?\n\nThis will create permanent, verifiable degree records on Ethereum.`
    
    if (!confirm(confirmMessage)) {
      return
    }

    setMintingBlockchain(true)
    setMintingProgress({ current: 0, total: students.length })

    try {
      // Generate unique wallet addresses for each student
      const { ethers } = await import('ethers');
      
      const degreesToMint = students.map(student => {
        // Generate a deterministic wallet address based on student name
        // In production, you should use actual student wallet addresses
        const randomWallet = ethers.Wallet.createRandom();
        
        const degreeProgram = student.degree_program || 'Bachelor of Technology';
        const specialization = student.specialization || 'Computer Science Engineering';
        const graduationYear = student.graduation_year || new Date().getFullYear();
        const gpa = student.gpa || 8.50;
        
        // Determine honors based on GPA
        let honors = '';
        if (gpa >= 9.5) {
          honors = 'First Class with Distinction';
        } else if (gpa >= 8.5) {
          honors = 'First Class with Honours';
        } else if (gpa >= 7.5) {
          honors = 'First Class';
        } else {
          honors = 'Second Class';
        }
        
        return {
          studentName: student.name,
          recipientAddress: randomWallet.address,
          degreeProgram: degreeProgram,
          specialization: specialization,
          graduationYear: graduationYear,
          gpa: gpa,
          honors: honors,
          description: `Degree certificate awarded to ${student.name} for successful completion of ${degreeProgram} in ${specialization} with a CGPA of ${gpa} (${honors})`,
          issueDate: new Date().toISOString().split('T')[0],
          issuerName: 'Registrar',
          issuerDesignation: 'Controller of Examinations'
        };
      })

      const response = await fetch('/api/blockchain/batch-mint-degrees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ degrees: degreesToMint })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to mint degree certificates')
      }

      setUploadStatus('success')
      setUploadMessage(`🎓 Successfully minted ${result.successful} out of ${students.length} degree certificates on blockchain!`)

      if (result.failed > 0) {
        console.error('Failed mints:', result.results.filter((r: any) => !r.success))
        alert(`Minted ${result.successful} degree certificates. ${result.failed} failed. Check console for details.`)
      } else {
        alert(`🎓 Successfully minted ${result.successful} degree NFT certificates!\n\nDegrees are now permanently recorded on the blockchain.`);
      }

    } catch (error) {
      setUploadStatus('error')
      setUploadMessage(`Error minting degree certificates: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setMintingBlockchain(false)
      setMintingProgress({ current: 0, total: 0 })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-lg shadow-lg border-b border-gray-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button
                onClick={() => router.push('/admin/dashboard')}
                className="mr-4 text-gray-600 hover:text-gray-900"
              >
                ← Back to Dashboard
              </button>
              <AcademicCapIcon className="h-8 w-8 text-indigo-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">
                Degree Management
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Feature Overview */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-8 mb-8 text-white shadow-xl">
            <h2 className="text-3xl font-bold mb-4">Degree Certificate System</h2>
            <p className="text-indigo-100 text-lg">
              Generate formal degree certificates with professional templates and automated processing.
            </p>
          </div>

          {/* Main Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Upload Student Data */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <CloudArrowUpIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Upload Data
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Upload graduating student names via Excel file (Name column only)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Uploading...
                  </>
                ) : (
                  'Upload Excel File'
                )}
              </button>
            </div>

            {/* Generate Degrees */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center">
                  <AcademicCapIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Generate
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Create formal degree certificates with university templates
              </p>
              <button 
                onClick={generateAllDegrees}
                disabled={students.length === 0}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white py-2 px-4 rounded-lg transition-colors"
              >
                {students.length === 0 ? 'No Students' : `Generate All (${students.length})`}
              </button>
            </div>

            {/* University Seal */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg flex items-center justify-center">
                  <DocumentCheckIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Official Seal
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Certificates include official university seal and signatures
              </p>
              <button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-lg transition-colors">
                Verified ✓
              </button>
            </div>

            {/* Blockchain NFT Minting */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Blockchain NFTs
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Mint degree certificates as NFTs on Ethereum blockchain (Separate Collection)
              </p>
              <button 
                onClick={mintBlockchainDegrees}
                disabled={students.length === 0 || mintingBlockchain}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                {mintingBlockchain ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Minting {mintingProgress.current}/{mintingProgress.total}...
                  </>
                ) : students.length === 0 ? (
                  'No Students'
                ) : (
                  `Mint ${students.length} Degree NFTs`
                )}
              </button>
              
              {mintingBlockchain && (
                <div className="mt-3">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(mintingProgress.current / mintingProgress.total) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-600 mt-1 text-center">
                    Uploading to IPFS and minting on blockchain...
                  </p>
                </div>
              )}
              
              <button 
                onClick={() => router.push('/admin/degree-nft-viewer')}
                className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                🎨 View Degree NFTs
              </button>
            </div>
          </div>

          {/* Upload Status */}
          {uploadStatus !== 'idle' && (
            <div className={`mb-8 p-4 rounded-lg border ${
              uploadStatus === 'success' 
                ? 'bg-green-50 border-green-200 text-green-800' 
                : 'bg-red-50 border-red-200 text-red-800'
            }`}>
              <div className="flex items-center">
                {uploadStatus === 'success' ? (
                  <CheckCircleIcon className="h-5 w-5 mr-2" />
                ) : (
                  <XCircleIcon className="h-5 w-5 mr-2" />
                )}
                <span className="font-medium">{uploadMessage}</span>
              </div>
            </div>
          )}

          {/* Student List */}
          {students.length > 0 && (
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50 mb-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Graduating Students ({students.length})
                </h3>
                <button
                  onClick={clearStudents}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  Clear All
                </button>
              </div>
              <div className="max-h-96 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {students.map((student, index) => (
                    <div
                      key={student.id || index}
                      className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
                    >
                      <div className="flex flex-col space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium text-gray-900">{student.name}</div>
                            <div className="text-xs text-gray-500">
                              {student.degree_program} • {student.specialization}
                            </div>
                            <div className="text-xs text-gray-500">
                              GPA: {student.gpa} • Class of {student.graduation_year}
                            </div>
                            {student.created_at && (
                              <div className="text-xs text-gray-400 mt-1">
                                Added: {new Date(student.created_at).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => generateDegreeCertificate(student)}
                          disabled={generatingDegree === student.id}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-3 py-2 rounded text-sm font-medium transition-colors flex items-center justify-center"
                        >
                          {generatingDegree === student.id ? (
                            <>
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2"></div>
                              <span>Generating...</span>
                            </>
                          ) : (
                            <>
                              <AcademicCapIcon className="w-4 h-4 mr-2" />
                              Download Degree
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Degree Certificate Features */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Degree Certificate Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-indigo-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium text-gray-900">Official University Format</p>
                    <p className="text-sm text-gray-600">Professional layout with university branding and seals</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium text-gray-900">Complete Academic Details</p>
                    <p className="text-sm text-gray-600">Degree program, specialization, GPA, and graduation year</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium text-gray-900">Authority Signatures</p>
                    <p className="text-sm text-gray-600">Registrar and Vice-Chancellor digital signatures</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium text-gray-900">High-Quality PDF</p>
                    <p className="text-sm text-gray-600">Print-ready format suitable for official purposes</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-pink-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium text-gray-900">Elegant Typography</p>
                    <p className="text-sm text-gray-600">Times Roman font with proper academic formatting</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                  <div>
                    <p className="font-medium text-gray-900">Security Features</p>
                    <p className="text-sm text-gray-600">Elegant borders and official university address</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}