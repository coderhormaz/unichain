import { supabase } from './supabase'

export interface AttendanceSession {
  id: string
  session_type: 'class' | 'event' | 'session'
  title: string
  class_name?: string
  subject?: string
  venue: string
  start_time: string
  end_time: string
  valid_until: string
  is_active: boolean
  qr_code_data?: string
  created_by?: string
  created_at: string
  updated_at: string
}

export interface AttendanceRecord {
  id: string
  session_id: string
  student_id: string
  student_name: string
  student_email?: string
  status: 'present' | 'late' | 'absent'
  marked_at: string
  created_at: string
}

export interface SessionWithRecords extends AttendanceSession {
  attendance_records: AttendanceRecord[]
  total_students?: number
  present_count?: number
  late_count?: number
  absent_count?: number
  attendance_rate?: number
}

export interface StudentAttendanceReport {
  student_id: string
  student_name: string
  student_email?: string
  total_sessions: number
  attended: number
  late: number
  absent: number
  attendance_rate: number
}

export interface AttendanceStats {
  total_sessions: number
  total_records: number
  present_count: number
  late_count: number
  absent_count: number
  attendance_rate: number
}

// Session Management
export async function createAttendanceSession(
  sessionData: Omit<AttendanceSession, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'is_active'>
): Promise<{ data: AttendanceSession | null; error: any }> {
  const { data: { user } } = await supabase.auth.getUser()
  
  const { data, error } = await supabase
    .from('attendance_sessions')
    .insert({
      ...sessionData,
      created_by: user?.id,
      is_active: new Date(sessionData.valid_until) > new Date()
    })
    .select()
    .single()

  return { data, error }
}

export async function getActiveSessions(): Promise<{ data: AttendanceSession[] | null; error: any }> {
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .eq('is_active', true)
    .gte('valid_until', new Date().toISOString())
    .order('start_time', { ascending: false })

  return { data, error }
}

export async function getAllSessions(limit = 50): Promise<{ data: AttendanceSession[] | null; error: any }> {
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)

  return { data, error }
}

export async function getSessionById(sessionId: string): Promise<{ data: AttendanceSession | null; error: any }> {
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .eq('id', sessionId)
    .single()

  return { data, error }
}

export async function updateSession(
  sessionId: string, 
  updates: Partial<AttendanceSession>
): Promise<{ data: AttendanceSession | null; error: any }> {
  const { data, error } = await supabase
    .from('attendance_sessions')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', sessionId)
    .select()
    .single()

  return { data, error }
}

export async function deactivateExpiredSessions(): Promise<{ error: any }> {
  const { error } = await supabase
    .from('attendance_sessions')
    .update({ is_active: false })
    .eq('is_active', true)
    .lt('valid_until', new Date().toISOString())

  return { error }
}

// Attendance Recording
export async function markAttendance(
  sessionId: string,
  studentData: {
    student_id: string
    student_name: string
    student_email?: string
    status: 'present' | 'late' | 'absent'
  }
): Promise<{ data: AttendanceRecord | null; error: any }> {
  const { data, error } = await supabase
    .from('attendance_records')
    .insert({
      session_id: sessionId,
      ...studentData,
      marked_at: new Date().toISOString()
    })
    .select()
    .single()

  return { data, error }
}

export async function getAttendanceBySession(
  sessionId: string
): Promise<{ data: AttendanceRecord[] | null; error: any }> {
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('session_id', sessionId)
    .order('marked_at', { ascending: true })

  return { data, error }
}

export async function getAttendanceByStudent(
  studentId: string
): Promise<{ data: AttendanceRecord[] | null; error: any }> {
  const { data, error } = await supabase
    .from('attendance_records')
    .select(`
      *,
      attendance_sessions (
        id,
        title,
        venue,
        start_time,
        end_time
      )
    `)
    .eq('student_id', studentId)
    .order('marked_at', { ascending: false })

  return { data, error }
}

export async function checkAttendanceExists(
  sessionId: string,
  studentId: string
): Promise<{ exists: boolean; data: AttendanceRecord | null }> {
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('session_id', sessionId)
    .eq('student_id', studentId)
    .single()

  return { exists: !error && data !== null, data }
}

// Reports and Analytics
export async function getAttendanceStats(
  startDate?: string,
  endDate?: string
): Promise<{ data: AttendanceStats | null; error: any }> {
  let query = supabase
    .from('attendance_sessions')
    .select(`
      id,
      attendance_records (
        id,
        status
      )
    `)

  if (startDate && startDate.trim()) {
    query = query.gte('start_time', startDate)
  }
  if (endDate && endDate.trim()) {
    query = query.lte('start_time', endDate)
  }

  const { data: sessions, error } = await query

  if (error) return { data: null, error }

  const stats: AttendanceStats = {
    total_sessions: sessions?.length || 0,
    total_records: 0,
    present_count: 0,
    late_count: 0,
    absent_count: 0,
    attendance_rate: 0
  }

  sessions?.forEach(session => {
    const records = (session as any).attendance_records || []
    stats.total_records += records.length
    stats.present_count += records.filter((r: any) => r.status === 'present').length
    stats.late_count += records.filter((r: any) => r.status === 'late').length
    stats.absent_count += records.filter((r: any) => r.status === 'absent').length
  })

  if (stats.total_records > 0) {
    stats.attendance_rate = parseFloat(
      (((stats.present_count + stats.late_count) / stats.total_records) * 100).toFixed(2)
    )
  }

  return { data: stats, error: null }
}

export async function getSessionReports(
  startDate?: string,
  endDate?: string
): Promise<{ data: SessionWithRecords[] | null; error: any }> {
  let query = supabase
    .from('attendance_sessions')
    .select(`
      *,
      attendance_records (
        id,
        student_id,
        student_name,
        student_email,
        status,
        marked_at
      )
    `)
    .order('start_time', { ascending: false })

  if (startDate && startDate.trim()) {
    query = query.gte('start_time', startDate)
  }
  if (endDate && endDate.trim()) {
    query = query.lte('start_time', endDate)
  }

  const { data, error } = await query

  if (error) return { data: null, error }

  const sessions = data?.map((session: any) => {
    const records = session.attendance_records || []
    const present = records.filter((r: any) => r.status === 'present').length
    const late = records.filter((r: any) => r.status === 'late').length
    const absent = records.filter((r: any) => r.status === 'absent').length
    const total = records.length

    return {
      ...session,
      total_students: total,
      present_count: present,
      late_count: late,
      absent_count: absent,
      attendance_rate: total > 0 ? parseFloat(((present + late) / total * 100).toFixed(2)) : 0
    }
  })

  return { data: sessions, error: null }
}

export async function getStudentReports(
  startDate?: string,
  endDate?: string
): Promise<{ data: StudentAttendanceReport[] | null; error: any }> {
  let query = supabase
    .from('attendance_records')
    .select(`
      student_id,
      student_name,
      student_email,
      status,
      attendance_sessions!inner (
        start_time
      )
    `)

  if (startDate && startDate.trim()) {
    query = query.gte('attendance_sessions.start_time', startDate)
  }
  if (endDate && endDate.trim()) {
    query = query.lte('attendance_sessions.start_time', endDate)
  }

  const { data, error } = await query

  if (error) return { data: null, error }

  // Group by student
  const studentMap = new Map<string, StudentAttendanceReport>()

  data?.forEach((record: any) => {
    const key = record.student_id
    if (!studentMap.has(key)) {
      studentMap.set(key, {
        student_id: record.student_id,
        student_name: record.student_name,
        student_email: record.student_email,
        total_sessions: 0,
        attended: 0,
        late: 0,
        absent: 0,
        attendance_rate: 0
      })
    }

    const student = studentMap.get(key)!
    student.total_sessions++
    if (record.status === 'present') student.attended++
    else if (record.status === 'late') student.late++
    else if (record.status === 'absent') student.absent++
  })

  const reports = Array.from(studentMap.values()).map(student => ({
    ...student,
    attendance_rate: student.total_sessions > 0
      ? parseFloat(((student.attended + student.late) / student.total_sessions * 100).toFixed(2))
      : 0
  }))

  return { data: reports, error: null }
}

// CSV Export
export function exportToCSV(data: any[], filename: string): void {
  if (data.length === 0) return

  const headers = Object.keys(data[0])
  const csvContent = [
    headers.join(','),
    ...data.map(row =>
      headers.map(header => {
        const value = row[header]
        if (value === null || value === undefined) return ''
        const stringValue = String(value)
        return stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')
          ? `"${stringValue.replace(/"/g, '""')}"`
          : stringValue
      }).join(',')
    )
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`
  link.click()
  window.URL.revokeObjectURL(url)
}
