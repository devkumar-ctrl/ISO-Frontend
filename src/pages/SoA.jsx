import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { soaApi } from '../api/client'
import { CheckCircle, XCircle, AlertCircle, ChevronDown, ChevronRight, Search, Download, FileText, Filter, X } from 'lucide-react'

const soaControls = [
  { id: 'A.5.1', title: 'Policies for information security', category: 'Information Security Policies', applicable: true },
  { id: 'A.5.2', title: 'Review of policies', category: 'Information Security Policies', applicable: true },
  { id: 'A.6.1', title: 'Internal organization', category: 'Organization of Information Security', applicable: true },
  { id: 'A.6.2', title: 'Mobile devices and remote work', category: 'Organization of Information Security', applicable: true },
  { id: 'A.7.1', title: 'Prior to employment', category: 'Human Resource Security', applicable: true },
  { id: 'A.7.2', title: 'During employment', category: 'Human Resource Security', applicable: true },
  { id: 'A.7.3', title: 'Termination of employment', category: 'Human Resource Security', applicable: true },
  { id: 'A.8.1', title: 'Responsibility for assets', category: 'Asset Management', applicable: true },
  { id: 'A.8.2', title: 'Information classification', category: 'Asset Management', applicable: true },
  { id: 'A.9.1', title: 'Business use of information', category: 'Access Control', applicable: true },
  { id: 'A.9.2', title: 'User access management', category: 'Access Control', applicable: true },
  { id: 'A.9.3', title: 'User responsibilities', category: 'Access Control', applicable: true },
  { id: 'A.9.4', title: 'System and application access control', category: 'Access Control', applicable: true },
  { id: 'A.10.1', title: 'Cryptographic controls', category: 'Cryptography', applicable: true },
  { id: 'A.11.1', title: 'Secure areas', category: 'Physical and Environmental', applicable: true },
  { id: 'A.11.2', title: 'Equipment security', category: 'Physical and Environmental', applicable: true },
  { id: 'A.12.1', title: 'Operational procedures', category: 'Operations Security', applicable: true },
  { id: 'A.12.2', title: 'Protection from malware', category: 'Operations Security', applicable: true },
  { id: 'A.12.3', title: 'Backup', category: 'Operations Security', applicable: true },
  { id: 'A.12.4', title: 'Logging and monitoring', category: 'Operations Security', applicable: true },
  { id: 'A.13.1', title: 'Network security management', category: 'Communications Security', applicable: true },
  { id: 'A.13.2', title: 'Transfer of information', category: 'Communications Security', applicable: true },
  { id: 'A.14.1', title: 'Security requirements', category: 'System Acquisition & Development', applicable: true },
  { id: 'A.14.2', title: 'Security in development', category: 'System Acquisition & Development', applicable: false },
  { id: 'A.15.1', title: 'Supplier relationships', category: 'Supplier Relationships', applicable: true },
  { id: 'A.16.1', title: 'Incident management', category: 'Incident Management', applicable: true },
  { id: 'A.17.1', title: 'Business continuity', category: 'Business Continuity', applicable: true },
  { id: 'A.18.1', title: 'Compliance with legal requirements', category: 'Compliance', applicable: true },
  { id: 'A.18.2', title: 'Intellectual property rights', category: 'Compliance', applicable: true }
]

const categories = [...new Set(soaControls.map(c => c.category))]

const initialSoaData = soaControls.map(c => ({
  ...c,
  implemented: c.id.startsWith('A.5') || c.id.startsWith('A.6') || c.id.startsWith('A.7') || c.id.startsWith('A.8') || c.id.startsWith('A.9') || c.id.startsWith('A.11') || c.id.startsWith('A.12') || c.id.startsWith('A.13') || c.id.startsWith('A.16') || c.id.startsWith('A.17'),
  naReason: c.id === 'A.14.2' ? 'Not applicable for current systems' : '',
  exclusion: ''
}))

const statusConfig = {
  'Yes': { bg: 'bg-success/10', text: 'text-success', icon: CheckCircle },
  'No': { bg: 'bg-danger/10', text: 'text-danger', icon: XCircle },
  'N/A': { bg: 'bg-zinc-600/20', text: 'text-zinc-400', icon: AlertCircle }
}

export default function SoA() {
  const [controls, setControls] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterImplemented, setFilterImplemented] = useState('')
  const [expandedCategories, setExpandedCategories] = useState(categories)
  const [editingControl, setEditingControl] = useState(null)
  const [filterApplicable, setFilterApplicable] = useState('')

  useEffect(() => {
    loadControls()
  }, [])

  const loadControls = async () => {
    setLoading(true)
    try {
      const data = await soaApi.getAll()
      setControls(data.controls || [])
    } catch (err) {
      setControls(initialSoaData)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleImplemented = async (controlId) => {
    const newControls = controls.map(c => {
      if (c.id === controlId) {
        return { ...c, implemented: !c.implemented }
      }
      return c
    })
    setControls(newControls)
    try {
      await soaApi.update(controlId, { implemented: newControls.find(c => c.id === controlId).implemented })
    } catch (err) {}
  }

  const handleToggleApplicable = async (controlId, applicable) => {
    const newControls = controls.map(c => {
      if (c.id === controlId) {
        return { ...c, applicable, implemented: !applicable ? false : c.implemented }
      }
      return c
    })
    setControls(newControls)
    try {
      await soaApi.update(controlId, { applicable, implemented: applicable && newControls.find(c => c.id === controlId)?.implemented })
    } catch (err) {}
  }

  const toggleCategory = (category) => {
    setExpandedCategories(prev => 
      prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category]
    )
  }

  const filteredControls = controls.filter(c => {
    const matchesSearch = c.title?.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = !filterCategory || c.category === filterCategory
    const matchesImplemented = !filterImplemented || 
      (filterImplemented === 'implemented' && c.implemented) ||
      (filterImplemented === 'notImplemented' && !c.implemented && c.applicable)
    const matchesApplicable = !filterApplicable ||
      (filterApplicable === 'applicable' && c.applicable) ||
      (filterApplicable === 'notApplicable' && !c.applicable)
    return matchesSearch && matchesCategory && matchesImplemented && matchesApplicable
  })

  const groupedByCategory = categories.reduce((acc, cat) => {
    const catControls = filteredControls.filter(c => c.category === cat)
    if (catControls.length > 0) acc[cat] = catControls
    return acc
  }, {})

  const totalControls = controls.filter(c => c.applicable).length
  const implemented = controls.filter(c => c.implemented && c.applicable).length
  const notApplicable = controls.filter(c => !c.applicable).length
  const applicableNotImplemented = controls.filter(c => !c.implemented && c.applicable).length

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Statement of Applicability</h1>
            <p className="text-zinc-500 mt-1">Control documentation & exclusions</p>
          </div>
          <button className="btn-primary flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-white">{controls.length}</p>
            <p className="text-sm text-zinc-500">Total Controls</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-success">{implemented}</p>
            <p className="text-sm text-zinc-500">Implemented</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-warning">{applicableNotImplemented}</p>
            <p className="text-sm text-zinc-500">Not Implemented</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-zinc-400">{notApplicable}</p>
            <p className="text-sm text-zinc-500">Excluded (N/A)</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search controls..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-12"
            />
          </div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="input-field w-full sm:w-48"
          >
            <option value="">All Categories</option>
            {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
          <select
            value={filterImplemented}
            onChange={(e) => setFilterImplemented(e.target.value)}
            className="input-field w-full sm:w-40"
          >
            <option value="">Implementation</option>
            <option value="implemented">Implemented</option>
            <option value="notImplemented">Not Implemented</option>
          </select>
          <select
            value={filterApplicable}
            onChange={(e) => setFilterApplicable(e.target.value)}
            className="input-field w-full sm:w-40"
          >
            <option value="">Applicability</option>
            <option value="applicable">Applicable</option>
            <option value="notApplicable">Excluded</option>
          </select>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-zinc-500">Loading...</div>
          ) : Object.keys(groupedByCategory).length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-500">No controls found</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {Object.entries(groupedByCategory).map(([category, catControls]) => (
                <div key={category}>
                  <button
                    onClick={() => toggleCategory(category)}
                    className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition"
                  >
                    <div className="flex items-center gap-3">
                      {expandedCategories.includes(category) ? 
                        <ChevronDown className="w-5 h-5 text-zinc-400" /> : 
                        <ChevronRight className="w-5 h-5 text-zinc-400" />
                      }
                      <h3 className="font-semibold text-white">{category}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-success">{catControls.filter(c => c.implemented).length}</span>
                      <span className="text-zinc-600">/</span>
                      <span className="text-xs text-zinc-400">{catControls.length}</span>
                    </div>
                  </button>
                  {expandedCategories.includes(category) && (
                    <div className="bg-dark-800/50">
                      {catControls.map(control => {
                        const status = control.applicable ? (control.implemented ? 'Yes' : 'No') : 'N/A'
                        const config = statusConfig[status]
                        const StatusIcon = config.icon
                        return (
                          <div key={control.id} className="flex items-center justify-between px-6 py-3 border-t border-white/5">
                            <div className="flex items-center gap-4 min-w-0 flex-1">
                              <span className="text-sm font-mono text-primary w-16">{control.id}</span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-white truncate">{control.title}</p>
                                {control.naReason && <p className="text-xs text-zinc-500 truncate">{control.naReason}</p>}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {!control.applicable ? (
                                <select
                                  value="applicable"
                                  onChange={(e) => handleToggleApplicable(control.id, e.target.value === 'applicable')}
                                  onClick={(e) => {
                                    if (e.target.value === 'notApplicable') {
                                      handleToggleApplicable(control.id, false)
                                    } else {
                                      handleToggleApplicable(control.id, true)
                                    }
                                  }}
                                  className="text-xs py-1 px-2 rounded bg-dark-700 text-zinc-400 cursor-pointer"
                                >
                                  <option value="applicable">Applicable</option>
                                  <option value="notApplicable">Excluded</option>
                                </select>
                              ) : (
                                <button
                                  onClick={() => handleToggleImplemented(control.id)}
                                  className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${config.bg} ${config.text}`}
                                >
                                  <StatusIcon className="w-3 h-3" />
                                  {status}
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}