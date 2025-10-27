import React, { useEffect, useRef, useState } from 'react'
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode'
import { supabase } from '../supabase'
import { useStaffAuth } from '../contexts/StaffAuthContext'

interface MemberScanResult {
  member: {
    id: string
    member_id: string
    first_name: string
    last_name: string
    status: string
    branch: string
    package: string
  }
  display: {
    statusColor: string
    statusLabel: string
    ticketCreated: boolean
  }
  timestamp: string
}

const QRScannerDashboard: React.FC = () => {
  const { staffUser } = useStaffAuth()
  const [scanResult, setScanResult] = useState<MemberScanResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(true)
  const scannerRef = useRef<Html5QrcodeScanner | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isScanning && !scannerRef.current) {
      // Initialize scanner with support for multiple formats
      scannerRef.current = new Html5QrcodeScanner(
        'qr-reader',
        {
          fps: 10,
          qrbox: { width: 400, height: 400 },
          supportedScanTypes: [
            Html5QrcodeScanType.SCAN_TYPE_CAMERA,
            Html5QrcodeScanType.SCAN_TYPE_FILE
          ],
          formatsToSupport: [
            0,  // QR_CODE
            1,  // DATA_MATRIX
            2,  // AZTEC
            3,  // PDF_417
            8,  // CODE_128
            12, // EAN_13
            13, // EAN_8
            14, // UPC_A
            15  // UPC_E
          ]
        },
        false
      )

      scannerRef.current.render(onScanSuccess, onScanError)
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error)
        scannerRef.current = null
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [isScanning])

  const onScanSuccess = async (decodedText: string) => {
    console.log('QR Code scanned:', decodedText)
    
    // Pause scanning while processing
    setIsScanning(false)
    setError(null)

    try {
      // Call edge function to validate QR code
      const { data, error: functionError } = await supabase.functions.invoke('validate-qr-scan', {
        body: {
          qrCodeData: decodedText,
          locationId: staffUser?.branch_id || null,
          scannedBy: staffUser?.id || null
        }
      })

      if (functionError) {
        throw new Error(functionError.message)
      }

      if (data?.success) {
        setScanResult(data.data)
        
        // Auto-clear display after 10 seconds
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
        }
        timeoutRef.current = setTimeout(() => {
          setScanResult(null)
          setIsScanning(true)
        }, 10000)
      } else {
        setError(data?.message || 'Invalid QR code')
        setTimeout(() => {
          setError(null)
          setIsScanning(true)
        }, 3000)
      }
    } catch (err) {
      console.error('Scan validation error:', err)
      setError(err instanceof Error ? err.message : 'Failed to validate QR code')
      setTimeout(() => {
        setError(null)
        setIsScanning(true)
      }, 3000)
    }
  }

  const onScanError = (errorMessage: string) => {
    // Ignore common scanning errors (like "No MultiFormat Readers were able to detect the code")
    if (!errorMessage.includes('NotFoundException')) {
      console.error('Scan error:', errorMessage)
    }
  }

  const handleReset = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setScanResult(null)
    setError(null)
    setIsScanning(true)
  }

  const getStatusColorClass = (color: string) => {
    switch (color) {
      case 'green':
        return 'bg-green-500'
      case 'red':
        return 'bg-red-500'
      case 'blue':
        return 'bg-blue-500'
      default:
        return 'bg-gray-500'
    }
  }

  const getStatusBgClass = (color: string) => {
    switch (color) {
      case 'green':
        return 'bg-green-50 border-green-500'
      case 'red':
        return 'bg-red-50 border-red-500'
      case 'blue':
        return 'bg-blue-50 border-blue-500'
      default:
        return 'bg-gray-50 border-gray-500'
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">QR Scanner</h1>
            <p className="text-sm text-gray-400 mt-1">Scan member QR codes for check-in</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-400">Staff: {staffUser?.name || 'Unknown'}</p>
            <p className="text-xs text-gray-500">Staff ID: {staffUser?.branch_id || 'No Branch'}</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6">
        {scanResult ? (
          /* Member Info Display */
          <div className="max-w-4xl mx-auto">
            <div className={`rounded-xl border-4 ${getStatusBgClass(scanResult.display.statusColor)} p-8 shadow-2xl`}>
              {/* Status Indicator */}
              <div className="flex items-center justify-center mb-8">
                <div className={`w-24 h-24 rounded-full ${getStatusColorClass(scanResult.display.statusColor)} animate-pulse flex items-center justify-center`}>
                  <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center">
                    {scanResult.display.statusColor === 'green' && (
                      <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                    {scanResult.display.statusColor === 'red' && (
                      <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    )}
                    {scanResult.display.statusColor === 'blue' && (
                      <svg className="w-12 h-12 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Label */}
              <div className="text-center mb-8">
                <span className={`inline-block px-6 py-3 rounded-full text-2xl font-bold text-white ${getStatusColorClass(scanResult.display.statusColor)}`}>
                  {scanResult.display.statusLabel}
                </span>
              </div>

              {/* Member Info */}
              <div className="bg-white rounded-lg p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Name</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {scanResult.member.first_name} {scanResult.member.last_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Member ID</p>
                    <p className="text-3xl font-bold text-gray-900">{scanResult.member.member_id}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Package</p>
                    <p className="text-2xl font-semibold text-gray-900">{scanResult.member.package}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Branch</p>
                    <p className="text-2xl font-semibold text-gray-900">{scanResult.member.branch}</p>
                  </div>
                </div>

                {scanResult.display.ticketCreated && (
                  <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start">
                      <svg className="w-6 h-6 text-yellow-600 mr-3 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-yellow-800">Support Ticket Auto-Created</p>
                        <p className="text-xs text-yellow-700 mt-1">A standard priority ticket has been created for this member's status issue.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="mt-8 text-center">
                <button
                  onClick={handleReset}
                  className="px-8 py-4 bg-gray-900 text-white text-lg font-semibold rounded-lg hover:bg-gray-800 transition-colors shadow-lg"
                >
                  Scan Next Member
                </button>
                <p className="text-sm text-gray-600 mt-4">Auto-reset in 10 seconds...</p>
              </div>
            </div>
          </div>
        ) : error ? (
          /* Error Display */
          <div className="max-w-2xl mx-auto">
            <div className="bg-red-50 border-4 border-red-500 rounded-xl p-8 text-center">
              <svg className="w-16 h-16 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h2 className="text-2xl font-bold text-red-900 mb-2">Scan Error</h2>
              <p className="text-lg text-red-700">{error}</p>
              <button
                onClick={handleReset}
                className="mt-6 px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        ) : (
          /* Scanner Display */
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-xl shadow-2xl p-6">
              <div id="qr-reader" className="w-full"></div>
              
              <div className="mt-6 space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 mb-2">Supported Formats:</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm text-blue-800">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      QR Code
                    </div>
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Code 128
                    </div>
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Data Matrix
                    </div>
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      PDF417
                    </div>
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      EAN-13
                    </div>
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      UPC-A
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">Instructions:</span> Position the QR code or barcode within the camera frame. The scanner will automatically detect and process the code.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default QRScannerDashboard
