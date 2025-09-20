'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { CubeTransparentIcon, DocumentDuplicateIcon, ShareIcon, ShieldCheckIcon } from '@heroicons/react/24/outline'
import { User } from '@supabase/supabase-js'

export default function ResultsNFTPage() {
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
              <CubeTransparentIcon className="h-8 w-8 text-violet-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">
                Result NFT Collection
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Feature Overview */}
          <div className="bg-gradient-to-r from-violet-600 to-purple-600 rounded-2xl p-8 mb-8 text-white shadow-xl">
            <h2 className="text-3xl font-bold mb-4">Blockchain Academic Records</h2>
            <p className="text-violet-100 text-lg">
              Individual student NFT collections containing all semester marksheets on blockchain - immutable, secure, and easily shareable.
            </p>
          </div>

          {/* Main Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* NFT Minting */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-violet-500 to-violet-600 rounded-lg flex items-center justify-center">
                  <CubeTransparentIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Mint NFT
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Convert semester marksheets into unique NFT tokens on blockchain
              </p>
              <button className="w-full bg-violet-600 hover:bg-violet-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
              </button>
            </div>

            {/* Collection Management */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <DocumentDuplicateIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Collections
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Organize and manage individual student NFT collections
              </p>
              <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
              </button>
            </div>

            {/* Easy Sharing */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg flex items-center justify-center">
                  <ShareIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Share
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                One-click sharing of entire academic record collections
              </p>
              <button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
              </button>
            </div>

            {/* Verification */}
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200/50">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                  <ShieldCheckIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 ml-3">
                  Verify
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Instant verification of academic records authenticity
              </p>
              <button className="w-full bg-orange-600 hover:bg-orange-700 text-white py-2 px-4 rounded-lg transition-colors">
                Coming Soon
              </button>
            </div>
          </div>

          {/* NFT Collection Preview */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Student NFT Collection Example</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Semester 1 NFT */}
              <div className="border-2 border-violet-200 rounded-xl p-4 hover:border-violet-400 transition-colors bg-gradient-to-br from-violet-50 to-purple-50">
                <div className="text-center mb-3">
                  <div className="w-16 h-16 bg-gradient-to-r from-violet-400 to-purple-400 rounded-xl mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">S1</span>
                  </div>
                  <h4 className="font-semibold text-gray-900">Semester 1</h4>
                  <p className="text-xs text-gray-600">2023-24</p>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>GPA:</span>
                    <span className="font-semibold">8.7</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Credits:</span>
                    <span className="font-semibold">20</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className="text-green-600 font-semibold">Pass</span>
                  </div>
                </div>
                <div className="mt-3 text-center">
                  <span className="inline-block bg-violet-100 text-violet-600 text-xs px-2 py-1 rounded-full">
                    NFT Minted
                  </span>
                </div>
              </div>

              {/* Semester 2 NFT */}
              <div className="border-2 border-blue-200 rounded-xl p-4 hover:border-blue-400 transition-colors bg-gradient-to-br from-blue-50 to-cyan-50">
                <div className="text-center mb-3">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-xl mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">S2</span>
                  </div>
                  <h4 className="font-semibold text-gray-900">Semester 2</h4>
                  <p className="text-xs text-gray-600">2023-24</p>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>GPA:</span>
                    <span className="font-semibold">9.1</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Credits:</span>
                    <span className="font-semibold">22</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className="text-green-600 font-semibold">Pass</span>
                  </div>
                </div>
                <div className="mt-3 text-center">
                  <span className="inline-block bg-blue-100 text-blue-600 text-xs px-2 py-1 rounded-full">
                    NFT Minted
                  </span>
                </div>
              </div>

              {/* Semester 3 NFT */}
              <div className="border-2 border-emerald-200 rounded-xl p-4 hover:border-emerald-400 transition-colors bg-gradient-to-br from-emerald-50 to-green-50">
                <div className="text-center mb-3">
                  <div className="w-16 h-16 bg-gradient-to-r from-emerald-400 to-green-400 rounded-xl mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">S3</span>
                  </div>
                  <h4 className="font-semibold text-gray-900">Semester 3</h4>
                  <p className="text-xs text-gray-600">2024-25</p>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>GPA:</span>
                    <span className="font-semibold">8.9</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Credits:</span>
                    <span className="font-semibold">21</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className="text-green-600 font-semibold">Pass</span>
                  </div>
                </div>
                <div className="mt-3 text-center">
                  <span className="inline-block bg-emerald-100 text-emerald-600 text-xs px-2 py-1 rounded-full">
                    NFT Minted
                  </span>
                </div>
              </div>

              {/* Upcoming Semester */}
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 hover:border-gray-400 transition-colors bg-gray-50">
                <div className="text-center mb-3">
                  <div className="w-16 h-16 bg-gray-300 rounded-xl mx-auto mb-2 flex items-center justify-center">
                    <span className="text-gray-600 font-bold text-lg">S4</span>
                  </div>
                  <h4 className="font-semibold text-gray-900">Semester 4</h4>
                  <p className="text-xs text-gray-600">Ongoing</p>
                </div>
                <div className="space-y-1 text-xs text-center">
                  <p className="text-gray-500">Results pending</p>
                </div>
                <div className="mt-3 text-center">
                  <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                    Pending
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Blockchain Features */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Blockchain Integration Benefits</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-violet-500 to-purple-500 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                  <ShieldCheckIcon className="h-8 w-8 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Immutable Records</h4>
                <p className="text-sm text-gray-600">Once minted, academic records cannot be altered or tampered with</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                  <ShareIcon className="h-8 w-8 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Easy Sharing</h4>
                <p className="text-sm text-gray-600">Share entire academic portfolio with a single link or QR code</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-emerald-500 to-green-500 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                  <CubeTransparentIcon className="h-8 w-8 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Global Verification</h4>
                <p className="text-sm text-gray-600">Instant verification from anywhere in the world via blockchain</p>
              </div>
            </div>
          </div>

          {/* Planned Features */}
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-200/50">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Planned Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-violet-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Multi-Chain Support</p>
                  <p className="text-sm text-gray-600">Deploy NFTs on Ethereum, Polygon, and other popular blockchains</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Portfolio Marketplace</p>
                  <p className="text-sm text-gray-600">Public showcase platform for academic achievements</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Smart Contract Integration</p>
                  <p className="text-sm text-gray-600">Automated degree verification and credential validation</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                <div>
                  <p className="font-medium text-gray-900">Cross-Institution Recognition</p>
                  <p className="text-sm text-gray-600">Universal academic record format accepted globally</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}