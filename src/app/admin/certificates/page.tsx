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
  eventName?: string
  certificateType?: string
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
  const [eventType, setEventType] = useState<string>('Event Participation')
  const [eventName, setEventName] = useState<string>('')
  const [editMode, setEditMode] = useState(false)
  const [editingStudents, setEditingStudents] = useState<Student[]>([])
  const [mintingToCollection, setMintingToCollection] = useState<number | null>(null)
  const [recipientAddress, setRecipientAddress] = useState<string>('')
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

      // Map database fields (event_name, certificate_type) to component state (eventName, certificateType)
      const mappedData = (data || []).map(s => ({
        ...s,
        eventName: s.event_name || '',
        certificateType: s.certificate_type || 'Event Participation'
      }))
      
      console.log('Fetched students with event info:', mappedData)
      setStudents(mappedData)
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

      // Save to Supabase with event info
      const studentsData = studentNames.map(name => ({
        name,
        event_name: eventName || null,
        certificate_type: eventType || 'Event Participation',
        uploaded_at: new Date().toISOString()
      }))

      const { data: insertedData, error } = await supabase
        .from('certificate_students')
        .insert(studentsData)
        .select()

      if (error) {
        setUploadStatus('error')
        setUploadMessage(`Error saving to database: ${error.message}`)
      } else {
        setUploadStatus('success')
        setUploadMessage(`Successfully uploaded ${studentNames.length} students!`)
        
        // Map database fields to component state
        const studentsWithEventInfo = (insertedData || []).map(s => ({
          ...s,
          eventName: s.event_name || '',
          certificateType: s.certificate_type || 'Event Participation'
        }))
        setStudents(studentsWithEventInfo)
        
        // Show edit mode after successful upload
        setTimeout(() => {
          setEditMode(true)
        }, 500) // Small delay so user sees success message first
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

  const startEditMode = () => {
    // Use existing student data with fallback to global state values only if not set
    const studentsWithDefaults = students.map(s => ({
      ...s,
      eventName: s.eventName || eventName || '',
      certificateType: s.certificateType || eventType || 'Event Participation'
    }))
    console.log('Starting edit mode with students:', studentsWithDefaults)
    setEditingStudents(studentsWithDefaults)
    setEditMode(true)
  }

  const cancelEditMode = () => {
    setEditMode(false)
    setEditingStudents([])
  }

  const updateEditingStudent = (index: number, field: 'name' | 'eventName' | 'certificateType', value: string) => {
    const updated = [...editingStudents]
    updated[index] = { ...updated[index], [field]: value }
    setEditingStudents(updated)
  }

  const removeEditingStudent = (index: number) => {
    const updated = editingStudents.filter((_, i) => i !== index)
    setEditingStudents(updated)
  }

  const addNewStudent = () => {
    setEditingStudents([...editingStudents, { 
      name: '', 
      eventName: eventName || '', 
      certificateType: eventType || 'Event Participation' 
    }])
  }

  const saveEditedStudents = async () => {
    try {
      // Filter out empty names
      const validStudents = editingStudents.filter(s => s.name.trim() !== '')
      
      if (validStudents.length === 0) {
        alert('Please add at least one student name')
        return
      }

      console.log('Saving students:', validStudents)

      // Delete all existing students
      const { error: deleteError } = await supabase
        .from('certificate_students')
        .delete()
        .gte('id', 0)

      if (deleteError) {
        console.error('Delete error:', deleteError)
        throw new Error(`Failed to clear existing data: ${deleteError.message}`)
      }

      // Insert updated students with name, event_name, and certificate_type
      const studentsToInsert = validStudents.map(s => ({ 
        name: s.name.trim(),
        event_name: s.eventName || null,
        certificate_type: s.certificateType || 'Event Participation'
      }))

      console.log('Inserting students:', studentsToInsert)

      const { data: insertedData, error: insertError } = await supabase
        .from('certificate_students')
        .insert(studentsToInsert)
        .select()

      if (insertError) {
        console.error('Insert error:', insertError)
        throw new Error(`Failed to save students: ${insertError.message}`)
      }

      // Map database fields to component state
      const mappedStudents = (insertedData || []).map(dbStudent => ({
        ...dbStudent,
        eventName: dbStudent.event_name || '',
        certificateType: dbStudent.certificate_type || 'Event Participation'
      }))

      // Update the students state directly with mapped data (no need to fetch)
      setStudents(mappedStudents)
      setUploadStatus('success')
      setUploadMessage(`Successfully updated ${validStudents.length} students!`)
      setEditMode(false)
    } catch (error) {
      console.error('Error saving students:', error)
      const errorMessage = error instanceof Error ? error.message : JSON.stringify(error)
      alert(`Error saving students: ${errorMessage}`)
    }
  }

  const generateCertificate = async (student: Student) => {
    if (!student.id || !student.name) {
      alert('Invalid student data')
      return
    }
    
    setGeneratingCertificate(student.id)
    
    try {
      // Create a professional PDF certificate
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      })

      // Professional cream/ivory background
      pdf.setFillColor(252, 250, 245)
      pdf.rect(0, 0, 297, 210, 'F')

      // Elegant outer border - Gold/Bronze
      pdf.setDrawColor(184, 134, 11) // Dark goldenrod
      pdf.setLineWidth(2)
      pdf.rect(10, 10, 277, 190)
      
      // Inner decorative border
      pdf.setDrawColor(218, 165, 32) // Goldenrod
      pdf.setLineWidth(0.5)
      pdf.rect(15, 15, 267, 180)
      
      // Corner decorations (ornamental squares)
      const drawCornerDecoration = (x: number, y: number, flip: boolean = false) => {
        pdf.setFillColor(184, 134, 11)
        const size = 8
        pdf.rect(x, y, size, size, 'F')
        pdf.setFillColor(218, 165, 32)
        pdf.rect(x + 2, y + 2, size - 4, size - 4, 'F')
      }
      
      drawCornerDecoration(12, 12)
      drawCornerDecoration(277, 12)
      drawCornerDecoration(12, 190)
      drawCornerDecoration(277, 190)

      // Top decorative ribbon background
      pdf.setFillColor(25, 55, 109) // Navy blue
      pdf.rect(40, 25, 217, 22, 'F')
      
      // Gold accent lines on ribbon
      pdf.setDrawColor(218, 165, 32)
      pdf.setLineWidth(1)
      pdf.line(40, 26, 257, 26)
      pdf.line(40, 46, 257, 46)

      // Certificate Title - Dynamic based on type
      const studentCertTypeForTitle = student.certificateType || eventType || 'Event Participation'
      let certificateTitle = 'CERTIFICATE OF EXCELLENCE'
      
      if (studentCertTypeForTitle === 'Event Participation') {
        certificateTitle = 'CERTIFICATE OF PARTICIPATION'
      } else if (studentCertTypeForTitle === 'Achievement Award') {
        certificateTitle = 'CERTIFICATE OF ACHIEVEMENT'
      } else if (studentCertTypeForTitle === 'Workshop Completion') {
        certificateTitle = 'CERTIFICATE OF COMPLETION'
      }

      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(24)
      pdf.setFont('helvetica', 'bold')
      pdf.text(certificateTitle, 148.5, 40, { align: 'center' })

      // Decorative seal/badge (circular)
      pdf.setFillColor(184, 134, 11)
      pdf.circle(30, 36, 6, 'F')
      pdf.setFillColor(218, 165, 32)
      pdf.circle(30, 36, 4, 'F')
      pdf.setTextColor(25, 55, 109)
      pdf.setFontSize(8)
      pdf.setFont('helvetica', 'bold')
      pdf.text('★', 30, 37.5, { align: 'center' })

      // Mirror seal on right
      pdf.setFillColor(184, 134, 11)
      pdf.circle(267, 36, 6, 'F')
      pdf.setFillColor(218, 165, 32)
      pdf.circle(267, 36, 4, 'F')
      pdf.setTextColor(25, 55, 109)
      pdf.text('★', 267, 37.5, { align: 'center' })

      // "This is to certify that" text
      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(14)
      pdf.setFont('times', 'italic')
      pdf.text('This is to certify that', 148.5, 68, { align: 'center' })

      // Student Name with elegant underline
      const nameLength = student.name.length
      if (nameLength > 20) {
        pdf.setFontSize(28)
      } else if (nameLength > 15) {
        pdf.setFontSize(32)
      } else {
        pdf.setFontSize(36)
      }
      
      pdf.setTextColor(25, 55, 109) // Navy blue for name
      pdf.setFont('times', 'bold')
      pdf.text(student.name, 148.5, 90, { align: 'center' })
      
      // Elegant underline for name
      pdf.setDrawColor(184, 134, 11)
      pdf.setLineWidth(0.8)
      const nameWidth = pdf.getTextWidth(student.name)
      pdf.line(148.5 - nameWidth/2 - 10, 93, 148.5 + nameWidth/2 + 10, 93)

      // Get student's event name and certificate type
      const studentEventName = student.eventName || eventName || 'This Event'
      const studentCertType = student.certificateType || eventType || 'Event Participation'

      // Achievement description based on certificate type
      let achievementText = ''
      let descriptionLine1 = ''
      let descriptionLine2 = ''
      
      if (studentCertType === 'Event Participation') {
        descriptionLine1 = 'has actively participated in and successfully completed'
        achievementText = studentEventName
      } else if (studentCertType === 'Achievement Award') {
        descriptionLine1 = 'has demonstrated outstanding excellence and achievement in'
        achievementText = studentEventName
      } else if (studentCertType === 'Workshop Completion') {
        descriptionLine1 = 'has successfully completed all requirements of'
        achievementText = studentEventName
      }

      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(13)
      pdf.setFont('times', 'normal')
      pdf.text(descriptionLine1, 148.5, 108, { align: 'center' })

      // Event name in decorative box
      pdf.setFillColor(240, 240, 235)
      pdf.setDrawColor(184, 134, 11)
      pdf.setLineWidth(0.5)
      pdf.roundedRect(60, 115, 177, 18, 2, 2, 'FD')
      
      // Event name with dynamic font sizing
      pdf.setTextColor(25, 55, 109)
      pdf.setFont('times', 'bold')
      const eventNameLength = achievementText.length
      if (eventNameLength > 40) {
        pdf.setFontSize(14)
      } else if (eventNameLength > 25) {
        pdf.setFontSize(16)
      } else {
        pdf.setFontSize(18)
      }
      pdf.text(achievementText, 148.5, 127, { align: 'center' })

      // Recognition text
      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(11)
      pdf.setFont('times', 'italic')
      pdf.text('In recognition of dedication, commitment, and exemplary performance', 148.5, 145, { align: 'center' })

      // Date section
      const currentDate = new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })

      // Left signature block - Date
      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(10)
      pdf.setFont('times', 'normal')
      pdf.text('Date of Issue', 70, 168, { align: 'center' })
      pdf.setDrawColor(100, 100, 100)
      pdf.setLineWidth(0.3)
      pdf.line(45, 172, 95, 172)
      pdf.setFont('times', 'bold')
      pdf.setFontSize(11)
      pdf.text(currentDate, 70, 178, { align: 'center' })

      // Right signature block - Director
      pdf.setFont('times', 'normal')
      pdf.setFontSize(10)
      pdf.text('Authorized Signatory', 227, 168, { align: 'center' })
      pdf.line(202, 172, 252, 172)
      pdf.setFont('times', 'bold')
      pdf.setFontSize(11)
      pdf.text('Director', 227, 178, { align: 'center' })
      pdf.setFont('times', 'italic')
      pdf.setFontSize(9)
      pdf.text('Your Organization', 227, 183, { align: 'center' })

      // Certificate ID/Serial Number (bottom center)
      const certId = `CERT-${student.id || Math.floor(Math.random() * 100000)}`
      pdf.setTextColor(120, 120, 120)
      pdf.setFontSize(8)
      pdf.setFont('helvetica', 'normal')
      pdf.text(`Certificate ID: ${certId}`, 148.5, 195, { align: 'center' })

      // Blockchain verification notice
      pdf.setFontSize(7)
      pdf.setTextColor(100, 100, 100)
      pdf.text('This certificate is verified on Ethereum Blockchain', 148.5, 200, { align: 'center' })

      // Save the PDF with clean filename including event name
      const cleanName = student.name.replace(/[^a-zA-Z0-9]/g, '_')
      const cleanEventName = (student.eventName || eventName || 'Event').replace(/[^a-zA-Z0-9]/g, '_')
      pdf.save(`Certificate_${cleanName}_${cleanEventName}.pdf`)

      console.log(`Certificate generated successfully for ${student.name} - ${student.eventName || eventName}`)

    } catch (error) {
      console.error('Error generating certificate:', error)
      alert(`Error generating certificate for ${student.name}. Please try again.`)
    } finally {
      setGeneratingCertificate(null)
    }
  }

  const generateAndMintToCollection = async (student: Student) => {
    if (!student.id || !student.name) {
      alert('Invalid student data')
      return
    }

    // Use hardcoded public address instead of prompting
    const address = '0x0bd4c930cb9f5845930e270d1a50c58ce76055a1'

    setMintingToCollection(student.id)
    
    try {
      // Create the same professional PDF certificate
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      })

      // [Same PDF generation code as generateCertificate]
      // Professional cream/ivory background
      pdf.setFillColor(252, 250, 245)
      pdf.rect(0, 0, 297, 210, 'F')

      // Elegant outer border - Gold/Bronze
      pdf.setDrawColor(184, 134, 11)
      pdf.setLineWidth(2)
      pdf.rect(10, 10, 277, 190)
      
      // Inner decorative border
      pdf.setDrawColor(218, 165, 32)
      pdf.setLineWidth(0.5)
      pdf.rect(15, 15, 267, 180)
      
      // Corner decorations
      const drawCornerDecoration = (x: number, y: number) => {
        pdf.setFillColor(184, 134, 11)
        const size = 8
        pdf.rect(x, y, size, size, 'F')
        pdf.setFillColor(218, 165, 32)
        pdf.rect(x + 2, y + 2, size - 4, size - 4, 'F')
      }
      
      drawCornerDecoration(12, 12)
      drawCornerDecoration(277, 12)
      drawCornerDecoration(12, 190)
      drawCornerDecoration(277, 190)

      // Top decorative ribbon background
      pdf.setFillColor(25, 55, 109)
      pdf.rect(40, 25, 217, 22, 'F')
      
      // Gold accent lines on ribbon
      pdf.setDrawColor(218, 165, 32)
      pdf.setLineWidth(1)
      pdf.line(40, 26, 257, 26)
      pdf.line(40, 46, 257, 46)

      // Certificate Title
      const studentCertTypeForTitle = student.certificateType || eventType || 'Event Participation'
      let certificateTitle = 'CERTIFICATE OF EXCELLENCE'
      
      if (studentCertTypeForTitle === 'Event Participation') {
        certificateTitle = 'CERTIFICATE OF PARTICIPATION'
      } else if (studentCertTypeForTitle === 'Achievement Award') {
        certificateTitle = 'CERTIFICATE OF ACHIEVEMENT'
      } else if (studentCertTypeForTitle === 'Workshop Completion') {
        certificateTitle = 'CERTIFICATE OF COMPLETION'
      }

      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(24)
      pdf.setFont('helvetica', 'bold')
      pdf.text(certificateTitle, 148.5, 40, { align: 'center' })

      // Decorative seals
      pdf.setFillColor(184, 134, 11)
      pdf.circle(30, 36, 6, 'F')
      pdf.setFillColor(218, 165, 32)
      pdf.circle(30, 36, 4, 'F')
      pdf.setTextColor(25, 55, 109)
      pdf.setFontSize(8)
      pdf.setFont('helvetica', 'bold')
      pdf.text('★', 30, 37.5, { align: 'center' })

      pdf.setFillColor(184, 134, 11)
      pdf.circle(267, 36, 6, 'F')
      pdf.setFillColor(218, 165, 32)
      pdf.circle(267, 36, 4, 'F')
      pdf.setTextColor(25, 55, 109)
      pdf.text('★', 267, 37.5, { align: 'center' })

      // "This is to certify that" text
      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(14)
      pdf.setFont('times', 'italic')
      pdf.text('This is to certify that', 148.5, 68, { align: 'center' })

      // Student Name
      const nameLength = student.name.length
      if (nameLength > 20) {
        pdf.setFontSize(28)
      } else if (nameLength > 15) {
        pdf.setFontSize(32)
      } else {
        pdf.setFontSize(36)
      }
      
      pdf.setTextColor(25, 55, 109)
      pdf.setFont('times', 'bold')
      pdf.text(student.name, 148.5, 90, { align: 'center' })
      
      // Elegant underline for name
      pdf.setDrawColor(184, 134, 11)
      pdf.setLineWidth(0.8)
      const nameWidth = pdf.getTextWidth(student.name)
      pdf.line(148.5 - nameWidth/2 - 10, 93, 148.5 + nameWidth/2 + 10, 93)

      // Event details
      const studentEventName = student.eventName || eventName || 'This Event'
      const studentCertType = student.certificateType || eventType || 'Event Participation'

      let descriptionLine1 = ''
      let achievementText = ''
      
      if (studentCertType === 'Event Participation') {
        descriptionLine1 = 'has actively participated in and successfully completed'
        achievementText = studentEventName
      } else if (studentCertType === 'Achievement Award') {
        descriptionLine1 = 'has demonstrated outstanding excellence and achievement in'
        achievementText = studentEventName
      } else if (studentCertType === 'Workshop Completion') {
        descriptionLine1 = 'has successfully completed all requirements of'
        achievementText = studentEventName
      }

      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(13)
      pdf.setFont('times', 'normal')
      pdf.text(descriptionLine1, 148.5, 108, { align: 'center' })

      // Event name in decorative box
      pdf.setFillColor(240, 240, 235)
      pdf.setDrawColor(184, 134, 11)
      pdf.setLineWidth(0.5)
      pdf.roundedRect(60, 115, 177, 18, 2, 2, 'FD')
      
      pdf.setTextColor(25, 55, 109)
      pdf.setFont('times', 'bold')
      const eventNameLength = achievementText.length
      if (eventNameLength > 40) {
        pdf.setFontSize(14)
      } else if (eventNameLength > 25) {
        pdf.setFontSize(16)
      } else {
        pdf.setFontSize(18)
      }
      pdf.text(achievementText, 148.5, 127, { align: 'center' })

      // Recognition text
      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(11)
      pdf.setFont('times', 'italic')
      pdf.text('In recognition of dedication, commitment, and exemplary performance', 148.5, 145, { align: 'center' })

      // Date section
      const currentDate = new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })

      pdf.setTextColor(60, 60, 60)
      pdf.setFontSize(10)
      pdf.setFont('times', 'normal')
      pdf.text('Date of Issue', 70, 168, { align: 'center' })
      pdf.setDrawColor(100, 100, 100)
      pdf.setLineWidth(0.3)
      pdf.line(45, 172, 95, 172)
      pdf.setFont('times', 'bold')
      pdf.setFontSize(11)
      pdf.text(currentDate, 70, 178, { align: 'center' })

      pdf.setFont('times', 'normal')
      pdf.setFontSize(10)
      pdf.text('Authorized Signatory', 227, 168, { align: 'center' })
      pdf.line(202, 172, 252, 172)
      pdf.setFont('times', 'bold')
      pdf.setFontSize(11)
      pdf.text('Director', 227, 178, { align: 'center' })
      pdf.setFont('times', 'italic')
      pdf.setFontSize(9)
      pdf.text('Your Organization', 227, 183, { align: 'center' })

      // Certificate ID
      const certId = `CERT-${student.id || Math.floor(Math.random() * 100000)}`
      pdf.setTextColor(120, 120, 120)
      pdf.setFontSize(8)
      pdf.setFont('helvetica', 'normal')
      pdf.text(`Certificate ID: ${certId}`, 148.5, 195, { align: 'center' })

      // Blockchain verification notice
      pdf.setFontSize(7)
      pdf.setTextColor(100, 100, 100)
      pdf.text('This certificate is verified on Ethereum Blockchain', 148.5, 200, { align: 'center' })

      // Get PDF as blob
      const pdfBlob = pdf.output('blob')

      // Upload to IPFS and mint as NFT
      const formData = new FormData()
      const fileName = `Certificate_${student.name.replace(/[^a-zA-Z0-9]/g, '_')}_${studentEventName.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
      formData.append('pdfFile', pdfBlob, fileName)
      formData.append('recipientAddress', address)
      formData.append('eventName', studentEventName)
      formData.append('participantName', student.name)
      formData.append('eventDate', currentDate)

      const response = await fetch('/api/mint-certificate-to-collection', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed')
      }

      alert(`✅ Certificate minted as NFT successfully!\n\nToken ID: ${result.data.tokenId}\nTransaction: ${result.data.transactionHash}\n\nView on explorer: ${process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL}/tx/${result.data.transactionHash}`)
      
      console.log('NFT minted successfully:', result)

    } catch (error) {
      console.error('Error minting certificate to collection:', error)
      alert(`Error minting certificate: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setMintingToCollection(null)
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

    // Validate that all students have event names
    const studentsWithoutEventName = students.filter(s => !s.eventName && !eventName)
    if (studentsWithoutEventName.length > 0 && !eventName.trim()) {
      alert('Please enter an event name or edit each student to add individual event names!')
      return
    }

    const confirmMessage = eventName 
      ? `Mint ${students.length} certificates on blockchain?\n\nDefault Event: ${eventName}\n(Individual student event names will be used if set)`
      : `Mint ${students.length} certificates on blockchain?\n\n(Using individual event names for each student)`;
    
    if (!confirm(confirmMessage)) {
      return
    }

    setMintingBlockchain(true)
    setMintingProgress({ current: 0, total: students.length })

    try {
      // Generate unique wallet addresses for each student
      const { ethers } = await import('ethers');
      
      const certificatesToMint = students.map(student => {
        // Use hardcoded public address for all students
        const recipientAddress = '0x0bd4c930cb9f5845930e270d1a50c58ce76055a1';
        
        // Use student's individual event name and certificate type if available
        const studentEventName = student.eventName || eventName || 'Event';
        const studentCertType = student.certificateType || eventType || 'Event Participation';
        
        // Get event-specific details based on certificate type
        let achievement = 'Outstanding Performance';
        let description = `Certificate awarded to ${student.name} for exceptional achievement`;
        
        if (studentCertType === 'Event Participation') {
          achievement = 'Active Participation';
          description = `Certificate of participation awarded to ${student.name} for attending and participating in ${studentEventName}`;
        } else if (studentCertType === 'Achievement Award') {
          achievement = 'Excellence in Achievement';
          description = `Certificate of achievement awarded to ${student.name} for outstanding performance in ${studentEventName}`;
        } else if (studentCertType === 'Workshop Completion') {
          achievement = 'Successfully Completed Workshop';
          description = `Certificate awarded to ${student.name} for successfully completing ${studentEventName}`;
        }
        
        return {
          studentName: student.name,
          recipientAddress: recipientAddress, // Use hardcoded public address
          eventName: studentEventName, // Use student's custom event name
          achievement: achievement,
          description: description,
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
              
              {/* Event Type Selector */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Certificate Type
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900"
                >
                  <option value="Event Participation">🎯 Event Participation</option>
                  <option value="Achievement Award">🏆 Achievement Award</option>
                  <option value="Workshop Completion">📚 Workshop Completion</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Selected: {eventType}
                </p>
              </div>

              {/* Event Name Input */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Event Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="e.g., Tech Conference 2025, AI Workshop, Hackathon 2025"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-400"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {eventName ? `Event: ${eventName}` : 'Enter the specific name of your event'}
                </p>
              </div>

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

          {/* Edit Mode Modal */}
          {editMode && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full p-8 my-8 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      ✏️ Edit Student Names
                    </h2>
                    <p className="text-gray-600 mt-1">
                      Review and modify student names before generating certificates
                    </p>
                  </div>
                  <button
                    onClick={cancelEditMode}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
                  {editingStudents.map((student, index) => (
                    <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-start gap-3">
                        <span className="text-sm font-bold text-gray-700 mt-2 w-8">{index + 1}.</span>
                        <div className="flex-1 space-y-3">
                          {/* Student Name */}
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Student Name
                            </label>
                            <input
                              type="text"
                              value={student.name}
                              onChange={(e) => updateEditingStudent(index, 'name', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 placeholder-gray-400"
                              placeholder="Enter student name"
                            />
                          </div>
                          
                          {/* Event Name */}
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Event Name
                            </label>
                            <input
                              type="text"
                              value={student.eventName || ''}
                              onChange={(e) => updateEditingStudent(index, 'eventName', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 placeholder-gray-400"
                              placeholder="e.g., Tech Conference 2025"
                            />
                          </div>
                          
                          {/* Certificate Type */}
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Certificate Type
                            </label>
                            <select
                              value={student.certificateType || 'Event Participation'}
                              onChange={(e) => updateEditingStudent(index, 'certificateType', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900"
                            >
                              <option value="Event Participation">🎯 Event Participation</option>
                              <option value="Achievement Award">🏆 Achievement Award</option>
                              <option value="Workshop Completion">📚 Workshop Completion</option>
                            </select>
                          </div>
                        </div>
                        
                        {/* Remove Button */}
                        <button
                          onClick={() => removeEditingStudent(index)}
                          className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors mt-1"
                          title="Remove student"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={addNewStudent}
                  className="w-full mb-6 py-3 border-2 border-dashed border-indigo-300 text-indigo-600 rounded-lg hover:border-indigo-400 hover:bg-indigo-50 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add Another Student
                </button>

                <div className="flex gap-3">
                  <button
                    onClick={cancelEditMode}
                    className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveEditedStudents}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg hover:from-indigo-700 hover:to-indigo-800 transition-all font-semibold shadow-lg shadow-indigo-500/50 flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Save Changes
                  </button>
                </div>

                <p className="text-xs text-gray-500 text-center mt-4">
                  💡 Changes will be saved to the database and override the uploaded list
                </p>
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
                <div className="flex gap-2">
                  <button
                    onClick={startEditMode}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Edit List
                  </button>
                  <button
                    onClick={clearStudents}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                  >
                    Clear All
                  </button>
                </div>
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
                        <div className="flex gap-2">
                          <button
                            onClick={() => generateCertificate(student)}
                            disabled={generatingCertificate === student.id || mintingToCollection === student.id}
                            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white px-3 py-1 rounded text-xs font-medium transition-colors flex items-center"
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
                          <button
                            onClick={() => generateAndMintToCollection(student)}
                            disabled={generatingCertificate === student.id || mintingToCollection === student.id}
                            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-3 py-1 rounded text-xs font-medium transition-colors flex items-center"
                          >
                            {mintingToCollection === student.id ? (
                              <>
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                                <span>Minting...</span>
                              </>
                            ) : (
                              <>
                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                                Mint NFT
                              </>
                            )}
                          </button>
                        </div>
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