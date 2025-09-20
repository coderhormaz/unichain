// Database functions for Student Results Management System
// To be used with Supabase in your Next.js application

import { supabase } from '@/lib/supabase'

// Types
export interface Student {
  id: number
  roll_number: string
  student_name: string
  email?: string
  phone?: string
  branch_id: number
  admission_year: number
  current_semester: number
  status: string
  branch_name?: string
}

export interface Subject {
  id: number
  subject_code: string
  subject_name: string
  credits: number
  branch_id: number
  semester_id: number
}

export interface SubjectResult {
  id: number
  subject_id: number
  marks_obtained: number
  grade: string
  grade_points: number
  subject_code?: string
  subject_name?: string
}

export interface StudentResult {
  id: number
  student_id: number
  semester_id: number
  academic_year: string
  gpa: number
  cgpa?: number
  result_status: string
  declaration_date: string
  student?: Student
  subjects?: SubjectResult[]
}

// Database Functions

// 1. Get all students with their latest results
export async function getAllStudentsWithResults() {
  const { data, error } = await supabase
    .from('student_result_summary')
    .select('*')
    .order('roll_number')

  if (error) {
    console.error('Error fetching students:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 2. Get detailed results for a specific student
export async function getStudentDetailedResults(rollNumber: string) {
  const { data, error } = await supabase
    .from('detailed_student_results')
    .select('*')
    .eq('roll_number', rollNumber)
    .order('subject_code')

  if (error) {
    console.error('Error fetching detailed results:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 3. Get all branches
export async function getBranches() {
  const { data, error } = await supabase
    .from('branches')
    .select('id, branch_code, branch_name')
    .order('branch_name')

  if (error) {
    console.error('Error fetching branches:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 4. Get all semesters
export async function getSemesters() {
  const { data, error } = await supabase
    .from('semesters')
    .select('id, semester_number, semester_name')
    .order('semester_number')

  if (error) {
    console.error('Error fetching semesters:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 5. Add new student
export async function addStudent(studentData: Omit<Student, 'id'>) {
  const { data, error } = await supabase
    .from('students')
    .insert([{
      roll_number: studentData.roll_number,
      student_name: studentData.student_name,
      email: studentData.email,
      phone: studentData.phone,
      branch_id: studentData.branch_id,
      admission_year: studentData.admission_year,
      current_semester: studentData.current_semester
    }])
    .select()
    .single()

  if (error) {
    console.error('Error adding student:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 6. Add new student result with subjects
export async function addStudentResult(resultData: {
  student_id: number
  semester_id: number
  academic_year: string
  subjects: Array<{
    subject_code: string
    subject_name: string
    marks_obtained: number
  }>
  created_by?: number
}) {
  try {
    // Start transaction
    const { data: resultRecord, error: resultError } = await supabase
      .from('student_results')
      .insert([{
        student_id: resultData.student_id,
        semester_id: resultData.semester_id,
        academic_year: resultData.academic_year,
        total_credits: resultData.subjects.length * 3, // Assuming 3 credits per subject
        result_status: 'PASS',
        declaration_date: new Date().toISOString().split('T')[0],
        created_by: resultData.created_by
      }])
      .select()
      .single()

    if (resultError) {
      console.error('Error creating student result:', resultError)
      return { data: null, error: resultError }
    }

    // Add subjects and their results
    const subjectResults = []
    for (const subject of resultData.subjects) {
      // First, ensure subject exists
      const { data: existingSubject } = await supabase
        .from('subjects')
        .select('id')
        .eq('subject_code', subject.subject_code)
        .single()

      let subjectId = existingSubject?.id

      if (!subjectId) {
        // Create new subject
        const { data: newSubject, error: subjectError } = await supabase
          .from('subjects')
          .insert([{
            subject_code: subject.subject_code,
            subject_name: subject.subject_name,
            credits: 3,
            branch_id: 1, // Default to first branch, you may want to make this dynamic
            semester_id: resultData.semester_id
          }])
          .select()
          .single()

        if (subjectError) {
          console.error('Error creating subject:', subjectError)
          continue
        }

        subjectId = newSubject.id
      }

      // Add subject result
      const { data: subjectResult, error: subjectResultError } = await supabase
        .from('subject_results')
        .insert([{
          student_result_id: resultRecord.id,
          subject_id: subjectId,
          marks_obtained: subject.marks_obtained
        }])
        .select()
        .single()

      if (subjectResultError) {
        console.error('Error adding subject result:', subjectResultError)
      } else {
        subjectResults.push(subjectResult)
      }
    }

    return { data: { result: resultRecord, subjects: subjectResults }, error: null }
  } catch (error) {
    console.error('Error in addStudentResult:', error)
    return { data: null, error }
  }
}

// 7. Get student by roll number
export async function getStudentByRollNumber(rollNumber: string) {
  const { data, error } = await supabase
    .from('students')
    .select(`
      id,
      roll_number,
      student_name,
      email,
      phone,
      branch_id,
      admission_year,
      current_semester,
      status,
      branches:branch_id (
        id,
        branch_name
      )
    `)
    .eq('roll_number', rollNumber)
    .single()

  if (error) {
    console.error('Error fetching student:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 8. Get complete result data for certificate generation
export async function getResultForCertificate(studentId: number, semesterId: number) {
  const { data, error } = await supabase
    .rpc('get_student_result_for_certificate', {
      student_id_param: studentId,
      semester_id_param: semesterId
    })

  if (error) {
    console.error('Error fetching result for certificate:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 9. Search students
export async function searchStudents(searchTerm: string) {
  const { data, error } = await supabase
    .from('students')
    .select(`
      id,
      roll_number,
      student_name,
      current_semester,
      branches:branch_id (
        branch_name
      )
    `)
    .or(`student_name.ilike.%${searchTerm}%,roll_number.ilike.%${searchTerm}%`)
    .order('roll_number')

  if (error) {
    console.error('Error searching students:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 10. Get class statistics
export async function getClassStatistics() {
  const { data, error } = await supabase
    .rpc('get_class_statistics')

  if (error) {
    console.error('Error fetching statistics:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 11. Update student result
export async function updateStudentResult(
  studentId: number,
  semesterId: number,
  updates: Partial<StudentResult>
) {
  const { data, error } = await supabase
    .from('student_results')
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq('student_id', studentId)
    .eq('semester_id', semesterId)
    .select()
    .single()

  if (error) {
    console.error('Error updating student result:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 12. Delete student result
export async function deleteStudentResult(studentId: number, semesterId: number) {
  const { data, error } = await supabase
    .from('student_results')
    .delete()
    .eq('student_id', studentId)
    .eq('semester_id', semesterId)

  if (error) {
    console.error('Error deleting student result:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 13. Check if result exists
export async function checkResultExists(rollNumber: string, semesterId: number, academicYear: string) {
  const { data, error } = await supabase
    .from('student_results')
    .select('id')
    .eq('students.roll_number', rollNumber)
    .eq('semester_id', semesterId)
    .eq('academic_year', academicYear)

  if (error) {
    console.error('Error checking result existence:', error)
    return { exists: false, error }
  }

  return { exists: data && data.length > 0, error: null }
}

// 14. Get top performers
export async function getTopPerformers(limit: number = 10) {
  const { data, error } = await supabase
    .from('student_results')
    .select(`
      gpa,
      students:student_id (
        roll_number,
        student_name,
        branches:branch_id (
          branch_name
        )
      )
    `)
    .order('gpa', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching top performers:', error)
    return { data: null, error }
  }

  return { data, error: null }
}

// 15. Utility function to calculate grade from marks
export function calculateGrade(marks: number): string {
  if (marks >= 90) return 'A+'
  if (marks >= 80) return 'A'
  if (marks >= 70) return 'B+'
  if (marks >= 60) return 'B'
  if (marks >= 50) return 'C'
  return 'F'
}

// 16. Utility function to calculate GPA from subjects
export function calculateGPA(subjects: Array<{ marks_obtained: number }>): number {
  const gradePoints: { [key: string]: number } = {
    'A+': 10, 'A': 9, 'B+': 8, 'B': 7, 'C': 6, 'F': 0
  }
  
  const totalPoints = subjects.reduce((sum, subject) => {
    const grade = calculateGrade(subject.marks_obtained)
    return sum + gradePoints[grade]
  }, 0)
  
  return parseFloat((totalPoints / subjects.length).toFixed(2))
}