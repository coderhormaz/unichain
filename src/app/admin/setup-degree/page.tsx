'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function SetupDegreePage() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [collections, setCollections] = useState<any>(null)
  const router = useRouter()

  const setupDegreeCollection = async () => {
    setLoading(true)
    setMessage('')

    try {
      const response = await fetch('/api/setup-degree-collection', {
        method: 'POST',
      })

      const result = await response.json()

      if (result.success) {
        setMessage('✅ ' + result.message)
        loadCollections()
      } else {
        setMessage('❌ Error: ' + result.error)
      }
    } catch (error) {
      setMessage('❌ Error: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const loadCollections = async () => {
    try {
      const response = await fetch('/api/setup-degree-collection')
      const result = await response.json()

      if (result.success) {
        setCollections(result)
      }
    } catch (error) {
      console.error('Error loading collections:', error)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="mb-8">
            <button
              onClick={() => router.push('/admin/dashboard')}
              className="text-gray-600 hover:text-gray-900 mb-4"
            >
              ← Back to Dashboard
            </button>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Setup Degree Certificate Collection
            </h1>
            <p className="text-gray-600">
              Initialize the database for degree certificate blockchain minting
            </p>
          </div>

          <div className="space-y-6">
            {/* Setup Button */}
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
              <h2 className="text-xl font-bold mb-2">Quick Setup</h2>
              <p className="text-purple-100 mb-4">
                Click the button below to automatically create the degree collection in your database.
              </p>
              <button
                onClick={setupDegreeCollection}
                disabled={loading}
                className="bg-white text-purple-600 px-6 py-3 rounded-lg font-semibold hover:bg-purple-50 disabled:bg-gray-300 disabled:text-gray-500 transition-colors flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
                    Setting up...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Create Degree Collection
                  </>
                )}
              </button>
            </div>

            {/* Status Message */}
            {message && (
              <div className={`p-4 rounded-lg ${
                message.startsWith('✅') 
                  ? 'bg-green-50 border border-green-200 text-green-800' 
                  : 'bg-red-50 border border-red-200 text-red-800'
              }`}>
                <p className="font-medium">{message}</p>
              </div>
            )}

            {/* View Collections */}
            <div>
              <button
                onClick={loadCollections}
                className="mb-4 text-indigo-600 hover:text-indigo-700 font-medium"
              >
                🔄 Refresh Collections
              </button>

              {collections && (
                <div className="space-y-4">
                  {/* Event Collections */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-900 mb-2">
                      Event Certificate Collections ({collections.eventCollections?.length || 0})
                    </h3>
                    {collections.eventCollections?.map((col: any) => (
                      <div key={col.id} className="bg-white rounded p-3 mb-2">
                        <p className="font-medium text-gray-900">{col.collection_name}</p>
                        <p className="text-sm text-gray-600">Contract: {col.contract_address}</p>
                        <p className="text-sm text-gray-600">
                          {col.is_active ? '✅ Active' : '❌ Inactive'}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Degree Collections */}
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <h3 className="font-semibold text-purple-900 mb-2">
                      Degree Certificate Collections ({collections.degreeCollections?.length || 0})
                    </h3>
                    {collections.degreeCollections?.length > 0 ? (
                      collections.degreeCollections.map((col: any) => (
                        <div key={col.id} className="bg-white rounded p-3 mb-2">
                          <p className="font-medium text-gray-900">{col.collection_name}</p>
                          <p className="text-sm text-gray-600">Contract: {col.contract_address}</p>
                          <p className="text-sm text-gray-600">
                            {col.is_active ? '✅ Active' : '❌ Inactive'}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-600 italic">No degree collections found. Click "Create Degree Collection" above.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Manual SQL Instructions */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-3">
                📋 Manual Setup (Alternative)
              </h3>
              <p className="text-gray-600 mb-3">
                If the automatic setup doesn't work, you can manually run this SQL in your Supabase SQL Editor:
              </p>
              <div className="bg-gray-900 text-gray-100 rounded p-4 font-mono text-sm overflow-x-auto">
                <pre>{`INSERT INTO certificate_collections (
  collection_name,
  collection_type,
  contract_address,
  chain_id,
  is_active,
  description
) VALUES (
  'Degree Certificates 2025',
  'degree',
  '0xB88631B4ae2225b86C0F75D2e968d2018dB4b052',
  11155111,
  true,
  'Academic degree certificates'
);`}</pre>
              </div>
              <p className="text-sm text-gray-600 mt-3">
                💡 Replace the contract_address with your actual degree contract address if different from event certificates.
              </p>
            </div>

            {/* Next Steps */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-lg p-6">
              <h3 className="font-semibold text-emerald-900 mb-3">
                ✅ Next Steps
              </h3>
              <ol className="space-y-2 text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-600">1.</span>
                  <span>Click "Create Degree Collection" button above</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-600">2.</span>
                  <span>Wait for success message</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-600">3.</span>
                  <span>Go to Degree Management page</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-emerald-600">4.</span>
                  <span>Upload students and click "Mint X Degree NFTs"</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
