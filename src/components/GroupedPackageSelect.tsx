import React from 'react'

interface Package {
  id: string
  name: string
  price?: number
  billing_frequency?: string
  package_category?: string | null
  sessions_per_week?: number | null
}

interface GroupedPackageSelectProps {
  packages: Package[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  showPrice?: boolean
}

const GroupedPackageSelect: React.FC<GroupedPackageSelectProps> = ({
  packages,
  value,
  onChange,
  placeholder = "All Packages",
  className = "",
  showPrice = false
}) => {
  // Group packages by category
  const groupedPackages = React.useMemo(() => {
    const groups: Record<string, Package[]> = {}
    packages.forEach(pkg => {
      const category = pkg.package_category || 'Other'
      if (!groups[category]) groups[category] = []
      groups[category].push(pkg)
    })
    
    // Define category order
    const categoryOrder = [
      'Group Classes',
      'Group Classes Duo',
      '1 on 1 Sessions',
      '2 on 1 Sessions',
      'Other'
    ]
    
    const sorted: Record<string, Package[]> = {}
    categoryOrder.forEach(cat => {
      if (groups[cat]) {
        // For 1 on 1 and 2 on 1 packages, sort by sessions_per_week first, then by name
        if (cat === '1 on 1 Sessions' || cat === '2 on 1 Sessions') {
          sorted[cat] = groups[cat].sort((a, b) => {
            const aSessionsPerWeek = a.sessions_per_week || 0
            const bSessionsPerWeek = b.sessions_per_week || 0
            if (aSessionsPerWeek !== bSessionsPerWeek) {
              return aSessionsPerWeek - bSessionsPerWeek
            }
            return a.name.localeCompare(b.name)
          })
        } else {
          sorted[cat] = groups[cat].sort((a, b) => a.name.localeCompare(b.name))
        }
      }
    })
    
    return sorted
  }, [packages])

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className || "w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"}
    >
      <option value="">{placeholder}</option>
      {Object.entries(groupedPackages).map(([category, categoryPackages]) => (
        <optgroup key={category} label={category}>
          {categoryPackages.map(pkg => (
            <option key={pkg.id} value={pkg.id}>
              {pkg.name}
              {(category === '1 on 1 Sessions' || category === '2 on 1 Sessions') && pkg.sessions_per_week && ` (${pkg.sessions_per_week}x/week)`}
              {showPrice && pkg.price && pkg.billing_frequency && ` - R${pkg.price}/${pkg.billing_frequency}`}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

export default GroupedPackageSelect
