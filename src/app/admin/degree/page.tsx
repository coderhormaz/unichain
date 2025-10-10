'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { AcademicCapIcon, DocumentCheckIcon, UserGroupIcon, ChartBarIcon, CloudArrowUpIcon, CheckCircleIcon, XCircleIcon, PencilSquareIcon } from '@heroicons/react/24/outline'
import { User } from '@supabase/supabase-js'
import * as XLSX from 'xlsx'
import { generateDegreeCertificatePDF } from '@/lib/unified-degree-generator-client'

interface DegreeStudent {
  id?: number
  name: string
  degree_program?: string
  specialization?: string
  graduation_year?: number
  gpa?: number
  uploaded_at?: string
  created_at?: string
  updated_at?: string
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
  const [editMode, setEditMode] = useState(false)
  const [editingStudents, setEditingStudents] = useState<DegreeStudent[]>([])
  const [showManualEntry, setShowManualEntry] = useState(false)
  const [newStudent, setNewStudent] = useState<DegreeStudent>({
    name: '',
    degree_program: 'Bachelor of Technology',
    specialization: 'Computer Science Engineering',
    graduation_year: new Date().getFullYear(),
    gpa: 8.50,
  })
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

  // Edit Mode Functions
  const startEditMode = () => {
    if (students.length === 0) {
      alert('No students to edit. Please upload students first.')
      return
    }
    
    setEditingStudents(students.map(s => ({ ...s }))) // Create a copy
    setEditMode(true)
  }

  const cancelEditMode = () => {
    setEditMode(false)
    setEditingStudents([])
  }

  const updateEditingStudent = (index: number, field: keyof DegreeStudent, value: any) => {
    const updated = [...editingStudents]
    updated[index] = {
      ...updated[index],
      [field]: value
    }
    setEditingStudents(updated)
  }

  const removeEditingStudent = (index: number) => {
    const updated = editingStudents.filter((_, i) => i !== index)
    setEditingStudents(updated)
  }

  const addEditingStudent = () => {
    setEditingStudents([
      ...editingStudents,
      {
        name: 'New Student',
        degree_program: 'Bachelor of Technology',
        specialization: 'Computer Science Engineering',
        graduation_year: new Date().getFullYear(),
        gpa: 8.50,
      }
    ])
  }

  const saveEditedStudents = async () => {
    try {
      const confirmSave = confirm(
        `Save changes for ${editingStudents.length} students?\n\n` +
        `This will:\n` +
        `• Update student records in the database\n` +
        `• PDFs can be regenerated with new data\n` +
        `• Blockchain NFTs remain unchanged (unless you re-mint)\n\n` +
        `Continue?`
      );

      if (!confirmSave) return;

      let updateCount = 0;
      let insertCount = 0;
      let errorCount = 0;
      const errors: string[] = [];

      // Process each student - update if exists, insert if new
      for (const student of editingStudents) {
        try {
          if (student.id) {
            // Update existing student
            console.log(`Updating student ${student.name} (ID: ${student.id})`);
            
            const response = await fetch('/api/update-degree-student', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: student.id,
                name: student.name,
                degree_program: student.degree_program,
                specialization: student.specialization,
                graduation_year: student.graduation_year,
                gpa: student.gpa,
              }),
            });

            const result = await response.json();
            console.log(`Update response for ${student.name}:`, result);
            
            if (response.ok && result.success) {
              console.log(`✅ Successfully updated ${student.name}`);
              updateCount++;
            } else {
              const errorMsg = result.details || result.error || 'Unknown error';
              console.error(`❌ Failed to update ${student.name}:`, errorMsg);
              errors.push(`${student.name}: ${errorMsg}`);
              errorCount++;
            }
          } else {
            // Insert new student
            console.log(`Inserting new student ${student.name}`);
            
            const { data, error } = await supabase
              .from('degree_students')
              .insert([{
                name: student.name,
                degree_program: student.degree_program,
                specialization: student.specialization,
                graduation_year: student.graduation_year,
                gpa: student.gpa,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              }])
              .select()
              .single();

            if (error) {
              console.error(`❌ Failed to insert ${student.name}:`, error.message);
              errors.push(`${student.name}: ${error.message}`);
              errorCount++;
            } else {
              console.log(`✅ Successfully inserted ${student.name}`, data);
              insertCount++;
            }
          }
        } catch (error) {
          console.error(`❌ Error processing ${student.name}:`, error);
          errors.push(`${student.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          errorCount++;
        }
      }

      // Refresh the list from database
      await fetchStudents();
      setEditMode(false);
      setEditingStudents([]);

      let message = `✅ Changes saved!\n\nUpdated: ${updateCount}\nInserted: ${insertCount}`;
      
      if (errorCount > 0) {
        message += `\n\n❌ Errors: ${errorCount}`;
        if (errors.length > 0) {
          message += `\n\nDetails:\n${errors.join('\n')}`;
        }
      }
      
      setUploadStatus(errorCount > 0 ? 'error' : 'success');
      setUploadMessage(errorCount > 0 ? `Updated ${updateCount}, Inserted ${insertCount}, Failed ${errorCount}` : 'All students updated successfully!');
      alert(message);

    } catch (error) {
      console.error('❌ Error saving edited students:', error);
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Manual Entry Functions
  const handleManualAdd = async () => {
    if (!newStudent.name.trim()) {
      alert('Please enter student name')
      return
    }

    try {
      const { error } = await supabase
        .from('degree_students')
        .insert([{
          name: newStudent.name,
          degree_program: newStudent.degree_program,
          specialization: newStudent.specialization,
          graduation_year: newStudent.graduation_year,
          gpa: newStudent.gpa,
          uploaded_at: new Date().toISOString()
        }])

      if (error) {
        alert(`Error adding student: ${error.message}`)
        return
      }

      // Reset form
      setNewStudent({
        name: '',
        degree_program: 'Bachelor of Technology',
        specialization: 'Computer Science Engineering',
        graduation_year: new Date().getFullYear(),
        gpa: 8.50,
      })
      
      setShowManualEntry(false)
      await fetchStudents()
      setUploadStatus('success')
      setUploadMessage('Student added successfully!')
    } catch (error) {
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  const generateDegreeCertificate = async (student: DegreeStudent) => {
    if (!student.id || !student.name) {
      alert('Invalid student data')
      return
    }
    
    setGeneratingDegree(student.id)
    
    try {
      // Use unified generator to ensure PDF matches blockchain NFT
      const pdf = generateDegreeCertificatePDF({
        studentName: student.name,
        degreeProgram: student.degree_program || 'Bachelor of Technology',
        specialization: student.specialization || 'Computer Science Engineering',
        graduationYear: student.graduation_year || new Date().getFullYear(),
        gpa: student.gpa || 8.5,
        issueDate: new Date().toISOString().split('T')[0],
        studentId: student.id,
      });

      // Save the PDF with clean filename
      const cleanName = student.name.replace(/[^a-zA-Z0-9]/g, '_');
      const degreeType = (student.degree_program || 'BTech').replace(/[^a-zA-Z0-9]/g, '_');
      pdf.save(`Degree_Certificate_${cleanName}_${degreeType}_${student.graduation_year || new Date().getFullYear()}.pdf`);

      console.log(`Degree certificate generated successfully for ${student.name}`)

    } catch (error) {
      console.error('Error generating degree certificate:', error)
      alert(`Error generating degree certificate for ${student.name}. Please try again.`)
    } finally {
      setGeneratingDegree(null)
    }
  }

  // Update individual student and optionally regenerate PDF
  const updateSingleStudent = async (studentId: number, updates: Partial<DegreeStudent>, regeneratePDF: boolean = false) => {
    try {
      const response = await fetch('/api/update-degree-student', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: studentId,
          ...updates,
        }),
      });

      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to update student');
      }

      // Refresh students list
      await fetchStudents();

      // Optionally regenerate PDF with new data
      if (regeneratePDF && result.data) {
        await generateDegreeCertificate(result.data);
      }

      setUploadStatus('success');
      setUploadMessage(`Student ${updates.name || 'updated'} successfully!`);
      
      return result.data;
    } catch (error) {
      console.error('Error updating student:', error);
      throw error;
    }
  }

  // Delete individual student
  const deleteStudent = async (studentId: number) => {
    if (!confirm('Are you sure you want to delete this student?')) return;

    try {
      const { error } = await supabase
        .from('degree_students')
        .delete()
        .eq('id', studentId);

      if (error) throw error;

      await fetchStudents();
      setUploadStatus('success');
      setUploadMessage('Student deleted successfully!');
    } catch (error) {
      console.error('Error deleting student:', error);
      alert(`Error deleting student: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

    const confirmMessage = `Mint ${students.length} degree certificates as NFTs on blockchain?\n\nThis will create permanent, verifiable degree records on Ethereum.\n\nAll certificates will be minted to: 0x0bd4c930cb9f5845930e270d1a50c58ce76055a1`
    
    if (!confirm(confirmMessage)) {
      return
    }

    setMintingBlockchain(true)
    setMintingProgress({ current: 0, total: students.length })

    let successCount = 0;
    let failedCount = 0;

    try {
      // Hardcoded recipient address (same as event certificates)
      const recipientAddress = '0x0bd4c930cb9f5845930e270d1a50c58ce76055a1';

      // Mint each degree certificate individually to the collection
      for (let i = 0; i < students.length; i++) {
        const student = students[i];
        setMintingProgress({ current: i + 1, total: students.length });

        try {
          const degreeProgram = student.degree_program || 'Bachelor of Technology';
          const specialization = student.specialization || 'Computer Science Engineering';
          const graduationYear = student.graduation_year || new Date().getFullYear();
          const gpa = student.gpa?.toFixed(2) || '8.50';

          const response = await fetch('/api/mint-degree-to-collection', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              studentName: student.name,
              degreeProgram,
              specialization,
              graduationYear,
              gpa,
              recipientAddress,
            })
          });

          const result = await response.json();

          if (response.ok && result.success) {
            console.log(`✅ Minted degree for ${student.name}`);
            successCount++;
          } else {
            console.error(`❌ Failed to mint degree for ${student.name}:`, result.error);
            failedCount++;
          }
        } catch (error) {
          console.error(`❌ Error minting degree for ${student.name}:`, error);
          failedCount++;
        }
      }

      setUploadStatus('success');
      setUploadMessage(`🎓 Successfully minted ${successCount} out of ${students.length} degree certificates on blockchain!`);

      if (failedCount > 0) {
        alert(`Minted ${successCount} degree certificates. ${failedCount} failed. Check console for details.`)
      } else {
        alert(`🎓 Successfully minted ${successCount} degree NFT certificates!\n\nDegrees are now permanently recorded on the blockchain.`);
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

          {/* Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* Blockchain NFT Minting - TOP PRIORITY */}
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 shadow-lg text-white">
              <div className="flex items-center mb-4">
                <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <h3 className="text-lg font-bold ml-3">Blockchain NFTs</h3>
              </div>
              <p className="text-purple-100 text-sm mb-4">
                Mint degree certificates as permanent NFTs on Ethereum blockchain
              </p>
              <button 
                onClick={mintBlockchainDegrees}
                disabled={students.length === 0 || mintingBlockchain}
                className="w-full bg-white hover:bg-purple-50 disabled:bg-gray-200 text-purple-700 disabled:text-gray-500 px-4 py-3 rounded-lg transition-colors font-bold text-sm flex items-center justify-center"
              >
                {mintingBlockchain ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-700 mr-2"></div>
                    Minting {mintingProgress.current}/{mintingProgress.total}
                  </>
                ) : students.length === 0 ? (
                  'No Students'
                ) : (
                  `🎨 Mint ${students.length} NFTs`
                )}
              </button>
              {mintingBlockchain && (
                <div className="mt-3">
                  <div className="w-full bg-purple-300 rounded-full h-2">
                    <div 
                      className="bg-white h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(mintingProgress.current / mintingProgress.total) * 100}%` }}
                    ></div>
                  </div>
                </div>
              )}
              <button 
                onClick={() => router.push('/admin/degree-nft-viewer')}
                className="w-full mt-2 bg-purple-100 hover:bg-purple-200 text-purple-700 px-4 py-2 rounded-lg transition-colors font-semibold text-sm flex items-center justify-center"
              >
                👁️ View Degree NFTs
              </button>
            </div>

            {/* Edit Students */}
            <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
              <div className="flex items-center mb-4">
                <UserGroupIcon className="h-10 w-10 text-purple-600" />
                <h3 className="text-lg font-bold text-gray-900 ml-3">Edit Students</h3>
              </div>
              <p className="text-gray-600 text-sm mb-4">
                Edit names, degrees, specializations, and GPAs
              </p>
              <button
                onClick={startEditMode}
                disabled={students.length === 0}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-3 rounded-lg transition-colors font-bold text-sm"
              >
                {students.length === 0 ? 'No Students' : `✏️ Edit ${students.length} Students`}
              </button>
            </div>

            {/* Upload/Add Students */}
            <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
              <div className="flex items-center mb-4">
                <CloudArrowUpIcon className="h-10 w-10 text-blue-600" />
                <h3 className="text-lg font-bold text-gray-900 ml-3">Upload Data</h3>
              </div>
              <p className="text-gray-600 text-sm mb-4">
                Upload Excel file or add students manually
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="space-y-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg transition-colors font-bold text-sm"
                >
                  {uploading ? '⏳ Uploading...' : '📁 Upload Excel'}
                </button>
                <button
                  onClick={() => setShowManualEntry(true)}
                  className="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors font-bold text-sm"
                >
                  ➕ Add Manually
                </button>
              </div>
            </div>

            {/* Generate PDFs */}
            <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
              <div className="flex items-center mb-4">
                <AcademicCapIcon className="h-10 w-10 text-indigo-600" />
                <h3 className="text-lg font-bold text-gray-900 ml-3">Generate PDFs</h3>
              </div>
              <p className="text-gray-600 text-sm mb-4">
                Create degree certificates with university templates
              </p>
              <button 
                onClick={generateAllDegrees}
                disabled={students.length === 0}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-4 py-3 rounded-lg transition-colors font-bold text-sm"
              >
                {students.length === 0 ? 'No Students' : `📄 Generate All (${students.length})`}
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
                            {student.updated_at && student.updated_at !== student.created_at && (
                              <div className="text-xs text-green-600 font-medium mt-1">
                                ✓ Updated: {new Date(student.updated_at).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => generateDegreeCertificate(student)}
                            disabled={generatingDegree === student.id}
                            className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-3 py-2 rounded text-sm font-medium transition-colors flex items-center justify-center"
                          >
                            {generatingDegree === student.id ? (
                              <>
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2"></div>
                                <span>Generating...</span>
                              </>
                            ) : (
                              <>
                                <AcademicCapIcon className="w-4 h-4 mr-2" />
                                Download PDF
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => {
                              if (student.id) {
                                deleteStudent(student.id);
                              }
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm font-medium transition-colors"
                            title="Delete student"
                          >
                            🗑️
                          </button>
                        </div>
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

      {/* Edit Mode Modal */}
      {editMode && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white flex items-center">
                  <UserGroupIcon className="h-8 w-8 mr-3" />
                  Edit Degree Students
                </h2>
                <button
                  onClick={cancelEditMode}
                  className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
                >
                  <XCircleIcon className="h-6 w-6" />
                </button>
              </div>
              <p className="text-purple-100 mt-2">
                Modify student information, degrees, specializations, and GPAs
              </p>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4">
                {editingStudents.map((student, index) => (
                  <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Student Name *
                        </label>
                        <input
                          type="text"
                          value={student.name}
                          onChange={(e) => updateEditingStudent(index, 'name', e.target.value)}
                          className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          placeholder="Enter name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Degree Program *
                        </label>
                        <select
                          value={student.degree_program}
                          onChange={(e) => updateEditingStudent(index, 'degree_program', e.target.value)}
                          className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        >
                          <option>Bachelor of Technology</option>
                          <option>Bachelor of Science</option>
                          <option>Bachelor of Arts</option>
                          <option>Master of Technology</option>
                          <option>Master of Science</option>
                          <option>Master of Business Administration</option>
                          <option>Doctor of Philosophy</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Specialization *
                        </label>
                        <input
                          type="text"
                          value={student.specialization}
                          onChange={(e) => updateEditingStudent(index, 'specialization', e.target.value)}
                          className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          placeholder="e.g., Computer Science"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Year
                        </label>
                        <input
                          type="number"
                          value={student.graduation_year}
                          onChange={(e) => updateEditingStudent(index, 'graduation_year', parseInt(e.target.value))}
                          className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          min="2000"
                          max="2099"
                        />
                      </div>
                      <div className="flex items-end space-x-2">
                        <div className="flex-1">
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            CGPA
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={student.gpa}
                            onChange={(e) => updateEditingStudent(index, 'gpa', parseFloat(e.target.value))}
                            className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                            min="0"
                            max="10"
                          />
                        </div>
                        <button
                          onClick={() => removeEditingStudent(index)}
                          className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-colors"
                          title="Remove student"
                        >
                          <XCircleIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={addEditingStudent}
                className="mt-4 w-full bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                ➕ Add New Student
              </button>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 p-6 border-t border-gray-200 flex justify-between items-center">
              <p className="text-gray-600">
                {editingStudents.length} student{editingStudents.length !== 1 ? 's' : ''}
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={cancelEditMode}
                  className="bg-gray-600 hover:bg-gray-700 text-white py-2 px-6 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={saveEditedStudents}
                  className="bg-purple-600 hover:bg-purple-700 text-white py-2 px-6 rounded-lg transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Entry Modal */}
      {showManualEntry && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full">
            {/* Header */}
            <div className="bg-gradient-to-r from-green-600 to-green-700 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white flex items-center">
                  ➕ Add Student Manually
                </h2>
                <button
                  onClick={() => setShowManualEntry(false)}
                  className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
                >
                  <XCircleIcon className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Student Name *
                </label>
                <input
                  type="text"
                  value={newStudent.name}
                  onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  placeholder="Enter student name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Degree Program *
                </label>
                <select
                  value={newStudent.degree_program}
                  onChange={(e) => setNewStudent({ ...newStudent, degree_program: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                >
                  <option>Bachelor of Technology</option>
                  <option>Bachelor of Science</option>
                  <option>Bachelor of Arts</option>
                  <option>Master of Technology</option>
                  <option>Master of Science</option>
                  <option>Master of Business Administration</option>
                  <option>Doctor of Philosophy</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Specialization / Branch *
                </label>
                <input
                  type="text"
                  value={newStudent.specialization}
                  onChange={(e) => setNewStudent({ ...newStudent, specialization: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  placeholder="e.g., Computer Science Engineering"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Graduation Year
                  </label>
                  <input
                    type="number"
                    value={newStudent.graduation_year}
                    onChange={(e) => setNewStudent({ ...newStudent, graduation_year: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    min="2000"
                    max="2099"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    CGPA / GPA
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newStudent.gpa}
                    onChange={(e) => setNewStudent({ ...newStudent, gpa: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 bg-white text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    min="0"
                    max="10"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setShowManualEntry(false)}
                className="bg-gray-600 hover:bg-gray-700 text-white py-2 px-6 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleManualAdd}
                disabled={!newStudent.name.trim()}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white py-2 px-6 rounded-lg transition-colors"
              >
                Add Student
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}