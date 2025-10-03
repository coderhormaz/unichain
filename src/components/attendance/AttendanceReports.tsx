'use client'

import { useState, useEffect } from 'react'
import { ChartBarIcon, CalendarIcon, UserGroupIcon, ClockIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline'
import {
  getAttendanceStats,
  getSessionReports,
  getStudentReports,
  exportToCSV,
  AttendanceStats,
  SessionWithRecords,
  StudentAttendanceReport
} from '@/lib/attendance-service'

export const AttendanceReports = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'sessions' | 'students'>('overview')
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
    endDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0] // tomorrow (to include today)
  })
  
  const [stats, setStats] = useState<AttendanceStats>({
    total_sessions: 0,
    total_records: 0,
    present_count: 0,
    late_count: 0,
    absent_count: 0,
    attendance_rate: 0
  })

  const [sessionReports, setSessionReports] = useState<SessionWithRecords[]>([])
  const [studentReports, setStudentReports] = useState<StudentAttendanceReport[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())

  // Load data based on date range
  useEffect(() => {
    loadData()
  }, [dateRange])

  // Auto-refresh data every 5 seconds to show new scans
  useEffect(() => {
    const interval = setInterval(() => {
      loadData()
    }, 5000) // Refresh every 5 seconds

    return () => clearInterval(interval)
  }, [dateRange])

  const loadData = async () => {
    setLoading(true)
    setError('')
    
    console.log('📊 Loading attendance data...')
    console.log('Date range:', dateRange)
    
    try {
      // Load stats
      console.log('Loading stats...')
      const { data: statsData, error: statsError } = await getAttendanceStats(
        dateRange.startDate,
        dateRange.endDate
      )
      console.log('Stats data:', statsData)
      console.log('Stats error:', statsError)
      if (statsData) setStats(statsData)
      if (statsError) setError('Failed to load stats')

      // Load session reports
      console.log('Loading session reports...')
      const { data: sessionsData, error: sessionsError } = await getSessionReports(
        dateRange.startDate,
        dateRange.endDate
      )
      console.log('Sessions data:', sessionsData)
      console.log('Sessions count:', sessionsData?.length)
      console.log('Sessions error:', sessionsError)
      if (sessionsData) setSessionReports(sessionsData)
      if (sessionsError) setError('Failed to load session reports')

      // Load student reports
      console.log('Loading student reports...')
      const { data: studentsData, error: studentsError } = await getStudentReports(
        dateRange.startDate,
        dateRange.endDate
      )
      console.log('Students data:', studentsData)
      console.log('Students count:', studentsData?.length)
      console.log('Students error:', studentsError)
      if (studentsData) setStudentReports(studentsData)
      if (studentsError) setError('Failed to load student reports')
      
      // Update last refresh time
      setLastUpdate(new Date())
      console.log('✅ Data loaded successfully at', new Date().toLocaleTimeString())
    } catch (err: any) {
      console.error('❌ Error loading data:', err)
      setError('Failed to load data: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
          <div className="flex items-center">
            <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <CalendarIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Sessions</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total_sessions}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
          <div className="flex items-center">
            <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
              <UserGroupIcon className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Present</p>
              <p className="text-2xl font-bold text-gray-900">{stats.present_count}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
          <div className="flex items-center">
            <div className="h-12 w-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <ClockIcon className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Late</p>
              <p className="text-2xl font-bold text-gray-900">{stats.late_count}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
          <div className="flex items-center">
            <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <ChartBarIcon className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Attendance Rate</p>
              <p className="text-2xl font-bold text-gray-900">{stats.attendance_rate}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Chart Placeholder */}
      <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Weekly Attendance Trend</h3>
        <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <ChartBarIcon className="h-12 w-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-500">Chart visualization would go here</p>
            <p className="text-sm text-gray-400">Integration with chart library needed</p>
          </div>
        </div>
      </div>
    </div>
  )

  const renderSessionReports = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Session Reports</h3>
        <button
          onClick={() => {
            const exportData = sessionReports.map(s => ({
              title: s.title,
              venue: s.venue,
              date: new Date(s.start_time).toLocaleDateString(),
              time: new Date(s.start_time).toLocaleTimeString(),
              present: s.present_count || 0,
              late: s.late_count || 0,
              absent: s.absent_count || 0,
              total: s.total_students || 0,
              attendance_rate: s.attendance_rate || 0
            }))
            exportToCSV(exportData, 'session_attendance_report')
          }}
          disabled={loading || sessionReports.length === 0}
          className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
        >
          <ArrowDownTrayIcon className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-gray-500">Loading session reports...</p>
        </div>
      ) : sessionReports.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500">No sessions found for the selected date range</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Session
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Venue
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Attendance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rate
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sessionReports.map((session) => (
                <tr key={session.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{session.title}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{new Date(session.start_time).toLocaleDateString()}</div>
                    <div className="text-sm text-gray-500">{new Date(session.start_time).toLocaleTimeString()}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {session.venue}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      <span className="text-green-600">{session.present_count || 0}</span> / 
                      <span className="text-yellow-600"> {session.late_count || 0}</span> / 
                      <span className="text-red-600"> {session.absent_count || 0}</span>
                    </div>
                    <div className="text-xs text-gray-500">P / L / A</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      (session.attendance_rate || 0) >= 95 ? 'bg-green-100 text-green-800' :
                      (session.attendance_rate || 0) >= 85 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {session.attendance_rate || 0}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  )

  const renderStudentReports = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Student Reports</h3>
        <button
          onClick={() => {
            const exportData = studentReports.map(s => ({
              student_id: s.student_id,
              student_name: s.student_name,
              email: s.student_email || 'N/A',
              total_sessions: s.total_sessions,
              present: s.attended,
              late: s.late,
              absent: s.absent,
              attendance_rate: s.attendance_rate
            }))
            exportToCSV(exportData, 'student_attendance_report')
          }}
          disabled={loading || studentReports.length === 0}
          className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
        >
          <ArrowDownTrayIcon className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-gray-500">Loading student reports...</p>
        </div>
      ) : studentReports.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500">No student records found for the selected date range</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sessions
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Attendance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rate
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {studentReports.map((student) => (
                <tr key={student.student_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{student.student_name}</div>
                    <div className="text-sm text-gray-500">{student.student_id}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.student_email || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.total_sessions}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      <span className="text-green-600">{student.attended}</span> / 
                      <span className="text-yellow-600"> {student.late}</span> / 
                      <span className="text-red-600"> {student.absent}</span>
                    </div>
                    <div className="text-xs text-gray-500">P / L / A</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      student.attendance_rate >= 95 ? 'bg-green-100 text-green-800' :
                      student.attendance_rate >= 85 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {student.attendance_rate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Header with Date Range */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Attendance Reports</h2>
          <div className="flex items-center space-x-2 mt-1">
            <div className="flex items-center">
              <div className={`h-2 w-2 rounded-full mr-2 ${loading ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`}></div>
              <span className="text-xs text-gray-500">
                {loading ? 'Updating...' : `Last updated: ${lastUpdate.toLocaleTimeString()}`}
              </span>
            </div>
            <button
              onClick={loadData}
              disabled={loading}
              className="text-xs text-blue-600 hover:text-blue-800 disabled:text-gray-400 underline"
            >
              Refresh Now
            </button>
            <span className="text-xs text-gray-400">• Auto-refresh: 5s</span>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">From:</label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
              className="px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">To:</label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
              className="px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
            />
          </div>
          <button
            onClick={() => {
              const today = new Date()
              const tomorrow = new Date(today)
              tomorrow.setDate(tomorrow.getDate() + 1)
              setDateRange({
                startDate: today.toISOString().split('T')[0],
                endDate: tomorrow.toISOString().split('T')[0]
              })
            }}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Today Only
          </button>
          <button
            onClick={() => {
              setDateRange({
                startDate: '',
                endDate: ''
              })
            }}
            className="px-3 py-1 bg-gray-600 hover:bg-gray-700 text-white text-sm rounded focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            View All Time
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Overview', icon: ChartBarIcon },
            { id: 'sessions', name: 'Sessions', icon: CalendarIcon },
            { id: 'students', name: 'Students', icon: UserGroupIcon }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-5 w-5" />
              <span>{tab.name}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'sessions' && renderSessionReports()}
      {activeTab === 'students' && renderStudentReports()}
    </div>
  )
}