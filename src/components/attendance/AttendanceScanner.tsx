'use client'

import { useState, useRef, useEffect } from 'react'
import QrScanner from 'qr-scanner'
import { CameraIcon, CheckCircleIcon, XCircleIcon, UserIcon } from '@heroicons/react/24/outline'
import {
  markAttendance,
  checkAttendanceExists,
  getSessionById,
  getAttendanceByStudent,
  AttendanceRecord
} from '@/lib/attendance-service'

interface ScannedSession {
  sessionId: string
  type: string
  title: string
  venue: string
  validUntil: string
  timestamp: string
}

export const AttendanceScanner = () => {
  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState<string>('')
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([])
  const [currentSession, setCurrentSession] = useState<ScannedSession | null>(null)
  const [studentInfo, setStudentInfo] = useState({
    id: '',
    name: '',
    email: ''
  })
  const [scanStatus, setScanStatus] = useState<'idle' | 'success' | 'error' | 'expired'>('idle')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const qrScannerRef = useRef<QrScanner | null>(null)

  // Initialize QR Scanner
  const startScanning = async () => {
    if (!videoRef.current) return
    
    try {
      qrScannerRef.current = new QrScanner(
        videoRef.current,
        (result) => handleScanResult(result.data),
        {
          highlightScanRegion: true,
          highlightCodeOutline: true,
          returnDetailedScanResult: true,
          preferredCamera: 'environment'
        }
      )
      
      await qrScannerRef.current.start()
      setIsScanning(true)
      setScanStatus('idle')
      setMessage('Point camera at QR code to mark attendance')
    } catch (error) {
      console.error('Error starting camera:', error)
      setMessage('Camera access denied. Please allow camera permissions and reload the page.')
      setScanStatus('error')
    }
  }

  const stopScanning = () => {
    if (qrScannerRef.current) {
      qrScannerRef.current.stop()
      qrScannerRef.current.destroy()
      qrScannerRef.current = null
    }
    setIsScanning(false)
    setScanStatus('idle')
    setMessage('')
  }

  // Handle QR scan result
  const handleScanResult = (data: string) => {
    try {
      const sessionData: ScannedSession = JSON.parse(data)
      setCurrentSession(sessionData)
      setScanResult(data)
      
      // Validate session timing
      const validUntil = new Date(sessionData.validUntil)
      const now = new Date()
      
      if (now > validUntil) {
        setScanStatus('expired')
        setMessage('This QR code has expired. Please get a new one.')
        return
      }
      
      // Mark attendance
      markStudentAttendance(sessionData)
      
    } catch (error) {
      console.error('Invalid QR code:', error)
      setScanStatus('error')
      setMessage('Invalid QR code. Please scan a valid attendance QR code.')
    }
  }

  // Mark attendance
  const markStudentAttendance = async (session: ScannedSession) => {
    if (!studentInfo.id || !studentInfo.name) {
      setScanStatus('error')
      setMessage('Please fill in your student information first.')
      return
    }

    setLoading(true)

    try {
      // Check if already marked
      const { exists } = await checkAttendanceExists(session.sessionId, studentInfo.id)
      
      if (exists) {
        setScanStatus('error')
        setMessage('Attendance already marked for this session.')
        setLoading(false)
        return
      }

      // Get session details to determine timing
      const { data: sessionData } = await getSessionById(session.sessionId)
      
      if (!sessionData) {
        setScanStatus('error')
        setMessage('Session not found.')
        setLoading(false)
        return
      }

      // Determine attendance status based on timing
      const sessionStart = new Date(sessionData.start_time)
      const now = new Date()
      const minutesLate = Math.floor((now.getTime() - sessionStart.getTime()) / (1000 * 60))
      
      let status: 'present' | 'late' | 'absent' = 'present'
      if (minutesLate > 10) {
        status = 'late'
      }

      const { data: newRecord, error } = await markAttendance(session.sessionId, {
        student_id: studentInfo.id,
        student_name: studentInfo.name,
        student_email: studentInfo.email || undefined,
        status
      })

      if (error) {
        setScanStatus('error')
        setMessage('Failed to mark attendance: ' + error.message)
        setLoading(false)
        return
      }

      if (newRecord) {
        // Reload attendance records for this student
        loadStudentAttendance()
        setScanStatus('success')
        setMessage(`Attendance marked as ${status.toUpperCase()} for ${session.title}`)
        
        // Auto-hide success message after 3 seconds
        setTimeout(() => {
          setScanStatus('idle')
          setMessage('')
        }, 3000)
      }
    } catch (err: any) {
      setScanStatus('error')
      setMessage('Failed to mark attendance: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // Load student's attendance records
  const loadStudentAttendance = async () => {
    if (!studentInfo.id) return
    
    const { data } = await getAttendanceByStudent(studentInfo.id)
    if (data) {
      // Filter today's records
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const todayRecords = data.filter(record => {
        const recordDate = new Date(record.marked_at)
        recordDate.setHours(0, 0, 0, 0)
        return recordDate.getTime() === today.getTime()
      })
      setAttendanceRecords(todayRecords)
    }
  }

  // Load attendance when student ID changes
  useEffect(() => {
    if (studentInfo.id) {
      loadStudentAttendance()
    }
  }, [studentInfo.id])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (qrScannerRef.current) {
        qrScannerRef.current.stop()
        qrScannerRef.current.destroy()
      }
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* Student Information */}
      <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Student Information</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Student ID</label>
            <input
              type="text"
              value={studentInfo.id}
              onChange={(e) => setStudentInfo({...studentInfo, id: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
              placeholder="Enter your student ID"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input
              type="text"
              value={studentInfo.name}
              onChange={(e) => setStudentInfo({...studentInfo, name: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
              placeholder="Enter your full name"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={studentInfo.email}
              onChange={(e) => setStudentInfo({...studentInfo, email: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
              placeholder="Enter your email"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Scanner */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">QR Code Scanner</h3>
            
            {!isScanning ? (
              <div className="space-y-4">
                <div className="w-64 h-64 mx-auto bg-gray-100 rounded-lg flex items-center justify-center">
                  <CameraIcon className="h-16 w-16 text-gray-400" />
                </div>
                
                <button
                  onClick={startScanning}
                  disabled={!studentInfo.id || !studentInfo.name}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg transition-colors flex items-center space-x-2 mx-auto"
                >
                  <CameraIcon className="h-5 w-5" />
                  <span>Start Scanning</span>
                </button>
                
                {!studentInfo.id || !studentInfo.name ? (
                  <p className="text-sm text-red-600">Please fill in student information first</p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <video
                    ref={videoRef}
                    className="w-64 h-64 mx-auto bg-black rounded-lg object-cover"
                    playsInline
                  />
                  
                  {/* Scan overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-48 border-2 border-blue-500 border-dashed rounded-lg"></div>
                  </div>
                </div>
                
                <button
                  onClick={stopScanning}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors"
                >
                  Stop Scanning
                </button>
              </div>
            )}
            
            {/* Status Messages */}
            {message && (
              <div className={`mt-4 p-3 rounded-lg flex items-center space-x-2 ${
                scanStatus === 'success' ? 'bg-green-100 text-green-800' :
                scanStatus === 'error' || scanStatus === 'expired' ? 'bg-red-100 text-red-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {scanStatus === 'success' && <CheckCircleIcon className="h-5 w-5" />}
                {(scanStatus === 'error' || scanStatus === 'expired') && <XCircleIcon className="h-5 w-5" />}
                <span className="text-sm">{message}</span>
              </div>
            )}
          </div>
        </div>

        {/* Attendance History */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Today's Attendance</h3>
          
          {loading && attendanceRecords.length === 0 ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : attendanceRecords.length === 0 ? (
            <div className="text-center py-8">
              <UserIcon className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No attendance marked yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {attendanceRecords.slice().reverse().map(record => {
                const sessionInfo = (record as any).attendance_sessions
                return (
                  <div key={record.id} className="p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {sessionInfo ? sessionInfo.title : 'Session'}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {sessionInfo ? sessionInfo.venue : ''}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(record.marked_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        record.status === 'present' ? 'bg-green-100 text-green-800' :
                        record.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Current Session Info */}
      {currentSession && (
        <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">Last Scanned Session</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-blue-800">Title:</span>
              <p className="text-blue-700">{currentSession.title}</p>
            </div>
            <div>
              <span className="font-medium text-blue-800">Venue:</span>
              <p className="text-blue-700">{currentSession.venue}</p>
            </div>
            <div>
              <span className="font-medium text-blue-800">Type:</span>
              <p className="text-blue-700 capitalize">{currentSession.type}</p>
            </div>
            <div>
              <span className="font-medium text-blue-800">Valid Until:</span>
              <p className="text-blue-700">{new Date(currentSession.validUntil).toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}