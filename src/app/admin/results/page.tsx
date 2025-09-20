'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { DocumentArrowDownIcon, EyeIcon, PrinterIcon, AcademicCapIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { User } from '@supabase/supabase-js'

// Initial sample student data
const initialStudents = [
  {
    id: 1,
    name: "Arjun Sharma",
    rollNumber: "CS2021001",
    semester: "6th",
    branch: "Computer Science",
    gpa: 8.7,
    subjects: [
      { name: "Data Structures", code: "CS301", marks: 87, grade: "A" },
      { name: "Operating Systems", code: "CS302", marks: 92, grade: "A+" },
      { name: "Database Systems", code: "CS303", marks: 78, grade: "B+" },
      { name: "Computer Networks", code: "CS304", marks: 85, grade: "A" },
      { name: "Software Engineering", code: "CS305", marks: 89, grade: "A" }
    ]
  },
  {
    id: 2,
    name: "Priya Patel",
    rollNumber: "CS2021002",
    semester: "6th",
    branch: "Computer Science",
    gpa: 9.2,
    subjects: [
      { name: "Data Structures", code: "CS301", marks: 95, grade: "A+" },
      { name: "Operating Systems", code: "CS302", marks: 91, grade: "A+" },
      { name: "Database Systems", code: "CS303", marks: 88, grade: "A" },
      { name: "Computer Networks", code: "CS304", marks: 94, grade: "A+" },
      { name: "Software Engineering", code: "CS305", marks: 92, grade: "A+" }
    ]
  },
  {
    id: 3,
    name: "Rahul Kumar",
    rollNumber: "EC2021001",
    semester: "4th",
    branch: "Electronics",
    gpa: 7.8,
    subjects: [
      { name: "Digital Electronics", code: "EC201", marks: 76, grade: "B+" },
      { name: "Signals & Systems", code: "EC202", marks: 82, grade: "A" },
      { name: "Circuit Analysis", code: "EC203", marks: 74, grade: "B+" },
      { name: "Microprocessors", code: "EC204", marks: 79, grade: "B+" },
      { name: "Communication Systems", code: "EC205", marks: 85, grade: "A" }
    ]
  }
]

export default function ResultsPage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [students, setStudents] = useState<any[]>([])
  const [selectedStudent, setSelectedStudent] = useState<any>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [branches, setBranches] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [formData, setFormData] = useState({
    name: '',
    rollNumber: '',
    email: '',
    semester: '',
    branch: '',
    subjects: [
      { name: '', code: '', marks: 0 }
    ]
  })
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/admin/login')
        return
      }
      setUser(user)
      await loadInitialData()
      setLoading(false)
    }
    checkAuth()
  }, [router])

  // Load initial data from database
  const loadInitialData = async () => {
    try {
      // Load branches
      const { data: branchesData } = await supabase
        .from('results_branches')
        .select('*')
        .order('branch_name')

      if (branchesData) setBranches(branchesData)

      // Load semesters
      const { data: semestersData } = await supabase
        .from('results_semesters')
        .select('*')
        .order('semester_number')

      if (semestersData) setSemesters(semestersData)

      // Load students with their results
      await loadStudents()

    } catch (error) {
      console.error('Error loading initial data:', error)
    }
  }

  // Load students from database
  const loadStudents = async () => {
    try {
      const { data: studentsData } = await supabase
        .from('results_student_summary')
        .select('*')
        .order('roll_number')

      if (studentsData) {
        // Transform the data to match the expected format
        const transformedStudents = await Promise.all(studentsData.map(async (student) => {
          // Get detailed subject results for each student
          const { data: subjectResults } = await supabase
            .from('results_detailed_student_results')
            .select('*')
            .eq('roll_number', student.roll_number)

          return {
            id: student.roll_number,
            name: student.student_name,
            rollNumber: student.roll_number,
            semester: student.semester_name,
            branch: student.branch_name,
            gpa: student.gpa || 0,
            subjects: subjectResults || []
          }
        }))

        setStudents(transformedStudents)
      }
    } catch (error) {
      console.error('Error loading students:', error)
      // If database is empty or not connected, show empty state
      setStudents([])
    }
  }

  // Calculate grade based on marks
  const calculateGrade = (marks: number) => {
    if (marks >= 90) return 'A+'
    if (marks >= 80) return 'A'
    if (marks >= 70) return 'B+'
    if (marks >= 60) return 'B'
    if (marks >= 50) return 'C'
    return 'F'
  }

  // Calculate GPA from subjects
  const calculateGPA = (subjects: any[]) => {
    const gradePoints: { [key: string]: number } = {
      'A+': 10, 'A': 9, 'B+': 8, 'B': 7, 'C': 6, 'F': 0
    }
    const totalPoints = subjects.reduce((sum, subject) => {
      const grade = calculateGrade(subject.marks)
      return sum + gradePoints[grade]
    }, 0)
    return (totalPoints / subjects.length).toFixed(1)
  }

  // Add new subject field
  const addSubjectField = () => {
    setFormData(prev => ({
      ...prev,
      subjects: [...prev.subjects, { name: '', code: '', marks: 0 }]
    }))
  }

  // Remove subject field
  const removeSubjectField = (index: number) => {
    if (formData.subjects.length > 1) {
      setFormData(prev => ({
        ...prev,
        subjects: prev.subjects.filter((_, i) => i !== index)
      }))
    }
  }

  // Update subject field
  const updateSubjectField = (index: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      subjects: prev.subjects.map((subject, i) => 
        i === index ? { ...subject, [field]: value } : subject
      )
    }))
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate form
    if (!formData.name || !formData.rollNumber || !formData.semester || !formData.branch) {
      alert('Please fill all required fields')
      return
    }

    if (formData.subjects.some(s => !s.name || !s.code || s.marks === 0)) {
      alert('Please fill all subject details')
      return
    }

    try {
      setLoading(true)

      // Find branch and semester IDs
      const branch = branches.find(b => b.branch_name === formData.branch)
      const semester = semesters.find(s => s.semester_name === formData.semester)

      if (!branch || !semester) {
        alert('Invalid branch or semester selected')
        return
      }

      // Insert student
      const { data: studentData, error: studentError } = await supabase
        .from('results_students')
        .insert({
          roll_number: formData.rollNumber,
          student_name: formData.name,
          email: formData.email,
          branch_id: branch.id,
          current_semester: semester.semester_number,
          admission_year: new Date().getFullYear(),
          status: 'ACTIVE'
        })
        .select()
        .single()

      if (studentError) {
        console.error('Error inserting student:', studentError)
        alert('Error adding student: ' + studentError.message)
        return
      }

      // Insert student record
      const { data: recordData, error: recordError } = await supabase
        .from('results_student_records')
        .insert({
          student_id: studentData.id,
          semester_id: semester.id,
          academic_year: '2024-25',
          total_credits: formData.subjects.length * 3, // Assuming 3 credits per subject
          result_status: 'PASS',
          declaration_date: new Date().toISOString().split('T')[0]
        })
        .select()
        .single()

      if (recordError) {
        console.error('Error inserting student record:', recordError)
        alert('Error adding student record: ' + recordError.message)
        return
      }

      // Insert subjects and marks
      for (const subject of formData.subjects) {
        // First, insert or get the subject
        const { data: existingSubject } = await supabase
          .from('results_subjects')
          .select('*')
          .eq('subject_code', subject.code)
          .single()

        let subjectId = existingSubject?.id

        if (!existingSubject) {
          const { data: newSubject, error: subjectError } = await supabase
            .from('results_subjects')
            .insert({
              subject_code: subject.code,
              subject_name: subject.name,
              credits: 3,
              branch_id: branch.id,
              semester_id: semester.id,
              subject_type: 'THEORY'
            })
            .select()
            .single()

          if (subjectError) {
            console.error('Error inserting subject:', subjectError)
            continue
          }
          subjectId = newSubject.id
        }

        // Insert subject marks
        const { error: marksError } = await supabase
          .from('results_subject_marks')
          .insert({
            student_record_id: recordData.id,
            subject_id: subjectId,
            marks_obtained: subject.marks,
            max_marks: 100,
            is_pass: subject.marks >= 40
          })

        if (marksError) {
          console.error('Error inserting marks:', marksError)
        }
      }

      // Reload students data
      await loadStudents()

      // Reset form
      setFormData({
        name: '',
        rollNumber: '',
        email: '',
        semester: '',
        branch: '',
        subjects: [{ name: '', code: '', marks: 0 }]
      })

      setShowAddForm(false)
      alert('Student result added successfully!')

    } catch (error) {
      console.error('Error submitting form:', error)
      alert('Error adding student result. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const downloadResult = (student: any) => {
    // Create result document content
    const resultContent = generateResultHTML(student)
    
    // Create blob and download
    const blob = new Blob([resultContent], { type: 'text/html' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Result_${student.rollNumber}_${student.name.replace(' ', '_')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  const generateResultHTML = (student: any) => {
    const currentDate = new Date().toLocaleDateString('en-IN')
    
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Academic Result - ${student.name}</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .certificate {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border-radius: 15px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .logo {
            width: 80px;
            height: 80px;
            background: white;
            border-radius: 50%;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            font-weight: bold;
            color: #667eea;
        }
        .content {
            padding: 40px;
        }
        .student-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 30px;
            background: #f8f9fa;
            padding: 20px;
            border-radius: 10px;
        }
        .info-item {
            display: flex;
            flex-direction: column;
        }
        .info-label {
            font-weight: bold;
            color: #666;
            font-size: 12px;
            text-transform: uppercase;
            margin-bottom: 5px;
        }
        .info-value {
            font-size: 16px;
            color: #333;
            font-weight: 600;
        }
        .subjects-table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
        }
        .subjects-table th {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 15px;
            text-align: left;
        }
        .subjects-table td {
            padding: 12px 15px;
            border-bottom: 1px solid #eee;
        }
        .subjects-table tr:nth-child(even) {
            background: #f8f9fa;
        }
        .grade {
            font-weight: bold;
            padding: 5px 10px;
            border-radius: 20px;
            color: white;
            text-align: center;
        }
        .grade-a-plus { background: #28a745; }
        .grade-a { background: #17a2b8; }
        .grade-b-plus { background: #ffc107; color: #333; }
        .grade-b { background: #fd7e14; }
        .summary {
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
            color: white;
            padding: 20px;
            border-radius: 10px;
            text-align: center;
            margin: 20px 0;
        }
        .gpa {
            font-size: 36px;
            font-weight: bold;
            margin-bottom: 10px;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 2px solid #eee;
            color: #666;
        }
        .signature-section {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-top: 40px;
        }
        .signature {
            text-align: center;
            border-top: 2px solid #333;
            padding-top: 10px;
            margin-top: 50px;
        }
        @media print {
            body { background: white; }
            .certificate { box-shadow: none; }
        }
    </style>
</head>
<body>
    <div class="certificate">
        <div class="header">
            <div class="logo">TU</div>
            <h1>TECHNICAL UNIVERSITY</h1>
            <p>Academic Result Certificate</p>
            <p>Semester ${student.semester} - Academic Year 2024-25</p>
        </div>
        
        <div class="content">
            <div class="student-info">
                <div class="info-item">
                    <div class="info-label">Student Name</div>
                    <div class="info-value">${student.name}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Roll Number</div>
                    <div class="info-value">${student.rollNumber}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Branch</div>
                    <div class="info-value">${student.branch}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Semester</div>
                    <div class="info-value">${student.semester} Semester</div>
                </div>
            </div>

            <h3>Subject-wise Performance</h3>
            <table class="subjects-table">
                <thead>
                    <tr>
                        <th>Subject Code</th>
                        <th>Subject Name</th>
                        <th>Marks</th>
                        <th>Grade</th>
                    </tr>
                </thead>
                <tbody>
                    ${student.subjects.map((subject: any) => `
                        <tr>
                            <td><strong>${subject.code}</strong></td>
                            <td>${subject.name}</td>
                            <td><strong>${subject.marks}/100</strong></td>
                            <td>
                                <span class="grade grade-${subject.grade.toLowerCase().replace('+', '-plus')}">${subject.grade}</span>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            <div class="summary">
                <div class="gpa">${student.gpa}</div>
                <div>Overall GPA</div>
                <div style="margin-top: 10px; font-size: 18px;">
                    ${student.gpa >= 9 ? '🏆 Outstanding Performance' : 
                      student.gpa >= 8 ? '⭐ Excellent Performance' : 
                      student.gpa >= 7 ? '👍 Good Performance' : '📈 Satisfactory Performance'}
                </div>
            </div>

            <div class="signature-section">
                <div class="signature">
                    <div><strong>Controller of Examinations</strong></div>
                </div>
                <div class="signature">
                    <div><strong>Registrar</strong></div>
                </div>
            </div>

            <div class="footer">
                <p><strong>Result Declaration Date:</strong> ${currentDate}</p>
                <p>This is a computer-generated document and does not require a physical signature.</p>
                <p style="font-size: 12px; margin-top: 20px;">
                    Certificate ID: TU-${student.rollNumber}-${new Date().getFullYear()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}
                </p>
            </div>
        </div>
    </div>
</body>
</html>`
  }

  const previewResult = (student: any) => {
    setSelectedStudent(student)
    setShowPreview(true)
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
              <AcademicCapIcon className="h-8 w-8 text-violet-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">
                Student Results Management
              </h1>
            </div>
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-violet-600 text-white px-4 py-2 rounded-lg hover:bg-violet-700 inline-flex items-center"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Add New Result
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center">
                <div className="h-12 w-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <AcademicCapIcon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Total Students</p>
                  <p className="text-2xl font-bold text-gray-900">{students.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center">
                <div className="h-12 w-12 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                  <DocumentArrowDownIcon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Results Available</p>
                  <p className="text-2xl font-bold text-gray-900">{students.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center">
                <div className="h-12 w-12 bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">GPA</span>
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Average GPA</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {students.length > 0 ? (students.reduce((sum: number, s: any) => sum + s.gpa, 0) / students.length).toFixed(1) : '0.0'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center">
                <div className="h-12 w-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <PrinterIcon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-600">Downloads</p>
                  <p className="text-2xl font-bold text-gray-900">0</p>
                </div>
              </div>
            </div>
          </div>

              {/* Students Table */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200/50 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Student Results</h3>
              <p className="text-sm text-gray-600">Manage and download student result certificates</p>
            </div>
            
            <div className="overflow-x-auto">
              {students.length === 0 ? (
                <div className="text-center py-12">
                  <AcademicCapIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg">No student results found</p>
                  <p className="text-gray-400 text-sm">Add your first student result to get started</p>
                </div>
              ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Branch & Semester
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      GPA
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Performance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {students.map((student: any) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{student.name}</div>
                          <div className="text-sm text-gray-500">{student.rollNumber}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{student.branch}</div>
                        <div className="text-sm text-gray-500">{student.semester} Semester</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`text-sm font-medium ${
                            student.gpa >= 9 ? 'text-green-600' :
                            student.gpa >= 8 ? 'text-blue-600' :
                            student.gpa >= 7 ? 'text-yellow-600' : 'text-red-600'
                          }`}>
                            {student.gpa}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          student.gpa >= 9 ? 'bg-green-100 text-green-800' :
                          student.gpa >= 8 ? 'bg-blue-100 text-blue-800' :
                          student.gpa >= 7 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {student.gpa >= 9 ? 'Outstanding' :
                           student.gpa >= 8 ? 'Excellent' :
                           student.gpa >= 7 ? 'Good' : 'Satisfactory'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button
                          onClick={() => previewResult(student)}
                          className="text-blue-600 hover:text-blue-900 inline-flex items-center"
                        >
                          <EyeIcon className="h-4 w-4 mr-1" />
                          Preview
                        </button>
                        <button
                          onClick={() => downloadResult(student)}
                          className="text-green-600 hover:text-green-900 inline-flex items-center ml-3"
                        >
                          <DocumentArrowDownIcon className="h-4 w-4 mr-1" />
                          Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Result Form Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-xl font-semibold">Add New Student Result</h3>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Student Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-gray-900 bg-white"
                    placeholder="Enter student name"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Roll Number *
                  </label>
                  <input
                    type="text"
                    value={formData.rollNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, rollNumber: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-gray-900 bg-white"
                    placeholder="Enter roll number"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-gray-900 bg-white"
                    placeholder="Enter email address"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Branch *
                  </label>
                  <select
                    value={formData.branch}
                    onChange={(e) => setFormData(prev => ({ ...prev, branch: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-gray-900 bg-white"
                    required
                  >
                    <option value="">Select Branch</option>
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.branch_name}>
                        {branch.branch_name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Semester *
                  </label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData(prev => ({ ...prev, semester: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-gray-900 bg-white"
                    required
                  >
                    <option value="">Select Semester</option>
                    {semesters.map((semester) => (
                      <option key={semester.id} value={semester.semester_name}>
                        {semester.semester_name} Semester
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Subjects Section */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-medium text-gray-900">Subjects & Marks</h4>
                  <button
                    type="button"
                    onClick={addSubjectField}
                    className="bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 inline-flex items-center text-sm"
                  >
                    <PlusIcon className="h-4 w-4 mr-1" />
                    Add Subject
                  </button>
                </div>
                
                <div className="space-y-4">
                  {formData.subjects.map((subject, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border border-gray-200 rounded-lg">
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Subject Name *
                        </label>
                        <input
                          type="text"
                          value={subject.name}
                          onChange={(e) => updateSubjectField(index, 'name', e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-gray-900 bg-white"
                          placeholder="Subject name"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Subject Code *
                        </label>
                        <input
                          type="text"
                          value={subject.code}
                          onChange={(e) => updateSubjectField(index, 'code', e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-gray-900 bg-white"
                          placeholder="e.g., CS301"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-1">
                          Marks (out of 100) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={subject.marks || ''}
                          onChange={(e) => updateSubjectField(index, 'marks', parseInt(e.target.value) || 0)}
                          className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-gray-900 bg-white"
                          placeholder="0-100"
                          required
                        />
                      </div>
                      
                      <div className="flex items-end">
                        <div className="flex-1">
                          <label className="block text-sm font-medium text-gray-900 mb-1">
                            Grade (Auto)
                          </label>
                          <div className="p-2 bg-gray-50 border border-gray-300 rounded text-center font-medium text-gray-900">
                            {subject.marks > 0 ? calculateGrade(subject.marks) : '-'}
                          </div>
                        </div>
                        {formData.subjects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSubjectField(index)}
                            className="ml-2 p-2 text-red-600 hover:text-red-800"
                          >
                            <XMarkIcon className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* GPA Preview */}
                {formData.subjects.some(s => s.marks > 0) && (
                  <div className="mt-4 p-4 bg-violet-50 border border-violet-200 rounded-lg">
                    <div className="text-center">
                      <p className="text-sm text-violet-600 mb-1">Calculated GPA</p>
                      <p className="text-2xl font-bold text-violet-800">
                        {calculateGPA(formData.subjects)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Actions */}
              <div className="flex justify-end space-x-4 pt-6 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700"
                >
                  Add Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="text-lg font-semibold">Result Preview - {selectedStudent.name}</h3>
              <div className="space-x-2">
                <button
                  onClick={() => downloadResult(selectedStudent)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 inline-flex items-center"
                >
                  <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
                  Download
                </button>
                <button
                  onClick={() => setShowPreview(false)}
                  className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="p-4">
              <iframe
                srcDoc={generateResultHTML(selectedStudent)}
                className="w-full h-[70vh] border rounded-lg"
                title="Result Preview"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}