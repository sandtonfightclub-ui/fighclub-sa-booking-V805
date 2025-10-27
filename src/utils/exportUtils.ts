import { MembershipPackage } from '../lib/memberService'

interface Member {
  id: string
  member_id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  branch: string | null
  membership_status: string
  package_id: string
  created_at: string
  first_billing_date?: string
  last_billing_date?: string
  date_of_birth?: string
}

export const exportMembersToCSV = (members: Member[], packages: MembershipPackage[]) => {
  // Create headers
  const headers = [
    'Member ID',
    'First Name', 
    'Last Name',
    'Email',
    'Phone',
    'ID/Passport Number',
    'Branch',
    'Status',
    'Package',
    'Package Price',
    'Billing Cycle',
    'Date of Birth',
    'First Billing Date',
    'Last Billing Date',
    'Member Since'
  ]

  // Convert members to CSV rows
  const csvData = members.map(member => {
    const memberPackage = packages.find(p => p.id === member.package_id)
    
    return [
      member.member_id || '',
      member.first_name || '',
      member.last_name || '',
      member.email || '',
      member.phone || '',
      (member as any).id_passport_number || '',
      member.branch || 'No Branch',
      member.membership_status || '',
      memberPackage?.name || 'Unknown Package',
      memberPackage ? `R${memberPackage.price}` : '',
      memberPackage?.billing_frequency || '',
      member.date_of_birth || '',
      member.first_billing_date || '',
      member.last_billing_date || '',
      new Date(member.created_at).toLocaleDateString('en-ZA')
    ]
  })

  // Combine headers and data
  const csvContent = [headers, ...csvData]
    .map(row => row.map(field => `"${field}"`).join(','))
    .join('\n')

  // Create and download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `fight-club-sa-members-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}

export const exportMembersToPDF = (members: Member[], packages: MembershipPackage[]) => {
  // Create HTML content for PDF
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Fight Club SA Members Report</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 20px;
          color: #333;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 2px solid #dc2626;
          padding-bottom: 20px;
        }
        .header h1 {
          color: #dc2626;
          margin: 0;
          font-size: 24px;
        }
        .header p {
          margin: 5px 0;
          color: #666;
        }
        .stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
          margin-bottom: 30px;
        }
        .stat-card {
          background: #f9fafb;
          padding: 15px;
          border-radius: 8px;
          border-left: 4px solid #dc2626;
        }
        .stat-card h3 {
          margin: 0 0 5px 0;
          font-size: 14px;
          color: #666;
          text-transform: uppercase;
        }
        .stat-card p {
          margin: 0;
          font-size: 24px;
          font-weight: bold;
          color: #dc2626;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 20px;
          font-size: 12px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }
        th {
          background-color: #dc2626;
          color: white;
          font-weight: bold;
        }
        tr:nth-child(even) {
          background-color: #f2f2f2;
        }
        .status {
          padding: 4px 8px;
          border-radius: 4px;
          color: white;
          font-size: 10px;
          font-weight: bold;
        }
        .status.active { background-color: #059669; }
        .status.frozen { background-color: #0284c7; }
        .status.cancelled { background-color: #dc2626; }
        .footer {
          margin-top: 30px;
          text-align: center;
          font-size: 10px;
          color: #666;
          border-top: 1px solid #ddd;
          padding-top: 20px;
        }
        @media print {
          body { margin: 0; }
          .header { page-break-after: avoid; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Fight Club SA</h1>
        <p>Members Report</p>
        <p>Generated on ${new Date().toLocaleDateString('en-ZA', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}</p>
      </div>
      
      <div class="stats">
        <div class="stat-card">
          <h3>Total Members</h3>
          <p>${members.length}</p>
        </div>
        <div class="stat-card">
          <h3>Active Members</h3>
          <p>${members.filter(m => m.membership_status === 'active').length}</p>
        </div>
        <div class="stat-card">
          <h3>Frozen Members</h3>
          <p>${members.filter(m => m.membership_status === 'frozen').length}</p>
        </div>
        <div class="stat-card">
          <h3>Cancelled Members</h3>
          <p>${members.filter(m => m.membership_status === 'cancelled').length}</p>
        </div>
      </div>
      
      <table>
        <thead>
          <tr>
            <th>Member ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Branch</th>
            <th>Status</th>
            <th>Package</th>
            <th>Member Since</th>
          </tr>
        </thead>
        <tbody>
          ${members.map(member => {
            const memberPackage = packages.find(p => p.id === member.package_id)
            return `
              <tr>
                <td>${member.member_id || 'N/A'}</td>
                <td>${member.first_name} ${member.last_name}</td>
                <td>${member.email}</td>
                <td>${member.phone}</td>
                <td>${member.branch || 'No Branch'}</td>
                <td><span class="status ${member.membership_status}">${member.membership_status.toUpperCase()}</span></td>
                <td>${memberPackage?.name || 'Unknown'} (R${memberPackage?.price || 0}/${memberPackage?.billing_frequency || 'unknown'})</td>
                <td>${new Date(member.created_at).toLocaleDateString('en-ZA')}</td>
              </tr>
            `
          }).join('')}
        </tbody>
      </table>
      
      <div class="footer">
        <p>Fight Club SA - Membership Management System</p>
        <p>This report contains confidential member information</p>
      </div>
    </body>
    </html>
  `

  // Open in new window for printing to PDF
  const newWindow = window.open('', '_blank')
  if (newWindow) {
    newWindow.document.write(htmlContent)
    newWindow.document.close()
    
    // Auto-trigger print dialog after content loads
    newWindow.onload = () => {
      setTimeout(() => {
        newWindow.print()
      }, 500)
    }
  }
}

// Function to format currency for South African Rand
export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR'
  }).format(amount)
}

// Function to format dates consistently
export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-ZA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}