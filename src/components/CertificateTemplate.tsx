import React from 'react'

interface CertificateTemplateProps {
  studentName: string
  eventName?: string
  date?: string
  organizationName?: string
}

export const CertificateTemplate: React.FC<CertificateTemplateProps> = ({
  studentName,
  eventName = "Excellence in Achievement",
  date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
  organizationName = "Your Organization"
}) => {
  return (
    <div 
      id="certificate"
      className="w-[800px] h-[600px] bg-white relative overflow-hidden"
      style={{
        backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        fontFamily: 'serif'
      }}
    >
      {/* Decorative Border */}
      <div className="absolute inset-4 border-4 border-white/30 rounded-lg">
        <div className="absolute inset-2 border-2 border-white/20 rounded-lg">
          
          {/* Header */}
          <div className="text-center pt-8">
            <div className="w-16 h-16 bg-white/20 rounded-full mx-auto mb-4 flex items-center justify-center">
              <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                <span className="text-purple-600 font-bold text-lg">★</span>
              </div>
            </div>
            <h1 className="text-white text-2xl font-bold tracking-wider mb-2">
              CERTIFICATE OF {eventName.toUpperCase()}
            </h1>
            <div className="w-32 h-0.5 bg-white/40 mx-auto"></div>
          </div>

          {/* Main Content */}
          <div className="text-center mt-12">
            <p className="text-white/80 text-lg mb-4">This is to certify that</p>
            
            {/* Student Name */}
            <div className="bg-white/10 backdrop-blur-sm mx-16 py-6 rounded-lg mb-8">
              <h2 className="text-white text-4xl font-bold tracking-wide">
                {studentName}
              </h2>
            </div>

            <p className="text-white/80 text-lg mb-2">
              has successfully completed the requirements for
            </p>
            <h3 className="text-white text-xl font-semibold mb-8">
              {eventName}
            </h3>

            {/* Date and Signature Area */}
            <div className="flex justify-between items-end mx-16 mt-16">
              <div className="text-center">
                <div className="w-32 h-0.5 bg-white/40 mb-2"></div>
                <p className="text-white/70 text-sm">Date</p>
                <p className="text-white text-base">{date}</p>
              </div>
              
              <div className="text-center">
                <div className="w-32 h-0.5 bg-white/40 mb-2"></div>
                <p className="text-white/70 text-sm">Authority</p>
                <p className="text-white text-base">{organizationName}</p>
              </div>
            </div>
          </div>

          {/* Decorative Elements */}
          <div className="absolute top-4 left-4 w-8 h-8 border-l-2 border-t-2 border-white/30"></div>
          <div className="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-white/30"></div>
          <div className="absolute bottom-4 left-4 w-8 h-8 border-l-2 border-b-2 border-white/30"></div>
          <div className="absolute bottom-4 right-4 w-8 h-8 border-r-2 border-b-2 border-white/30"></div>

        </div>
      </div>
    </div>
  )
}
