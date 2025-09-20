'use client'

import { useState, useRef, useEffect } from 'react'
import QRCode from 'qrcode'
import { QrCodeIcon, ClockIcon, UserGroupIcon, CalendarIcon } from '@heroicons/react/24/outline'

interface QRSession {
  id: string
  type: 'class' | 'event' | 'session'
  title: string
  className?: string
  subject?: string
  venue: string
  startTime: string
  endTime: string
  validUntil: Date
  isActive: boolean
}

export const QRCodeGenerator = () => {
  const [sessions, setSessions] = useState<QRSession[]>([])
  const [activeSession, setActiveSession] = useState<QRSession | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [showCreateForm, setShowCreateForm] = useState(false)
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

  // Generate QR code
  const generateQRCode = async (session: QRSession) => {
    try {
      const qrData = {
        sessionId: session.id,
        type: session.type,
        title: session.title,
        venue: session.venue,
        validUntil: session.validUntil.toISOString(),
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
    }
  }

  // Create new session
  const createSession = () => {
    const now = new Date()
    const startTime = new Date(`${now.toDateString()} ${formData.startTime}`)
    const endTime = new Date(startTime.getTime() + formData.duration * 60000)
    const validUntil = new Date(endTime.getTime() + 10 * 60000) // Valid 10 minutes after end
    
    const newSession: QRSession = {
      id: `session_${Date.now()}`,
      type: formData.type,
      title: formData.title,
      className: formData.className,
      subject: formData.subject,
      venue: formData.venue,
      startTime: startTime.toLocaleTimeString(),
      endTime: endTime.toLocaleTimeString(),
      validUntil,
      isActive: true
    }
    
    setSessions([...sessions, newSession])
    generateQRCode(newSession)
    setShowCreateForm(false)
    resetForm()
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

  // Auto-deactivate expired sessions
  useEffect(() => {
    const interval = setInterval(() => {
      setSessions(prev => prev.map(session => ({
        ...session,
        isActive: new Date() < session.validUntil
      })))
    }, 60000) // Check every minute
    
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">QR Code Generator</h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
        >
          <QrCodeIcon className="h-5 w-5" />
          <span>Create Session</span>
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="e.g., CS-A, ME-B"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Room/Location"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
              <select
                value={formData.duration}
                onChange={(e) => setFormData({...formData, duration: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
              disabled={!formData.title || !formData.venue || !formData.startTime}
            >
              Generate QR Code
            </button>
            <button
              onClick={() => {setShowCreateForm(false); resetForm()}}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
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
                    <span>{activeSession.type.charAt(0).toUpperCase() + activeSession.type.slice(1)}</span>
                  </div>
                  {activeSession.className && (
                    <div>Class: {activeSession.className}</div>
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
                    <span>{activeSession.startTime} - {activeSession.endTime}</span>
                  </div>
                  <div className="text-xs">
                    Valid until: {activeSession.validUntil.toLocaleString()}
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
                    session.isActive 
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
                        {session.startTime} - {session.endTime}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        session.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {session.isActive ? 'Active' : 'Expired'}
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