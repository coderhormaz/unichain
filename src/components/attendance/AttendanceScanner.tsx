'use client'

import { useState, useRef, useEffect } from 'react'
import QrScanner from 'qr-scanner'
import { CameraIcon, CheckCircleIcon, XCircleIcon, UserIcon } from '@heroicons/react/24/outline'

interface AttendanceRecord {
  id: string
  studentId: string
  studentName: string
  sessionId: string
  sessionTitle: string
  venue: string
  timestamp: Date
  status: 'present' | 'late' | 'absent'
}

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
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const qrScannerRef = useRef<QrScanner | null>(null)

  // Initialize QR Scanner
  const startScanning = async () => {
    if (!videoRef.current) return
    
    try {
      // Check if camera permission is available
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      
      qrScannerRef.current = new QrScanner(
        videoRef.current,
        (result) => handleScanResult(result.data),
        {
          highlightScanRegion: true,
          highlightCodeOutline: true,
          returnDetailedScanResult: true
        }
      )
      
      await qrScannerRef.current.start()
      setIsScanning(true)
      setScanStatus('idle')
      setMessage('Point camera at QR code to mark attendance')
      
      // Stop the test stream
      stream.getTracks().forEach(track => track.stop())
    } catch (error) {
      console.error('Error starting camera:', error)
      setMessage('Camera access denied. Please allow camera permissions.')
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
      markAttendance(sessionData)
      
    } catch (error) {
      console.error('Invalid QR code:', error)
      setScanStatus('error')
      setMessage('Invalid QR code. Please scan a valid attendance QR code.')
    }
  }

  // Mark attendance
  const markAttendance = (session: ScannedSession) => {
    if (!studentInfo.id || !studentInfo.name) {
      setScanStatus('error')
      setMessage('Please fill in your student information first.')
      return
    }

    // Check if already marked
    const existingRecord = attendanceRecords.find(
      record => record.sessionId === session.sessionId && record.studentId === studentInfo.id
    )
    
    if (existingRecord) {
      setScanStatus('error')
      setMessage('Attendance already marked for this session.')
      return
    }

    // Determine attendance status based on timing
    const sessionStart = new Date(session.timestamp)
    const now = new Date()
    const minutesLate = Math.floor((now.getTime() - sessionStart.getTime()) / (1000 * 60))
    
    let status: 'present' | 'late' | 'absent' = 'present'
    if (minutesLate > 10) {
      status = 'late'
    }

    const newRecord: AttendanceRecord = {
      id: `attendance_${Date.now()}`,
      studentId: studentInfo.id,
      studentName: studentInfo.name,
      sessionId: session.sessionId,
      sessionTitle: session.title,
      venue: session.venue,
      timestamp: new Date(),
      status
    }

    setAttendanceRecords([...attendanceRecords, newRecord])
    setScanStatus('success')
    setMessage(`Attendance marked as ${status.toUpperCase()} for ${session.title}`)
    
    // Auto-hide success message after 3 seconds
    setTimeout(() => {
      setScanStatus('idle')
      setMessage('')
    }, 3000)
  }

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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your student ID"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input
              type="text"
              value={studentInfo.name}
              onChange={(e) => setStudentInfo({...studentInfo, name: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your full name"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={studentInfo.email}
              onChange={(e) => setStudentInfo({...studentInfo, email: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          
          {attendanceRecords.length === 0 ? (
            <div className="text-center py-8">
              <UserIcon className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No attendance marked yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {attendanceRecords.slice().reverse().map(record => (
                <div key={record.id} className="p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">{record.sessionTitle}</h4>
                      <p className="text-sm text-gray-600">{record.venue}</p>
                      <p className="text-xs text-gray-500">
                        {record.timestamp.toLocaleTimeString()}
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
              ))}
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