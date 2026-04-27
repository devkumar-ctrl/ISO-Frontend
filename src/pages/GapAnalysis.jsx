import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { gapsApi } from '../api/client'
import { BarChart3, CheckCircle, XCircle, AlertCircle, ChevronDown, ChevronRight, Filter, Download, PieChart } from 'lucide-react'

const controlDomains = [
  { id: 'A.5', name: 'Information Security Policies', controls: ['A.5.1', 'A.5.2'] },
  { id: 'A.6', name: 'Organization of Information Security', controls: ['A.6.1', 'A.6.2'] },
  { id: 'A.7', name: 'Human Resource Security', controls: ['A.7.1', 'A.7.2', 'A.7.3'] },
  { id: 'A.8', name: 'Asset Management', controls: ['A.8.1', 'A.8.2'] },
  { id: 'A.9', name: 'Access Control', controls: ['A.9.1', 'A.9.2', 'A.9.3', 'A.9.4'] },
  { id: 'A.10', name: 'Cryptography', controls: ['A.10.1'] },
  { id: 'A.11', name: 'Physical and Environmental', controls: ['A.11.1', 'A.11.2'] },
  { id: 'A.12', name: 'Operations Security', controls: ['A.12.1', 'A.12.2', 'A.12.3', 'A.12.4'] },
  { id: 'A.13', name: 'Communications Security', controls: ['A.13.1', 'A.13.2'] },
  { id: 'A.14', name: 'System Acquisition & Development', controls: ['A.14.1', 'A.14.2', 'A.14.3'] },
  { id: 'A.15', name: 'Supplier Relationships', controls: ['A.15.1', 'A.15.2'] },
  { id: 'A.16', name: 'Incident Management', controls: ['A.16.1'] },
  { id: 'A.17', name: 'Business Continuity', controls: ['A.17.1', 'A.17.2'] },
  { id: 'A.18', name: 'Compliance', controls: ['A.18.1', 'A.18.2'] }
]

const initialGaps = [
  { id: 'A.5.1', control: 'A.5.1', title: 'Policies for information security', status: 'Implemented', score: 100, evidence: 'ISP-001 v2.1', notes: 'Approved by CISO and published' },
  { id: 'A.5.2', control: 'A.5.2', title: 'Review of policies', status: 'Implemented', score: 85, evidence: 'Annual review done', notes: 'Last review: Jan 2024' },
  { id: 'A.6.1', control: 'A.6.1', title: 'Internal organization', status: 'Partial', score: 60, evidence: 'Org chart exists', notes: 'Need to define roles more clearly' },
  { id: 'A.6.2', control: 'A.6.2', title: 'Mobile devices and remote work', status: 'Not Implemented', score: 20, evidence: '', notes: 'Policy in draft phase' },
  { id: 'A.7.1', control: 'A.7.1', title: 'Prior to employment', status: 'Implemented', score: 90, evidence: 'Background check process', notes: 'Good coverage' },
  { id: 'A.7.2', control: 'A.7.2', title: 'During employment', status: 'Implemented', score: 75, evidence: 'Training records', notes: 'Annual training mandatory' },
  { id: 'A.8.1', control: 'A.8.1', title: 'Responsibility for assets', status: 'Implemented', score: 95, evidence: 'Asset register', notes: 'Fully maintained' },
  { id: 'A.8.2', control: 'A.8.2', title: 'Information classification', status: 'Partial', score: 45, evidence: 'Draft policy', notes: 'Needs final approval' },
  { id: 'A.9.1', control: 'A.9.1', title: 'Access control policy', status: 'Partial', score: 50, evidence: 'Draft policy', notes: 'Being updated' },
  { id: 'A.9.2', control: 'A.9.2', title: 'User access management', status: 'Implemented', score: 80, evidence: 'IAM system', notes: '' },
  { id: 'A.10.1', control: 'A.10.1', title: 'Cryptographic controls', status: 'Partial', score: 40, evidence: '', notes: 'Need encryption policy' },
  { id: 'A.11.1', control: 'A.11.1', title: 'Secure areas', status: 'Implemented', score: 85, evidence: 'Badge access', notes: '' },
  { id: 'A.12.1', control: 'A.12.1', title: 'Operational procedures', status: 'Implemented', score: 90, evidence: 'SOPs documented', notes: '' },
  { id: 'A.12.2', control: 'A.12.2', title: 'Protection from malware', status: 'Implemented', score: 95, evidence: 'EDR in place', notes: '' },
  { id: 'A.12.3', control: 'A.12.3', title: 'Backup', status: 'Partial', score: 55, evidence: 'Partial backup', notes: 'Need offsite backup' },
  { id: 'A.16.1', control: 'A.16.1', title: 'Incident management', status: 'Partial', score: 50, evidence: 'Basic process', notes: 'Need formal process' },
  { id: 'A.17.1', control: 'A.17.1', title: 'Business continuity', status: 'Partial', score: 35, evidence: 'Draft BCP', notes: 'Needs testing' },
  { id: 'A.18.1', control: 'A.18.1', title: 'Compliance with legal', status: 'Implemented', score: 80, evidence: 'Legal register', notes: '' }
]

const statusColors = {
  'Implemented': { bg: 'bg-success/10', text: 'text-success', icon: CheckCircle },
  'Partial': { bg: 'bg-warning/10', text: 'text-warning', icon: AlertCircle },
  'Not Implemented': { bg: 'bg-danger/10', text: 'text-danger', icon: XCircle }
}

export default function GapAnalysis() {
  const [gaps, setGaps] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedDomains, setExpandedDomains] = useState(['A.5', 'A.8', 'A.9'])
  const [filterStatus, setFilterStatus] = useState('')
  const [filterDomain, setFilterDomain] = useState('')

  useEffect(() => {
    loadGaps()
  }, [])

  const loadGaps = async () => {
    setLoading(true)
    try {
      const data = await gapsApi.getAll()
      setGaps(data.gaps || [])
    } catch (err) {
      setGaps(initialGaps)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async (controlId, status) => {
    const score = status === 'Implemented' ? 100 : status === 'Partial' ? 50 : 0
    const newGaps = gaps.map(g => 
      g.control === controlId ? { ...g, status, score, notes: g.notes || '' } : g
    )
    setGaps(newGaps)
    try {
      await gapsApi.update(controlId, { status, score })
    } catch (err) {}
  }

  const toggleDomain = (domainId) => {
    setExpandedDomains(prev => 
      prev.includes(domainId) ? prev.filter(d => d !== domainId) : [...prev, domainId]
    )
  }

  const filteredGaps = gaps.filter(g => {
    const matchesStatus = !filterStatus || g.status === filterStatus
    const matchesDomain = !filterDomain || g.control.startsWith(filterDomain.replace('.', ''))
    return matchesStatus && matchesDomain
  })

  const domainGaps = controlDomains.map(domain => ({
    ...domain,
    gaps: filteredGaps.filter(g => domain.controls.includes(g.control))
  })).filter(d => d.gaps.length > 0 || !filterDomain)

  const totalControls = gaps.length
  const implemented = gaps.filter(g => g.status === 'Implemented').length
  const partial = gaps.filter(g => g.status === 'Partial').length
  const notImplemented = gaps.filter(g => g.status === 'Not Implemented').length
  const avgScore = totalControls > 0 ? Math.round(gaps.reduce((sum, g) => sum + g.score, 0) / totalControls) : 0

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Gap Analysis</h1>
            <p className="text-zinc-500 mt-1">ISO 27001 compliance gaps</p>
          </div>
          <div className="flex gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input-field w-36"
            >
              <option value="">All Status</option>
              <option value="Implemented">Implemented</option>
              <option value="Partial">Partial</option>
              <option value="Not Implemented">Not Implemented</option>
            </select>
            <select
              value={filterDomain}
              onChange={(e) => setFilterDomain(e.target.value)}
              className="input-field w-40"
            >
              <option value="">All Domains</option>
              {controlDomains.map(d => <option key={d.id} value={d.id}>{d.id}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-white">{totalControls}</p>
            <p className="text-sm text-zinc-500">Total Controls</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-success">{implemented}</p>
            <p className="text-sm text-zinc-500">Implemented</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-warning">{partial}</p>
            <p className="text-sm text-zinc-500">Partial</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-danger">{notImplemented}</p>
            <p className="text-sm text-zinc-500">Not Implemented</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-primary">{avgScore}%</p>
            <p className="text-sm text-zinc-500">Avg Score</p>
          </div>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-zinc-500">Loading...</div>
          ) : (
            <div className="divide-y divide-white/5">
              {domainGaps.map(domain => (
                <div key={domain.id}>
                  <button
                    onClick={() => toggleDomain(domain.id)}
                    className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition"
                  >
                    <div className="flex items-center gap-3">
                      {expandedDomains.includes(domain.id) ? 
                        <ChevronDown className="w-5 h-5 text-zinc-400" /> : 
                        <ChevronRight className="w-5 h-5 text-zinc-400" />
                      }
                      <div>
                        <h3 className="font-semibold text-white">{domain.id} {domain.name}</h3>
                        <p className="text-sm text-zinc-500">{domain.gaps.length} controls</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex gap-2">
                        {domain.gaps.filter(g => g.status === 'Implemented').length > 0 && (
                          <span className="text-xs text-success">{domain.gaps.filter(g => g.status === 'Implemented').length}</span>
                        )}
                        {domain.gaps.filter(g => g.status === 'Partial').length > 0 && (
                          <span className="text-xs text-warning">{domain.gaps.filter(g => g.status === 'Partial').length}</span>
                        )}
                        {domain.gaps.filter(g => g.status === 'Not Implemented').length > 0 && (
                          <span className="text-xs text-danger">{domain.gaps.filter(g => g.status === 'Not Implemented').length}</span>
                        )}
                      </div>
                    </div>
                  </button>
                  {expandedDomains.includes(domain.id) && (
                    <div className="bg-dark-800/50">
                      {domain.gaps.map(gap => {
                        const colors = statusColors[gap.status]
                        const StatusIcon = colors?.icon || AlertCircle
                        return (
                          <div key={gap.id} className="flex items-center justify-between px-6 py-3 border-t border-white/5">
                            <div className="flex items-center gap-4 min-w-0 flex-1">
                              <span className="text-sm font-mono text-zinc-400 w-16">{gap.control}</span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-white truncate">{gap.title}</p>
                                {gap.notes && <p className="text-xs text-zinc-500 truncate">{gap.notes}</p>}
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <select
                                value={gap.status}
                                onChange={(e) => handleUpdateStatus(gap.control, e.target.value)}
                                className={`text-xs py-1 px-2 rounded border-0 focus:ring-0 cursor-pointer ${colors?.bg} ${colors?.text}`}
                                style={{ backgroundColor: gap.status === 'Implemented' ? 'rgba(34, 197, 94, 0.1)' : gap.status === 'Partial' ? 'rgba(234, 179, 8, 0.1)' : 'rgba(239, 68, 68, 0.1)' }}
                              >
                                <option value="Implemented">Implemented</option>
                                <option value="Partial">Partial</option>
                                <option value="Not Implemented">Not Implemented</option>
                              </select>
                              <span className="text-xs text-zinc-500 w-12 text-right">{gap.score}%</span>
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