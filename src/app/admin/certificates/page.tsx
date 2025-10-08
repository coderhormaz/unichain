'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { DocumentTextIcon, CloudArrowUpIcon, CubeTransparentIcon, EnvelopeIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline'
import { User } from '@supabase/supabase-js'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'

interface Student {
  id?: number
  name: string
  uploaded_at?: string
  created_at?: string
}

export default function CertificatePage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [students, setStudents] = useState<Student[]>([])
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [uploadMessage, setUploadMessage] = useState('')
  const [generatingCertificate, setGeneratingCertificate] = useState<number | null>(null)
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
        .from('certificate_students')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching students:', error)
        return
      }

      setStudents(data || [])
    } catch (error) {
      console.error('Error fetching students:', error)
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

      // Save to Supabase
      const studentsData = studentNames.map(name => ({
        name,
        uploaded_at: new Date().toISOString()
      }))

      const { error } = await supabase
        .from('certificate_students')
        .insert(studentsData)

      if (error) {
        setUploadStatus('error')
        setUploadMessage(`Error saving to database: ${error.message}`)
      } else {
        setUploadStatus('success')
        setUploadMessage(`Successfully uploaded ${studentNames.length} students!`)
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
    if (!confirm('Are you sure you want to clear all student data?')) return

    try {
      const { error } = await supabase
        .from('certificate_students')
        .delete()
        .gte('id', 0) // Delete all records

      if (error) {
        alert(`Error clearing data: ${error.message}`)
      } else {
        setStudents([])
        setUploadStatus('success')
        setUploadMessage('All student data cleared successfully!')
      }
    } catch (error) {
      alert(`Error clearing data: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  const generateCertificate = async (student: Student) => {
    if (!student.id || !student.name) {
      alert('Invalid student data')
      return
    }
    
    setGeneratingCertificate(student.id)
    
    try {
      // Create a simple PDF certificate
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      })

      // Set background color (purple gradient)
      pdf.setFillColor(102, 126, 234)
      pdf.rect(0, 0, 297, 210, 'F')

      // Add decorative borders
      pdf.setDrawColor(255, 255, 255)
      pdf.setLineWidth(3)
      pdf.rect(15, 15, 267, 180)
      pdf.setLineWidth(1)
      pdf.rect(20, 20, 257, 170)

      // Certificate Title
      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(28)
      pdf.setFont('helvetica', 'bold')
      pdf.text('CERTIFICATE OF EXCELLENCE', 148.5, 45, { align: 'center' })
      
      // Decorative line under title
      pdf.setLineWidth(2)
      pdf.line(100, 52, 197, 52)

      // "This is to certify that" text
      pdf.setFontSize(16)
      pdf.setFont('helvetica', 'normal')
      pdf.text('This is to certify that', 148.5, 75, { align: 'center' })

      // Student Name with background box
      pdf.setFillColor(255, 255, 255, 0.15)
      pdf.rect(40, 85, 217, 30, 'F')
      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(32)
      pdf.setFont('helvetica', 'bold')
      
      // Handle long names by adjusting font size
      const nameLength = student.name.length
      if (nameLength > 20) {
        pdf.setFontSize(24)
      } else if (nameLength > 15) {
        pdf.setFontSize(28)
      }
      
      pdf.text(student.name.toUpperCase(), 148.5, 105, { align: 'center' })

      // Achievement description
      pdf.setFontSize(16)
      pdf.setFont('helvetica', 'normal')
      pdf.text('has successfully demonstrated excellence and', 148.5, 130, { align: 'center' })
      pdf.text('completed the requirements for', 148.5, 140, { align: 'center' })
      
      pdf.setFontSize(22)
      pdf.setFont('helvetica', 'bold')
      pdf.text('OUTSTANDING ACHIEVEMENT', 148.5, 155, { align: 'center' })

      // Date and signature area
      const currentDate = new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })

      pdf.setFontSize(12)
      pdf.setFont('helvetica', 'normal')
      
      // Date section
      pdf.line(50, 175, 110, 175)
      pdf.text('Date', 80, 182, { align: 'center' })
      pdf.setFont('helvetica', 'bold')
      pdf.text(currentDate, 80, 188, { align: 'center' })

      // Authority section
      pdf.setFont('helvetica', 'normal')
      pdf.line(187, 175, 247, 175)
      pdf.text('Authorized By', 217, 182, { align: 'center' })
      pdf.setFont('helvetica', 'bold')
      pdf.text('Your Organization', 217, 188, { align: 'center' })

      // Save the PDF with clean filename
      const cleanName = student.name.replace(/[^a-zA-Z0-9]/g, '_')
      pdf.save(`Certificate_${cleanName}.pdf`)

      console.log(`Certificate generated successfully for ${student.name}`)

    } catch (error) {
      console.error('Error generating certificate:', error)
      alert(`Error generating certificate for ${student.name}. Please try again.`)
    } finally {
      setGeneratingCertificate(null)
    }
  }

  const generateAllCertificates = async () => {
    if (students.length === 0) {
      alert('No students found. Please upload student data first.')
      return
    }

    const confirmGenerate = confirm(`Generate certificates for all ${students.length} students? This will download ${students.length} PDF files.`)
    
    if (!confirmGenerate) return

    let successCount = 0
    let errorCount = 0

    for (let i = 0; i < students.length; i++) {
      const student = students[i]
      try {
        await generateCertificate(student)
        successCount++
        // Small delay between downloads to prevent browser blocking
        await new Promise(resolve => setTimeout(resolve, 500))
      } catch (error) {
        console.error(`Error generating certificate for ${student.name}:`, error)
        errorCount++
      }
    }

    alert(`Certificate generation complete!\nSuccessful: ${successCount}\nErrors: ${errorCount}`)
  }

  const mintBlockchainCertificates = async () => {
    if (students.length === 0) {
      alert('No students to mint certificates for!')
      return
    }

    if (!confirm(`This will mint ${students.length} NFT certificates on the blockchain. Continue?`)) {
      return
    }

    setMintingBlockchain(true)
    setMintingProgress({ current: 0, total: students.length })

    try {
      // Generate unique wallet addresses for each student
      const { ethers } = await import('ethers');
      
      const certificatesToMint = students.map(student => {
        // Generate a deterministic wallet address based on student name
        // In production, you should use actual student wallet addresses
        const randomWallet = ethers.Wallet.createRandom();
        
        return {
          studentName: student.name,
          recipientAddress: randomWallet.address, // Use generated wallet address
          eventName: 'Certificate of Excellence',
          achievement: 'Outstanding Performance',
          description: `Certificate awarded to ${student.name} for exceptional achievement`,
          issueDate: new Date().toISOString().split('T')[0],
          issuerName: 'Admin',
          issuerDesignation: 'Director'
        };
      })

      const response = await fetch('/api/blockchain/batch-mint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ certificates: certificatesToMint })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to mint certificates')
      }

      setUploadStatus('success')
      setUploadMessage(`🎉 Successfully minted ${result.successful} out of ${students.length} certificates on blockchain!`)

      if (result.failed > 0) {
        console.error('Failed mints:', result.results.filter((r: any) => !r.success))
        alert(`Minted ${result.successful} certificates. ${result.failed} failed. Check console for details.`)
      } else {
        // Show success modal with option to view NFTs
        const viewNFTs = confirm(`🎉 Successfully minted ${result.successful} NFT certificates!\n\nWould you like to view them now?`);
        if (viewNFTs) {
          router.push('/admin/nft-viewer');
        }
      }

    } catch (error) {
      setUploadStatus('error')
      setUploadMessage(`Error minting certificates: ${error instanceof Error ? error.message : 'Unknown error'}`)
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
              <DocumentTextIcon className="h-8 w-8 text-emerald-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">
                Event Certificate Generator
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Feature Overview */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-8 mb-8 text-white shadow-xl">
            <h2 className="text-3xl font-bold mb-4">Blockchain Certificate System</h2>
            <p className="text-emerald-100 text-lg">
              Generate tamper-proof certificates on blockchain with automated email distribution system.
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
                Upload student names via Excel file (Name column only)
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

            {/* Generate Certificates */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg flex items-center justify-center">
                  <DocumentTextIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Generate
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Create personalized certificates with custom templates and designs
              </p>
              <button 
                onClick={generateAllCertificates}
                disabled={students.length === 0}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white py-2 px-4 rounded-lg transition-colors"
              >
                {students.length === 0 ? 'No Students' : `Generate All (${students.length})`}
              </button>
            </div>

            {/* Blockchain Hosting */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <CubeTransparentIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Blockchain NFTs
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Mint certificates as NFTs on Ethereum Sepolia blockchain
              </p>
              <button 
                onClick={mintBlockchainCertificates}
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
                  `Mint ${students.length} NFTs`
                )}
              </button>
              
              {/* View All NFTs Button */}
              <button 
                onClick={() => router.push('/admin/nft-viewer')}
                className="w-full mt-3 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                View All NFT Certificates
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
            </div>

            {/* Auto Email System */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                  <EnvelopeIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Auto Email
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Automatically send certificates to recipients via email
              </p>
              <button className="w-full bg-orange-600 hover:bg-orange-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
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
                  Uploaded Students ({students.length})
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
                      className="bg-gray-50 p-3 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{student.name}</div>
                          {student.created_at && (
                            <div className="text-xs text-gray-500 mt-1">
                              {new Date(student.created_at).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => generateCertificate(student)}
                          disabled={generatingCertificate === student.id}
                          className="ml-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white px-3 py-1 rounded text-xs font-medium transition-colors flex items-center"
                        >
                          {generatingCertificate === student.id ? (
                            <>
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                              <span>Generating...</span>
                            </>
                          ) : (
                            <>
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              Download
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

          {/* Certificate Templates */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Certificate Templates</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-400 transition-colors">
                <div className="text-gray-400 mb-2">
                  <DocumentTextIcon className="h-12 w-12 mx-auto" />
                </div>
                <p className="text-sm font-medium text-gray-900">Event Participation</p>
                <p className="text-xs text-gray-500">Standard event certificate template</p>
              </div>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-400 transition-colors">
                <div className="text-gray-400 mb-2">
                  <DocumentTextIcon className="h-12 w-12 mx-auto" />
                </div>
                <p className="text-sm font-medium text-gray-900">Achievement Award</p>
                <p className="text-xs text-gray-500">Recognition and achievement template</p>
              </div>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-400 transition-colors">
                <div className="text-gray-400 mb-2">
                  <DocumentTextIcon className="h-12 w-12 mx-auto" />
                </div>
                <p className="text-sm font-medium text-gray-900">Workshop Completion</p>
                <p className="text-xs text-gray-500">Workshop and training template</p>
              </div>
            </div>
          </div>

          {/* Workflow Process */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Certificate Generation Workflow</h3>
            <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0 md:space-x-4">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-2">
                  <span className="text-blue-600 font-bold">1</span>
                </div>
                <p className="text-sm font-medium">Upload Student Data</p>
                <p className="text-xs text-gray-500">CSV/Excel with student details</p>
              </div>
              <div className="hidden md:block">→</div>
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mb-2">
                  <span className="text-emerald-600 font-bold">2</span>
                </div>
                <p className="text-sm font-medium">Generate Certificates</p>
                <p className="text-xs text-gray-500">Create personalized certificates</p>
              </div>
              <div className="hidden md:block">→</div>
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-2">
                  <span className="text-purple-600 font-bold">3</span>
                </div>
                <p className="text-sm font-medium">Blockchain Storage</p>
                <p className="text-xs text-gray-500">Store on immutable blockchain</p>
              </div>
              <div className="hidden md:block">→</div>
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mb-2">
                  <span className="text-orange-600 font-bold">4</span>
                </div>
                <p className="text-sm font-medium">Auto Email</p>
                <p className="text-xs text-gray-500">Send to recipients automatically</p>
              </div>
            </div>
          </div>

          {/* Planned Features */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Planned Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">QR Code Verification</p>
                  <p className="text-sm text-gray-600">Instant certificate verification via QR codes</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Bulk Processing</p>
                  <p className="text-sm text-gray-600">Generate thousands of certificates simultaneously</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Smart Contracts</p>
                  <p className="text-sm text-gray-600">Ethereum/Polygon blockchain integration</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Template Designer</p>
                  <p className="text-sm text-gray-600">Drag-and-drop certificate template creator</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}