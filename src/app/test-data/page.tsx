'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function TestDataPage() {
  const [sessions, setSessions] = useState<any[]>([])
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    
    // Get all sessions
    const { data: sessionsData, error: sessionsError } = await supabase
      .from('attendance_sessions')
      .select('*')
      .order('created_at', { ascending: false })
    
    console.log('Sessions:', sessionsData)
    console.log('Sessions Error:', sessionsError)
    
    // Get all attendance records
    const { data: recordsData, error: recordsError } = await supabase
      .from('attendance_records')
      .select('*')
      .order('created_at', { ascending: false })
    
    console.log('Records:', recordsData)
    console.log('Records Error:', recordsError)
    
    if (sessionsData) setSessions(sessionsData)
    if (recordsData) setRecords(recordsData)
    
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Loading...</h1>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-4">Database Test Page</h1>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Refresh Data
        </button>
      </div>

      {/* Sessions */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-4">
          Attendance Sessions ({sessions.length})
        </h2>
        {sessions.length === 0 ? (
          <p className="text-gray-500">No sessions found</p>
        ) : (
          <div className="space-y-4">
            {sessions.map((session) => (
              <div key={session.id} className="border p-4 rounded">
                <p><strong>ID:</strong> {session.id}</p>
                <p><strong>Title:</strong> {session.title}</p>
                <p><strong>Type:</strong> {session.session_type}</p>
                <p><strong>Venue:</strong> {session.venue}</p>
                <p><strong>Start:</strong> {new Date(session.start_time).toLocaleString()}</p>
                <p><strong>Active:</strong> {session.is_active ? 'Yes' : 'No'}</p>
                <p><strong>Created:</strong> {new Date(session.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attendance Records */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-4">
          Attendance Records ({records.length})
        </h2>
        {records.length === 0 ? (
          <p className="text-red-500 font-bold">⚠️ No attendance records found! This is the problem.</p>
        ) : (
          <div className="space-y-4">
            {records.map((record) => (
              <div key={record.id} className="border p-4 rounded bg-green-50">
                <p><strong>ID:</strong> {record.id}</p>
                <p><strong>Session ID:</strong> {record.session_id}</p>
                <p><strong>Student ID:</strong> {record.student_id}</p>
                <p><strong>Student Name:</strong> {record.student_name}</p>
                <p><strong>Email:</strong> {record.student_email || 'N/A'}</p>
                <p><strong>Status:</strong> <span className="font-bold text-green-600">{record.status.toUpperCase()}</span></p>
                <p><strong>Marked At:</strong> {new Date(record.marked_at).toLocaleString()}</p>
                <p><strong>Created:</strong> {new Date(record.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Raw JSON */}
      <details className="bg-gray-100 p-4 rounded">
        <summary className="font-bold cursor-pointer">View Raw JSON Data</summary>
        <div className="mt-4 space-y-4">
          <div>
            <h3 className="font-bold">Sessions:</h3>
            <pre className="text-xs bg-white p-2 rounded overflow-auto">
              {JSON.stringify(sessions, null, 2)}
            </pre>
          </div>
          <div>
            <h3 className="font-bold">Records:</h3>
            <pre className="text-xs bg-white p-2 rounded overflow-auto">
              {JSON.stringify(records, null, 2)}
            </pre>
          </div>
        </div>
      </details>
    </div>
  )
}
