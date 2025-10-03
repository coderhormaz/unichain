'use client'

import { useState, useRef, useEffect } from 'react'
import QRCode from 'qrcode'
import { QrCodeIcon, ClockIcon, UserGroupIcon, CalendarIcon } from '@heroicons/react/24/outline'
import { 
  createAttendanceSession, 
  getAllSessions, 
  deactivateExpiredSessions,
  AttendanceSession 
} from '@/lib/attendance-service'

export const QRCodeGenerator = () => {
  const [sessions, setSessions] = useState<AttendanceSession[]>([])
  const [activeSession, setActiveSession] = useState<AttendanceSession | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')
  const [success, setSuccess] = useState<string>('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  const [formData, setFormData] = useState({
    type: 'class' as 'class' | 'event' | 'session',
    title: '',
    className: '',
    subject: '',
    venue: '',
    duration: 60, // minutes
    startTime: ''
  })

  // Load sessions from database
  useEffect(() => {
    loadSessions()
    // Auto-deactivate expired sessions every minute
    const interval = setInterval(() => {
      deactivateExpiredSessions()
      loadSessions()
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  const loadSessions = async () => {
    const { data, error } = await getAllSessions(20)
    if (data) {
      setSessions(data)
    }
  }

  // Generate QR code
  const generateQRCode = async (session: AttendanceSession) => {
    try {
      const qrData = {
        sessionId: session.id,
        type: session.session_type,
        title: session.title,
        venue: session.venue,
        validUntil: session.valid_until,
        timestamp: new Date().toISOString()
      }
      
      const qrString = JSON.stringify(qrData)
      const url = await QRCode.toDataURL(qrString, {
        width: 300,
        margin: 2,
        color: {
          dark: '#1f2937',
          light: '#ffffff'
        }
      })
      
      setQrDataUrl(url)
      setActiveSession(session)
    } catch (error) {
      console.error('Error generating QR code:', error)
      setError('Failed to generate QR code')
    }
  }

  // Create new session
  const createSession = async () => {
    setLoading(true)
    setError('')
    setSuccess('')
    
    try {
      const now = new Date()
      const startTime = new Date(`${now.toDateString()} ${formData.startTime}`)
      const endTime = new Date(startTime.getTime() + formData.duration * 60000)
      const validUntil = new Date(endTime.getTime() + 10 * 60000) // Valid 10 minutes after end
      
      const sessionData = {
        session_type: formData.type,
        title: formData.title,
        class_name: formData.className || undefined,
        subject: formData.subject || undefined,
        venue: formData.venue,
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        valid_until: validUntil.toISOString()
      }
      
      const { data, error } = await createAttendanceSession(sessionData)
      
      if (error) {
        setError('Failed to create session: ' + error.message)
        setLoading(false)
        return
      }
      
      if (data) {
        setSessions([data, ...sessions])
        await generateQRCode(data)
        setSuccess('Session created successfully!')
        setShowCreateForm(false)
        resetForm()
        
        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(''), 3000)
      }
    } catch (err: any) {
      setError('Failed to create session: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      type: 'class',
      title: '',
      className: '',
      subject: '',
      venue: '',
      duration: 60,
      startTime: ''
    })
  }

  return (
    <div className="space-y-6">
      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">QR Code Generator</h2>
        <button
          onClick={() => setShowCreateForm(true)}
          disabled={loading}
          className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
        >
          <QrCodeIcon className="h-5 w-5" />
          <span>{loading ? 'Creating...' : 'Create Session'}</span>
        </button>
      </div>

      {/* Create Session Form */}
      {showCreateForm && (
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Session</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Session Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
              >
                <option value="class">Class</option>
                <option value="event">Event</option>
                <option value="session">Session</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
                placeholder="Session title"
              />
            </div>
            
            {formData.type === 'class' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
                  <input
                    type="text"
                    value={formData.className}
                    onChange={(e) => setFormData({...formData, className: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
                    placeholder="e.g., CS-A, ME-B"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
                    placeholder="Subject name"
                  />
                </div>
              </>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Venue</label>
              <input
                type="text"
                value={formData.venue}
                onChange={(e) => setFormData({...formData, venue: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
                placeholder="Room/Location"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
              <select
                value={formData.duration}
                onChange={(e) => setFormData({...formData, duration: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 bg-white"
              >
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
                <option value={120}>120 minutes</option>
                <option value={180}>180 minutes</option>
              </select>
            </div>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={createSession}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-4 py-2 rounded-lg transition-colors"
              disabled={!formData.title || !formData.venue || !formData.startTime || loading}
            >
              {loading ? 'Creating...' : 'Generate QR Code'}
            </button>
            <button
              onClick={() => {setShowCreateForm(false); resetForm(); setError('')}}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Code Display */}
        {activeSession && (
          <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Active QR Code</h3>
              
              {qrDataUrl && (
                <div className="mb-4">
                  <img src={qrDataUrl} alt="QR Code" className="mx-auto" />
                </div>
              )}
              
              <div className="bg-gray-50 rounded-lg p-4 text-left">
                <h4 className="font-semibold text-gray-900 mb-2">{activeSession.title}</h4>
                <div className="space-y-1 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <UserGroupIcon className="h-4 w-4" />
                    <span>{activeSession.session_type.charAt(0).toUpperCase() + activeSession.session_type.slice(1)}</span>
                  </div>
                  {activeSession.class_name && (
                    <div>Class: {activeSession.class_name}</div>
                  )}
                  {activeSession.subject && (
                    <div>Subject: {activeSession.subject}</div>
                  )}
                  <div className="flex items-center space-x-2">
                    <CalendarIcon className="h-4 w-4" />
                    <span>Venue: {activeSession.venue}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <ClockIcon className="h-4 w-4" />
                    <span>{new Date(activeSession.start_time).toLocaleTimeString()} - {new Date(activeSession.end_time).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-xs">
                    Valid until: {new Date(activeSession.valid_until).toLocaleString()}
                  </div>
                </div>
              </div>
              
              <div className="mt-4 flex space-x-2">
                <button
                  onClick={() => {
                    const link = document.createElement('a')
                    link.download = `qr-${activeSession.id}.png`
                    link.href = qrDataUrl
                    link.click()
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors text-sm"
                >
                  Download QR
                </button>
                <button
                  onClick={() => window.print()}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors text-sm"
                >
                  Print QR
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Sessions List */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Sessions</h3>
          
          {sessions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No sessions created yet</p>
          ) : (
            <div className="space-y-3">
              {sessions.slice(-5).reverse().map(session => (
                <div
                  key={session.id}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    session.is_active 
                      ? 'border-green-200 bg-green-50 hover:bg-green-100' 
                      : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
                  }`}
                  onClick={() => generateQRCode(session)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">{session.title}</h4>
                      <p className="text-sm text-gray-600">{session.venue}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(session.start_time).toLocaleTimeString()} - {new Date(session.end_time).toLocaleTimeString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        session.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {session.is_active ? 'Active' : 'Expired'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}