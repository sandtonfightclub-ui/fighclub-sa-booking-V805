import React from 'react'

const InvoiceSafety: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Invoice Safety Dashboard</h1>
        <p className="text-gray-600">Monitor and manage invoice processing safety and automation.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Safety Status</h3>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Auto-billing</span>
              <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">Active</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">PayFast Integration</span>
              <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">Connected</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">WordPress Sync</span>
              <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">Synced</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
          <div className="space-y-2 text-sm text-gray-600">
            <p>Invoice processing activities will be displayed here.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default InvoiceSafety