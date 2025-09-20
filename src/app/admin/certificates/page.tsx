'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { DocumentTextIcon, CloudArrowUpIcon, CubeTransparentIcon, EnvelopeIcon } from '@heroicons/react/24/outline'
import { User } from '@supabase/supabase-js'

export default function CertificatePage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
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
              <DocumentTextIcon className="h-8 w-8 text-emerald-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">
                Event Certificate Generator
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Feature Overview */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-8 mb-8 text-white shadow-xl">
            <h2 className="text-3xl font-bold mb-4">Blockchain Certificate System</h2>
            <p className="text-emerald-100 text-lg">
              Generate tamper-proof certificates on blockchain with automated email distribution system.
            </p>
          </div>

          {/* Main Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Upload Student Data */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <CloudArrowUpIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Upload Data
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Upload student data via CSV/Excel for bulk certificate generation
              </p>
              <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
              </button>
            </div>

            {/* Generate Certificates */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg flex items-center justify-center">
                  <DocumentTextIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Generate
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Create personalized certificates with custom templates and designs
              </p>
              <button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
              </button>
            </div>

            {/* Blockchain Hosting */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <CubeTransparentIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Blockchain
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Host certificates on blockchain for immutable verification
              </p>
              <button className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
              </button>
            </div>

            {/* Auto Email System */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                  <EnvelopeIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Auto Email
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Automatically send certificates to recipients via email
              </p>
              <button className="w-full bg-orange-600 hover:bg-orange-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
              </button>
            </div>
          </div>

          {/* Certificate Templates */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Certificate Templates</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-400 transition-colors">
                <div className="text-gray-400 mb-2">
                  <DocumentTextIcon className="h-12 w-12 mx-auto" />
                </div>
                <p className="text-sm font-medium text-gray-900">Event Participation</p>
                <p className="text-xs text-gray-500">Standard event certificate template</p>
              </div>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-400 transition-colors">
                <div className="text-gray-400 mb-2">
                  <DocumentTextIcon className="h-12 w-12 mx-auto" />
                </div>
                <p className="text-sm font-medium text-gray-900">Achievement Award</p>
                <p className="text-xs text-gray-500">Recognition and achievement template</p>
              </div>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-400 transition-colors">
                <div className="text-gray-400 mb-2">
                  <DocumentTextIcon className="h-12 w-12 mx-auto" />
                </div>
                <p className="text-sm font-medium text-gray-900">Workshop Completion</p>
                <p className="text-xs text-gray-500">Workshop and training template</p>
              </div>
            </div>
          </div>

          {/* Workflow Process */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Certificate Generation Workflow</h3>
            <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0 md:space-x-4">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-2">
                  <span className="text-blue-600 font-bold">1</span>
                </div>
                <p className="text-sm font-medium">Upload Student Data</p>
                <p className="text-xs text-gray-500">CSV/Excel with student details</p>
              </div>
              <div className="hidden md:block">→</div>
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mb-2">
                  <span className="text-emerald-600 font-bold">2</span>
                </div>
                <p className="text-sm font-medium">Generate Certificates</p>
                <p className="text-xs text-gray-500">Create personalized certificates</p>
              </div>
              <div className="hidden md:block">→</div>
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-2">
                  <span className="text-purple-600 font-bold">3</span>
                </div>
                <p className="text-sm font-medium">Blockchain Storage</p>
                <p className="text-xs text-gray-500">Store on immutable blockchain</p>
              </div>
              <div className="hidden md:block">→</div>
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mb-2">
                  <span className="text-orange-600 font-bold">4</span>
                </div>
                <p className="text-sm font-medium">Auto Email</p>
                <p className="text-xs text-gray-500">Send to recipients automatically</p>
              </div>
            </div>
          </div>

          {/* Planned Features */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Planned Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">QR Code Verification</p>
                  <p className="text-sm text-gray-600">Instant certificate verification via QR codes</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Bulk Processing</p>
                  <p className="text-sm text-gray-600">Generate thousands of certificates simultaneously</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Smart Contracts</p>
                  <p className="text-sm text-gray-600">Ethereum/Polygon blockchain integration</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Template Designer</p>
                  <p className="text-sm text-gray-600">Drag-and-drop certificate template creator</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}