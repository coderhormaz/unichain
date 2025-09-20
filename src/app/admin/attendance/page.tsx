'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { QrCodeIcon, UserGroupIcon, CalendarIcon } from '@heroicons/react/24/outline'
import { User } from '@supabase/supabase-js'
import { QRCodeGenerator } from '@/components/attendance/QRCodeGenerator'
import { AttendanceScanner } from '@/components/attendance/AttendanceScanner'
import { AttendanceReports } from '@/components/attendance/AttendanceReports'

export default function AttendancePage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'generate' | 'scan' | 'reports'>('overview')
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/admin/login')
        return
      }
      setUser(user)
      setLoading(false)
    }
    checkAuth()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  const renderOverview = () => (
    <>
      {/* Feature Overview */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 mb-8 text-white shadow-xl">
        <h2 className="text-3xl font-bold mb-4">QR Code Attendance System</h2>
        <p className="text-purple-100 text-lg">
          Manage student attendance with QR code technology for seamless check-ins.
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Generate QR Codes */}
        <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
          <div className="flex items-center mb-4">
            <div className="h-12 w-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
              <QrCodeIcon className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 ml-3">
              Generate QR Codes
            </h3>
          </div>
          <p className="text-gray-600 mb-4">
            Create unique QR codes for classes, events, and sessions
          </p>
          <button 
            onClick={() => setActiveTab('generate')}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg transition-colors"
          >
            Create QR Codes
          </button>
        </div>

        {/* Scan Attendance */}
        <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
          <div className="flex items-center mb-4">
            <div className="h-12 w-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <UserGroupIcon className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 ml-3">
              Scan Attendance
            </h3>
          </div>
          <p className="text-gray-600 mb-4">
            Students can scan QR codes to mark their attendance
          </p>
          <button 
            onClick={() => setActiveTab('scan')}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
          >
            Scan QR Code
          </button>
        </div>

        {/* Attendance Reports */}
        <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
          <div className="flex items-center mb-4">
            <div className="h-12 w-12 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <CalendarIcon className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 ml-3">
              Attendance Reports
            </h3>
          </div>
          <p className="text-gray-600 mb-4">
            View detailed attendance reports and analytics
          </p>
          <button 
            onClick={() => setActiveTab('reports')}
            className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg transition-colors"
          >
            View Reports
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="mt-8 bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Today's Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">8</div>
            <div className="text-sm text-gray-600">Active Sessions</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">245</div>
            <div className="text-sm text-gray-600">Students Present</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">92%</div>
            <div className="text-sm text-gray-600">Attendance Rate</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">15</div>
            <div className="text-sm text-gray-600">Late Arrivals</div>
          </div>
        </div>
      </div>

      {/* System Features */}
      <div className="mt-8 bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">System Features</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
            <div>
              <p className="font-medium text-gray-900">Time-limited QR Codes</p>
              <p className="text-sm text-gray-600">Secure QR codes with automatic expiration</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
            <div>
              <p className="font-medium text-gray-900">Real-time Tracking</p>
              <p className="text-sm text-gray-600">Live attendance monitoring and analytics</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
            <div>
              <p className="font-medium text-gray-900">Instant Reports</p>
              <p className="text-sm text-gray-600">Generate and export attendance reports</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
            <div>
              <p className="font-medium text-gray-900">Mobile Friendly</p>
              <p className="text-sm text-gray-600">Works seamlessly on all devices</p>
            </div>
          </div>
        </div>
      </div>
    </>
  )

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
              <QrCodeIcon className="h-8 w-8 text-purple-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">
                Attendance Management
              </h1>
            </div>
            
            {/* Tab Navigation */}
            {activeTab !== 'overview' && (
              <div className="flex space-x-4">
                <button
                  onClick={() => setActiveTab('overview')}
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  Back to Overview
                </button>
              </div>
            )}
          </div>
          
          {/* Sub Navigation */}
          {activeTab !== 'overview' && (
            <div className="mt-4 border-b border-gray-200">
              <nav className="-mb-px flex space-x-8">
                {[
                  { id: 'generate', name: 'Generate QR', icon: QrCodeIcon },
                  { id: 'scan', name: 'Scan QR', icon: UserGroupIcon },
                  { id: 'reports', name: 'Reports', icon: CalendarIcon }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.id
                        ? 'border-purple-500 text-purple-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <tab.icon className="h-5 w-5" />
                    <span>{tab.name}</span>
                  </button>
                ))}
              </nav>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'generate' && <QRCodeGenerator />}
          {activeTab === 'scan' && <AttendanceScanner />}
          {activeTab === 'reports' && <AttendanceReports />}
        </div>
      </div>
    </div>
  )
}