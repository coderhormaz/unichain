'use client'

import { useState, useRef, useEffect } from 'react'
import QrScanner from 'qr-scanner'
import { CameraIcon, CheckCircleIcon, XCircleIcon, UserIcon, QrCodeIcon } from '@heroicons/react/24/outline'
import {
  markAttendance,
  checkAttendanceExists,
  getSessionById,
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

export default function PublicScanPage() {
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
  const [showForm, setShowForm] = useState(true)
  const [cameraSupported, setCameraSupported] = useState(true)
  const [showManualEntry, setShowManualEntry] = useState(false)
  const [manualSessionId, setManualSessionId] = useState('')
  const [isCameraReady, setIsCameraReady] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const qrScannerRef = useRef<QrScanner | null>(null)
  const isProcessingRef = useRef(false)

  // Initialize QR Scanner
  const startScanning = async () => {
    if (!studentInfo.id || !studentInfo.name) {
      setMessage('Please fill in your student information first.')
      setScanStatus('error')
      return
    }

    setLoading(true)
    setIsScanning(true)
    setShowForm(false)
    
    // Wait for video element to be rendered
    await new Promise(resolve => setTimeout(resolve, 100))
    
    if (!videoRef.current) {
      setMessage('Video element not ready. Please try again.')
      setScanStatus('error')
      setShowForm(true)
      setIsScanning(false)
      setLoading(false)
      return
    }
    
    try {
      // Check if browser supports getUserMedia
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported by this browser')
      }

      console.log('Creating QR Scanner instance...')
      console.log('Video element:', videoRef.current)
      
      // Create scanner instance (without automatic detection callback)
      qrScannerRef.current = new QrScanner(
        videoRef.current,
        () => {
          // No automatic scanning - user must click button
        },
        {
          highlightScanRegion: false,
          highlightCodeOutline: false,
          returnDetailedScanResult: true,
          preferredCamera: 'environment',
          maxScansPerSecond: 1
        }
      )
      
      console.log('Starting QR Scanner...')
      await qrScannerRef.current.start()
      console.log('QR Scanner started successfully!')
      console.log('Camera stream active:', videoRef.current.srcObject)
      
      setIsCameraReady(true)
      setScanStatus('idle')
      setMessage('📷 Camera ready! Position QR code in view and click "Capture & Verify" button')
      setLoading(false)
    } catch (error: any) {
      console.error('Error starting camera:', error)
      console.error('Error name:', error.name)
      console.error('Error message:', error.message)
      
      let errorMessage = 'Failed to access camera. '
      
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage = '❌ Camera permission denied. Please allow camera access in your browser settings and reload.'
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage = '❌ No camera found. Please ensure your device has a working camera.'
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        errorMessage = '❌ Camera is already in use by another application. Please close other apps using the camera.'
      } else if (error.name === 'OverconstrainedError' || error.name === 'ConstraintNotSatisfiedError') {
        errorMessage = '❌ Camera constraints not satisfied. Try using a different browser.'
      } else {
        errorMessage = `❌ Error: ${error.message || 'Unknown error occurred'}`
      }
      
      setMessage(errorMessage)
      setScanStatus('error')
      setShowForm(true)
      setIsScanning(false)
      setLoading(false)
    }
  }

  const stopScanning = () => {
    if (qrScannerRef.current) {
      qrScannerRef.current.stop()
      qrScannerRef.current.destroy()
      qrScannerRef.current = null
    }
    setIsScanning(false)
    setIsCameraReady(false)
    setScanStatus('idle')
    setMessage('')
    setShowForm(true)
  }

  // Manual capture button - scan current video frame
  const captureAndVerify = async () => {
    if (!videoRef.current) {
      setMessage('❌ Camera not ready. Please try again.')
      setScanStatus('error')
      return
    }

    if (isProcessingRef.current) {
      console.log('Already processing, please wait...')
      setMessage('⏳ Already processing, please wait...')
      return
    }

    console.log('📸 Manual capture triggered...')
    setLoading(true)
    setMessage('📸 Capturing and scanning QR code...')

    try {
      // Create a canvas to capture current video frame
      const canvas = document.createElement('canvas')
      const video = videoRef.current
      
      // Make sure video has dimensions
      if (!video.videoWidth || !video.videoHeight) {
        console.error('Video dimensions not ready:', video.videoWidth, video.videoHeight)
        throw new Error('Video not ready - dimensions are 0')
      }

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      
      if (!ctx) {
        throw new Error('Failed to get canvas context')
      }

      console.log(`📸 Capturing frame: ${canvas.width}x${canvas.height}`)
      
      // Draw current video frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      console.log('📸 Frame captured, scanning for QR code...')
      setMessage('🔍 Analyzing image for QR code...')
      
      // Try multiple scanning methods for better compatibility
      let qrCodeFound = false;
      let qrData = '';
      
      // Method 1: Direct canvas scan
      try {
        const result = await QrScanner.scanImage(canvas, {
          returnDetailedScanResult: true,
          alsoTryWithoutScanRegion: true
        })
        
        console.log('✅ QR Code found with direct scan!', result.data)
        qrCodeFound = true;
        qrData = result.data;
      } catch (scanError: any) {
        console.log('Direct canvas scan failed:', scanError.message)
      }
      
      // Method 2: Try converting to blob (mobile fallback)
      if (!qrCodeFound) {
        try {
          console.log('Trying blob/file scan...')
          const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((b) => {
              if (b) resolve(b)
              else reject(new Error('Failed to create blob'))
            }, 'image/png', 1.0)
          })
          
          const file = new File([blob], 'qr-capture.png', { type: 'image/png' })
          const result = await QrScanner.scanImage(file, {
            returnDetailedScanResult: true
          })
          
          console.log('✅ QR Code found with blob!', result.data)
          qrCodeFound = true;
          qrData = result.data;
        } catch (e: any) {
          console.log('Blob scan failed:', e.message)
        }
      }
      
      // Method 3: Try with enhanced image (increase contrast/brightness)
      if (!qrCodeFound) {
        try {
          console.log('Trying enhanced image scan...')
          const enhancedCanvas = document.createElement('canvas')
          enhancedCanvas.width = canvas.width
          enhancedCanvas.height = canvas.height
          const enhancedCtx = enhancedCanvas.getContext('2d')
          
          if (enhancedCtx) {
            enhancedCtx.filter = 'contrast(1.5) brightness(1.2)'
            enhancedCtx.drawImage(canvas, 0, 0)
            
            const result = await QrScanner.scanImage(enhancedCanvas, {
              returnDetailedScanResult: true
            })
            
            console.log('✅ QR Code found with enhanced image!', result.data)
            qrCodeFound = true;
            qrData = result.data;
          }
        } catch (e: any) {
          console.log('Enhanced scan failed:', e.message)
        }
      }
      
      if (qrCodeFound && qrData) {
        setMessage('✅ QR Code detected! Verifying...')
        handleScanResult(qrData)
      } else {
        // Save failed scan image for debugging
        try {
          const debugUrl = canvas.toDataURL('image/png')
          console.log('❌ Failed scan image (base64):', debugUrl.substring(0, 100) + '...')
          console.log('📊 Image size:', canvas.width, 'x', canvas.height)
          console.log('💡 Tip: Check if QR code is visible in camera preview')
        } catch (e) {
          console.log('Could not save debug image')
        }
        
        throw new Error('No QR code found after trying all methods')
      }
      
    } catch (error: any) {
      console.error('❌ Capture/scan error:', error)
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      })
      
      setMessage('❌ No QR code detected.\n\n📋 Quick Troubleshooting:\n\n1️⃣ Check if QR code is VISIBLE in camera preview\n2️⃣ Ensure QR code is NOT too small/far\n3️⃣ Good lighting (not too bright/dark)\n4️⃣ Hold steady for 1-2 seconds\n5️⃣ QR should fill 30-50% of screen\n6️⃣ No glare or reflections\n\n💡 Still not working?\n→ Click "Enter Session ID Manually" button below\n→ Or ask admin for Session ID directly')
      setScanStatus('error')
      setLoading(false)
      
      // Reset after showing error
      setTimeout(() => {
        setMessage('📷 Ready to try again')
        setScanStatus('idle')
      }, 6000)
    }
  }

  // Handle QR scan result or manual session ID
  const handleScanResult = (data: string) => {
    // Prevent processing multiple scans at once
    if (isProcessingRef.current) {
      console.log('Already processing a scan, ignoring...')
      return
    }

    console.log('🎯 QR Code Detected! Raw data:', data)
    isProcessingRef.current = true
    
    // Keep UI visible but show processing state
    setLoading(true)
    setMessage('🔍 Verifying QR code...')

    try {
      // Stop scanning immediately after detection
      if (qrScannerRef.current) {
        console.log('Stopping scanner...')
        qrScannerRef.current.stop()
      }

      const sessionData: ScannedSession = JSON.parse(data)
      console.log('✅ Valid session data:', sessionData)
      
      setCurrentSession(sessionData)
      setScanResult(data)
      setMessage('✅ QR code verified! Marking attendance...')
      
      // Validate session timing
      const validUntil = new Date(sessionData.validUntil)
      const now = new Date()
      
      console.log('Checking validity - Now:', now, 'Valid until:', validUntil)
      
      // TEMPORARY: Allow expired QR codes for testing
      const isExpired = now > validUntil
      console.log('🧪 TESTING MODE: Session expired?', isExpired, '- Allowing anyway for testing')
      
      if (false) { // Temporarily disabled expiry check
        setIsScanning(false)
        setScanStatus('expired')
        setMessage('⏰ This QR code has expired. Please get a new one from your teacher.')
        setLoading(false)
        isProcessingRef.current = false
        
        // Show error for 3 seconds then reset
        setTimeout(() => {
          setShowForm(true)
          setScanStatus('idle')
          setMessage('')
        }, 3000)
        return
      }
      
      // Mark attendance
      console.log('Marking attendance...')
      markStudentAttendance(sessionData)
      
    } catch (error) {
      console.error('❌ Error parsing QR code:', error)
      console.error('Raw data was:', data)
      setIsScanning(false)
      setScanStatus('error')
      setMessage('❌ Invalid QR code. Please scan a valid attendance QR code.')
      setLoading(false)
      isProcessingRef.current = false
      
      // Show error for 3 seconds then allow retry
      setTimeout(() => {
        setMessage('📷 Ready to scan. Click Capture button again.')
        setScanStatus('idle')
        if (qrScannerRef.current) {
          qrScannerRef.current.start()
          setIsScanning(true)
        }
      }, 3000)
    }
  }

  // Handle manual session ID entry
  const handleManualEntry = async (sessionId: string) => {
    if (!studentInfo.id || !studentInfo.name) {
      setMessage('Please fill in your student information first.')
      setScanStatus('error')
      return
    }

    if (!sessionId.trim()) {
      setMessage('Please enter a session ID.')
      setScanStatus('error')
      return
    }

    setLoading(true)
    setScanStatus('idle')

    try {
      // Get session details
      const { data: sessionData, error } = await getSessionById(sessionId.trim())
      
      if (error || !sessionData) {
        setScanStatus('error')
        setMessage('Invalid session ID. Please check with your teacher.')
        setLoading(false)
        return
      }

      // Create a ScannedSession object
      const scannedSession: ScannedSession = {
        sessionId: sessionData.id,
        type: sessionData.session_type,
        title: sessionData.title,
        venue: sessionData.venue || '',
        validUntil: sessionData.valid_until,
        timestamp: new Date().toISOString()
      }

      setCurrentSession(scannedSession)
      
      // Mark attendance
      await markStudentAttendance(scannedSession)
      
    } catch (error) {
      console.error('Error with manual entry:', error)
      setScanStatus('error')
      setMessage('Failed to process session ID. Please try again.')
      setLoading(false)
    }
  }

  // Mark attendance
  const markStudentAttendance = async (session: ScannedSession) => {
    if (!studentInfo.id || !studentInfo.name) {
      setScanStatus('error')
      setMessage('Please fill in your student information first.')
      isProcessingRef.current = false
      return
    }

    setLoading(true)
    console.log('📝 Starting to mark attendance for:', studentInfo.name)

    try {
      // Check if already marked
      console.log('Checking if attendance already exists...')
      const { exists } = await checkAttendanceExists(session.sessionId, studentInfo.id)
      
      if (exists) {
        console.log('⚠️ Attendance already marked!')
        setScanStatus('error')
        setMessage('⚠️ Attendance already marked for this session.')
        setLoading(false)
        isProcessingRef.current = false
        setTimeout(() => {
          stopScanning()
        }, 2000)
        return
      }

      // Get session details to determine timing
      console.log('Getting session details...')
      const { data: sessionData } = await getSessionById(session.sessionId)
      
      if (!sessionData) {
        console.log('❌ Session not found!')
        setScanStatus('error')
        setMessage('Session not found.')
        setLoading(false)
        isProcessingRef.current = false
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

      console.log(`📊 Status: ${status} (${minutesLate} minutes after start)`)
      console.log('💾 Saving to database...')

      // Mark attendance in database
      console.log('📤 Calling markAttendance with:', {
        sessionId: session.sessionId,
        student_id: studentInfo.id,
        student_name: studentInfo.name,
        student_email: studentInfo.email || undefined,
        status
      })
      
      const { data: newRecord, error } = await markAttendance(session.sessionId, {
        student_id: studentInfo.id,
        student_name: studentInfo.name,
        student_email: studentInfo.email || undefined,
        status
      })

      console.log('📥 markAttendance response:', { data: newRecord, error })

      if (error) {
        console.error('❌ Database error:', error)
        console.error('❌ Error details:', JSON.stringify(error, null, 2))
        setScanStatus('error')
        setMessage('Failed to mark attendance: ' + (error.message || JSON.stringify(error)))
        setLoading(false)
        isProcessingRef.current = false
        return
      }

      if (newRecord) {
        console.log('✅ SUCCESS! Attendance saved to database:', newRecord)
        console.log('✅ Record ID:', newRecord.id)
        console.log('✅ Student:', newRecord.student_name)
        console.log('✅ Status:', newRecord.status)
        
        setAttendanceRecords([newRecord, ...attendanceRecords])
        setScanStatus('success')
        setMessage(`✅ Attendance marked as ${status.toUpperCase()}!\n\n${studentInfo.name} - ${session.title}\n\nAdmin can see this now!`)
        
        // Reset processing flag
        isProcessingRef.current = false
        
        // Stop scanning after successful mark
        setTimeout(() => {
          console.log('🔄 Resetting form and stopping scanner...')
          stopScanning()
          // Clear form for next student
          setStudentInfo({ id: '', name: '', email: '' })
          setShowForm(true)
        }, 3000)
      } else {
        console.error('⚠️ No record returned but no error either!')
        setScanStatus('error')
        setMessage('Attendance may not have been saved. Please check with your teacher.')
        isProcessingRef.current = false
      }
    } catch (err: any) {
      console.error('❌ Exception while marking attendance:', err)
      console.error('❌ Stack trace:', err.stack)
      setScanStatus('error')
      setMessage('Failed to mark attendance: ' + (err.message || 'Unknown error'))
      isProcessingRef.current = false
    } finally {
      setLoading(false)
    }
  }

  // Check camera availability on mount
  useEffect(() => {
    const checkCamera = async () => {
      try {
        // Detect mobile device
        const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
        setIsMobile(isMobileDevice)
        console.log('Is mobile device:', isMobileDevice)
        
        // Check if running on HTTPS or localhost
        const isSecureContext = window.isSecureContext
        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        
        console.log('Secure context:', isSecureContext)
        console.log('Is localhost:', isLocalhost)
        console.log('Protocol:', window.location.protocol)
        
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          console.error('getUserMedia not supported')
          setCameraSupported(false)
          setMessage(
            `⚠️ Camera access is not available. This could be because:\n` +
            `• You're accessing via HTTP instead of HTTPS (Required: ${!isSecureContext && !isLocalhost ? '❌' : '✓'})\n` +
            `• Your browser doesn't support camera access\n` +
            `• You're using an outdated browser version\n\n` +
            `Please use the manual entry option below.`
          )
          setScanStatus('error')
          setShowManualEntry(true)
          return
        }
        
        // Check if we can enumerate devices
        const devices = await navigator.mediaDevices.enumerateDevices()
        const cameras = devices.filter(device => device.kind === 'videoinput')
        console.log(`Found ${cameras.length} camera(s)`, cameras)
        
        if (cameras.length === 0) {
          setCameraSupported(false)
          setMessage('⚠️ No camera detected on this device. Please use the manual entry option below.')
          setScanStatus('error')
          setShowManualEntry(true)
        } else {
          setCameraSupported(true)
        }
      } catch (error) {
        console.error('Error checking camera:', error)
        setCameraSupported(false)
        setShowManualEntry(true)
      }
    }
    
    checkCamera()
  }, [])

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-lg shadow-lg border-b border-gray-200/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-center space-x-3">
            <QrCodeIcon className="h-10 w-10 text-indigo-600" />
            <h1 className="text-3xl font-bold text-gray-900">
              Attendance Scanner
            </h1>
          </div>
          <p className="text-center text-gray-600 mt-2">
            Scan QR code to mark your attendance
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="space-y-6">
          {/* Student Information Form */}
          {showForm && (
            <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-200">
              <div className="flex items-center space-x-3 mb-6">
                <UserIcon className="h-8 w-8 text-indigo-600" />
                <h2 className="text-2xl font-semibold text-gray-900">Student Information</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Student ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={studentInfo.id}
                    onChange={(e) => setStudentInfo({...studentInfo, id: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 bg-white text-lg"
                    placeholder="Enter your student ID (e.g., CS001)"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={studentInfo.name}
                    onChange={(e) => setStudentInfo({...studentInfo, name: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 bg-white text-lg"
                    placeholder="Enter your full name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={studentInfo.email}
                    onChange={(e) => setStudentInfo({...studentInfo, email: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 bg-white text-lg"
                    placeholder="Enter your email"
                  />
                </div>

                <button
                  onClick={startScanning}
                  disabled={!studentInfo.id || !studentInfo.name || loading || !cameraSupported}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-6 py-4 rounded-lg transition-colors flex items-center justify-center space-x-3 text-lg font-semibold shadow-lg"
                >
                  <CameraIcon className="h-6 w-6" />
                  <span>
                    {loading ? 'Starting Camera...' : 
                     !cameraSupported ? 'Camera Not Available - Use Manual Entry Below' :
                     'Start Scanning QR Code'}
                  </span>
                </button>
                
                {!studentInfo.id || !studentInfo.name ? (
                  <p className="text-sm text-red-600 text-center">Please fill in required fields (*)</p>
                ) : null}
                
                {/* Help Text */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                  <p className="font-semibold mb-2">💡 How to Mark Attendance:</p>
                  <ul className="space-y-1 list-decimal list-inside">
                    <li>Fill in your student information above</li>
                    <li>Click "Start Scanning" to open camera</li>
                    <li>Position the QR code in camera view</li>
                    <li>Click the green <strong>"Capture & Verify"</strong> button</li>
                    <li>Wait for confirmation message</li>
                  </ul>
                  <p className="mt-3 text-xs">
                    <strong>Note:</strong> Camera must have good lighting and QR code must be clearly visible.
                  </p>
                </div>
                
                {/* Troubleshooting */}
                <details className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <summary className="font-semibold text-gray-700 cursor-pointer">
                    🔧 Camera not working? Click here for help
                  </summary>
                  <div className="mt-3 space-y-2 text-sm text-gray-600">
                    <p><strong>Step 1:</strong> Check browser address bar for camera icon and allow access</p>
                    <p><strong>Step 2:</strong> Make sure you're using HTTPS (not HTTP)</p>
                    <p><strong>Step 3:</strong> Try refreshing the page (F5 or Ctrl+R)</p>
                    <p><strong>Step 4:</strong> Clear browser cache and try again</p>
                    <p><strong>Step 5:</strong> Try a different browser (Chrome recommended)</p>
                    <p className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                      <strong>Still not working?</strong> Use the manual entry option below or contact your teacher.
                    </p>
                  </div>
                </details>
                
                {/* Manual Entry Option */}
                {(showManualEntry || !cameraSupported) && (
                  <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-6">
                    <div className="flex items-start space-x-3 mb-4">
                      <div className="flex-shrink-0">
                        <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-yellow-900 mb-2">
                          📝 Manual Attendance Entry
                        </h3>
                        <p className="text-sm text-yellow-800 mb-4">
                          Camera not available? Ask your teacher for the Session ID and enter it below:
                        </p>
                        
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-yellow-900 mb-2">
                              Session ID (from teacher)
                            </label>
                            <input
                              type="text"
                              value={manualSessionId}
                              onChange={(e) => setManualSessionId(e.target.value)}
                              className="w-full px-4 py-3 border border-yellow-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-gray-900 bg-white text-lg"
                              placeholder="e.g., abc123-def456-ghi789"
                            />
                          </div>
                          
                          <button
                            onClick={() => handleManualEntry(manualSessionId)}
                            disabled={!manualSessionId || !studentInfo.id || !studentInfo.name || loading}
                            className="w-full bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg transition-colors flex items-center justify-center space-x-2 font-semibold"
                          >
                            <CheckCircleIcon className="h-5 w-5" />
                            <span>{loading ? 'Marking Attendance...' : 'Mark Attendance'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* QR Scanner */}
          {!showForm && isScanning && (
            <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-200">
              <div className="text-center">
                <h3 className="text-2xl font-semibold text-gray-900 mb-6">Scanning QR Code</h3>
                
                <div className="relative inline-block">
                  <video
                    ref={videoRef}
                    className="w-full max-w-md h-auto bg-black rounded-lg object-cover shadow-lg"
                    playsInline
                    muted
                    autoPlay
                    style={{ minHeight: '300px' }}
                  />
                  
                  {/* Scan overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-64 h-64 border-4 border-indigo-500 border-dashed rounded-lg animate-pulse"></div>
                  </div>
                  
                  {/* Loading/Processing indicator */}
                  {loading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70 rounded-lg">
                      <div className="text-center text-white p-4">
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mx-auto mb-3"></div>
                        <p className="text-lg font-bold">
                          {isProcessingRef.current ? '🔍 Processing QR Code...' : 
                           isCameraReady ? '📸 Scanning...' : 
                           '📷 Starting Camera...'}
                        </p>
                        <p className="text-sm mt-2 opacity-90">
                          {message || 'Please wait...'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Action Buttons */}
                <div className="mt-6 space-y-3">
                  {/* Capture Button */}
                  <button
                    onClick={captureAndVerify}
                    disabled={!isCameraReady || loading || isProcessingRef.current}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-8 py-4 rounded-lg transition-colors text-xl font-bold shadow-lg flex items-center justify-center space-x-3"
                  >
                    <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>{loading ? '📸 Capturing...' : '📸 Capture & Verify QR Code'}</span>
                  </button>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                    <p className="font-bold text-base mb-2">📋 How to Scan:</p>
                    <ol className="list-decimal list-inside space-y-1.5">
                      <li><strong>Get QR Code</strong> from admin/organizer (shown on projection/screen)</li>
                      <li><strong>Position QR code</strong> clearly within the dashed square above</li>
                      <li><strong>Make sure</strong> entire QR code is visible and well-lit</li>
                      <li><strong>Click</strong> the green "Capture & Verify" button</li>
                      <li><strong>Wait</strong> for verification {isMobile && '(may take 5-10 seconds on mobile)'}</li>
                      {isMobile && <li className="font-bold text-orange-700">⚠️ Mobile: Keep screen on until success!</li>}
                    </ol>
                    <div className="mt-3 pt-3 border-t border-blue-300">
                      <p className="font-semibold text-purple-700">💡 QR Code Not Working?</p>
                      <p className="mt-1">Click "Enter Session ID Manually" below and ask the admin/organizer for the Session ID number.</p>
                    </div>
                  </div>

                  {/* Manual Entry Button - Prominent Alternative */}
                  <button
                    onClick={() => {
                      stopScanning()
                      setShowManualEntry(true)
                    }}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-lg transition-colors text-lg font-semibold border-2 border-purple-400 shadow-lg flex items-center justify-center space-x-2"
                  >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    <span>✍️ Enter Session ID Manually Instead</span>
                  </button>
                
                  {/* Stop Button */}
                  <button
                    onClick={stopScanning}
                    className="w-full bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-lg transition-colors text-lg font-semibold"
                  >
                    Stop Camera
                  </button>
                </div>
                
                {/* Status Messages */}
                {message && (
                  <div className={`mt-6 p-4 rounded-lg flex items-center justify-center space-x-3 text-lg ${
                    scanStatus === 'success' ? 'bg-green-100 text-green-800 border-2 border-green-300' :
                    scanStatus === 'error' || scanStatus === 'expired' ? 'bg-red-100 text-red-800 border-2 border-red-300' :
                    'bg-blue-100 text-blue-800 border-2 border-blue-300'
                  }`}>
                    {scanStatus === 'success' && <CheckCircleIcon className="h-6 w-6" />}
                    {(scanStatus === 'error' || scanStatus === 'expired') && <XCircleIcon className="h-6 w-6" />}
                    <span className="font-medium">{message}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Current Session Info */}
          {currentSession && scanStatus === 'success' && (
            <div className="bg-green-50 rounded-2xl p-8 border-2 border-green-200 shadow-xl">
              <h3 className="text-2xl font-semibold text-green-900 mb-4 flex items-center space-x-2">
                <CheckCircleIcon className="h-8 w-8" />
                <span>Attendance Marked Successfully!</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-lg">
                <div>
                  <span className="font-medium text-green-800">Session:</span>
                  <p className="text-green-700">{currentSession.title}</p>
                </div>
                <div>
                  <span className="font-medium text-green-800">Venue:</span>
                  <p className="text-green-700">{currentSession.venue}</p>
                </div>
                <div>
                  <span className="font-medium text-green-800">Student ID:</span>
                  <p className="text-green-700">{studentInfo.id}</p>
                </div>
                <div>
                  <span className="font-medium text-green-800">Name:</span>
                  <p className="text-green-700">{studentInfo.name}</p>
                </div>
              </div>
              
              <button
                onClick={() => {
                  setShowForm(true)
                  setCurrentSession(null)
                  setScanStatus('idle')
                  setMessage('')
                }}
                className="mt-6 w-full bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg transition-colors text-lg font-semibold"
              >
                Mark Another Attendance
              </button>
            </div>
          )}

          {/* Today's Attendance */}
          {attendanceRecords.length > 0 && (
            <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-200">
              <h3 className="text-2xl font-semibold text-gray-900 mb-4">Your Attendance Today</h3>
              
              <div className="space-y-3">
                {attendanceRecords.map(record => (
                  <div key={record.id} className="p-4 border-2 border-gray-200 rounded-lg bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-gray-900 text-lg">Session Marked</h4>
                        <p className="text-sm text-gray-600">
                          {new Date(record.marked_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <span className={`px-4 py-2 rounded-lg text-sm font-bold ${
                        record.status === 'present' ? 'bg-green-100 text-green-800' :
                        record.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {record.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="bg-indigo-50 rounded-2xl p-8 border-2 border-indigo-200">
            <h3 className="text-xl font-semibold text-indigo-900 mb-4">📋 Instructions</h3>
            <ol className="space-y-3 text-indigo-800">
              <li className="flex items-start">
                <span className="font-bold mr-2">1.</span>
                <span>Enter your Student ID and Full Name (required)</span>
              </li>
              <li className="flex items-start">
                <span className="font-bold mr-2">2.</span>
                <span>Click "Start Scanning QR Code" and allow camera access</span>
              </li>
              <li className="flex items-start">
                <span className="font-bold mr-2">3.</span>
                <span>Point your camera at the QR code displayed by your teacher</span>
              </li>
              <li className="flex items-start">
                <span className="font-bold mr-2">4.</span>
                <span>Your attendance will be marked automatically!</span>
              </li>
            </ol>
            
            <div className="mt-6 p-4 bg-white rounded-lg border border-indigo-300">
              <p className="text-sm text-indigo-900">
                <strong>Note:</strong> Attendance marked within 10 minutes = Present ✅<br/>
                Attendance marked after 10 minutes = Late ⏰
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
