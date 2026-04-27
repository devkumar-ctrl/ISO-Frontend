import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { risksApi, organizationsApi } from '../api/client'
import { AlertTriangle, Plus, Search, Edit2, Trash2, Eye, X, Filter, Shield, AlertCircle, CheckCircle, Clock } from 'lucide-react'

const riskCategories = [
  'Strategic',
  'Operational',
  'Financial',
  'Compliance',
  'Technical',
  'Physical',
  'Human Resources'
]

const likelihoodLevels = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost Certain']
const impactLevels = ['Negligible', 'Minor', 'Moderate', 'Major', 'Severe']
const riskStatuses = ['Identified', 'Mitigating', 'Managed', 'Closed']

function getRiskMatrixColor(likelihood, impact) {
  const matrix = {
    'Rare': { Negligible: 'bg-success', Minor: 'bg-success', Moderate: 'bg-warning', Major: 'bg-warning', Severe: 'bg-danger' },
    'Unlikely': { Negligible: 'bg-success', Minor: 'bg-success', Moderate: 'bg-warning', Major: 'bg-warning', Severe: 'bg-danger' },
    'Possible': { Negligible: 'bg-success', Minor: 'bg-warning', Moderate: 'bg-warning', Major: 'bg-danger', Severe: 'bg-danger' },
    'Likely': { Negligible: 'bg-warning', Minor: 'bg-warning', Moderate: 'bg-danger', Major: 'bg-danger', Severe: 'bg-danger' },
    'Almost Certain': { Negligible: 'bg-warning', Minor: 'bg-danger', Moderate: 'bg-danger', Major: 'bg-danger', Severe: 'bg-danger' }
  }
  return matrix[likelihood]?.[impact] || 'bg-zinc-600'
}

function getResidualRisk(residualRisk) {
  switch (residualRisk) {
    case 'Low': return 'bg-success/10 text-success'
    case 'Medium': return 'bg-warning/10 text-warning'
    case 'High': return 'bg-danger/10 text-danger'
    default: return 'bg-zinc-600/50 text-zinc-400'
  }
}

export default function RiskRegister() {
  const [risks, setRisks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingRisk, setEditingRisk] = useState(null)
  const [viewingRisk, setViewingRisk] = useState(false)
  const [selectedRisk, setSelectedRisk] = useState(null)
  const [organizations, setOrganizations] = useState([])
  const [selectedOrganizationId, setSelectedOrganizationId] = useState('')

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    likelihood: 'Possible',
    impact: 'Moderate',
    status: 'Identified',
    owner: '',
    residualRisk: 'Medium'
  })

  useEffect(() => {
    loadOrganizations()
  }, [])

  useEffect(() => {
    if (selectedOrganizationId) loadRisks(selectedOrganizationId)
  }, [selectedOrganizationId])

  const loadOrganizations = async () => {
    try {
      const data = await organizationsApi.getAll()
      const orgs = data.organizations || []
      setOrganizations(orgs)
      if (!selectedOrganizationId && orgs.length > 0) {
        setSelectedOrganizationId(orgs[0].id)
      }
    } catch (err) {
      setOrganizations([])
    }
  }

  const loadRisks = async (organizationId) => {
    setLoading(true)
    try {
      const data = await risksApi.getAll(organizationId)
      setRisks(data.risks || [])
    } catch (err) {
      setRisks([])
    } finally {
      setLoading(false)
    }
  }

  const calculateResidualRisk = (likelihood, impact) => {
    const scores = { 'Rare': 1, 'Unlikely': 2, 'Possible': 3, 'Likely': 4, 'Almost Certain': 5 }
    const impacts = { 'Negligible': 1, 'Minor': 2, 'Moderate': 3, 'Major': 4, 'Severe': 5 }
    const score = (scores[likelihood] || 3) * (impacts[impact] || 3)
    if (score <= 4) return 'Low'
    if (score <= 9) return 'Medium'
    return 'High'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const riskData = {
      ...formData,
      organization_id: selectedOrganizationId,
      residualRisk: calculateResidualRisk(formData.likelihood, formData.impact),
      createdDate: editingRisk?.createdDate || new Date().toISOString().split('T')[0]
    }
    try {
      if (editingRisk) {
        await risksApi.update(editingRisk.id, riskData)
      } else {
        await risksApi.create(riskData)
      }
      await loadRisks(selectedOrganizationId)
    } catch (err) {
      if (editingRisk) setRisks(prev => prev.map(r => r.id === editingRisk.id ? { ...r, ...riskData } : r))
    }
    closeModal()
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this risk?')) return
    try {
      await risksApi.delete(id)
    } catch (err) {}
    setRisks(prev => prev.filter(r => r.id !== id))
  }

  const openModal = (risk = null) => {
    if (risk) {
      setEditingRisk(risk)
      setFormData(risk)
    } else {
      setEditingRisk(null)
      setFormData({ title: '', description: '', category: '', likelihood: 'Possible', impact: 'Moderate', status: 'Identified', owner: '', residualRisk: 'Medium' })
    }
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingRisk(null)
  }

  const handleLikelihoodChange = (val) => {
    const residual = calculateResidualRisk(val, formData.impact)
    setFormData({ ...formData, likelihood: val, residualRisk: residual })
  }

  const handleImpactChange = (val) => {
    const residual = calculateResidualRisk(formData.likelihood, val)
    setFormData({ ...formData, impact: val, residualRisk: residual })
  }

  const filteredRisks = risks.filter(r => {
    const matchesSearch = r.title?.toLowerCase().includes(search.toLowerCase()) || 
                       r.description?.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = !filterCategory || r.category === filterCategory
    const matchesStatus = !filterStatus || r.status === filterStatus
    return matchesSearch && matchesCategory && matchesStatus
  })

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Closed': return <CheckCircle className="w-4 h-4" />
      case 'Managed': return <Shield className="w-4 h-4" />
      case 'Mitigating': return <Clock className="w-4 h-4" />
      default: return <AlertCircle className="w-4 h-4" />
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Risk Register</h1>
            <p className="text-zinc-500 mt-1">Track and manage organizational risks</p>
          </div>
          <button onClick={() => openModal()} className="btn-primary flex items-center space-x-2">
            <Plus className="w-4 h-4" />
            <span>New Risk</span>
          </button>
        </div>

        <div className="card p-4">
          <label className="block text-sm text-zinc-400 mb-2">Organization</label>
          <select className="input-field max-w-md" value={selectedOrganizationId} onChange={(e) => setSelectedOrganizationId(e.target.value)}>
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>{org.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search risks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-12"
            />
          </div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="input-field w-full sm:w-44"
          >
            <option value="">All Categories</option>
            {riskCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input-field w-full sm:w-40"
          >
            <option value="">All Status</option>
            {riskStatuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="grid gap-4">
          {loading ? (
            <div className="text-center py-12 text-zinc-500">Loading...</div>
          ) : filteredRisks.length === 0 ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-500">No risks found</p>
            </div>
          ) : (
            filteredRisks.map(risk => (
              <div key={risk.id} className="card p-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3">
                      <div className={`w-2 h-2 rounded-full mt-2 ${getRiskMatrixColor(risk.likelihood, risk.impact).replace('bg-', 'bg-')}`} style={{ backgroundColor: risk.likelihood === 'Almost Certain' && risk.impact === 'Severe' ? '#ef4444' : risk.likelihood === 'Likely' && risk.impact === 'Severe' ? '#ef4444' : risk.likelihood === 'Possible' && risk.impact === 'Major' ? '#ef4444' : risk.likelihood === 'Possible' && risk.impact === 'Moderate' ? '#eab308' : '#22c55e' }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-white">{risk.title}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getResidualRisk(risk.residualRisk)}`}>
                            {risk.residualRisk} Risk
                          </span>
                        </div>
                        <p className="text-sm text-zinc-400 mb-2">{risk.description}</p>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500">
                          <span className="flex items-center gap-1"><Filter className="w-3 h-3" />{risk.category}</span>
                          <span>L: {risk.likelihood}</span>
                          <span>I: {risk.impact}</span>
                          <span className="flex items-center gap-1">{getStatusIcon(risk.status)} {risk.status}</span>
                          <span>Owner: {risk.owner}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 lg:flex-shrink-0">
                    <button onClick={() => { setSelectedRisk(risk); setViewingRisk(true); }} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white">
                      <Eye className="w-5 h-5" />
                    </button>
                    <button onClick={() => openModal(risk)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white">
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button onClick={() => handleDelete(risk.id)} className="p-2 hover:bg-danger/10 rounded-lg text-zinc-400 hover:text-danger">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-xl font-semibold text-white">
                {editingRisk ? 'Edit Risk' : 'New Risk'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Risk Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field min-h-[80px]"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="input-field"
                    required
                  >
                    <option value="">Select Category</option>
                    {riskCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="input-field"
                  >
                    {riskStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Likelihood</label>
                  <select
                    value={formData.likelihood}
                    onChange={(e) => handleLikelihoodChange(e.target.value)}
                    className="input-field"
                  >
                    {likelihoodLevels.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Impact</label>
                  <select
                    value={formData.impact}
                    onChange={(e) => handleImpactChange(e.target.value)}
                    className="input-field"
                  >
                    {impactLevels.map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Residual Risk</label>
                  <select
                    value={formData.residualRisk}
                    onChange={(e) => setFormData({ ...formData, residualRisk: e.target.value })}
                    className="input-field"
                    disabled
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Risk Owner</label>
                <input
                  type="text"
                  value={formData.owner}
                  onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">
                  {editingRisk ? 'Update Risk' : 'Create Risk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingRisk && selectedRisk && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-xl font-semibold text-white">{selectedRisk.title}</h2>
              <button onClick={() => setViewingRisk(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getResidualRisk(selectedRisk.residualRisk)}`}>
                  {selectedRisk.residualRisk} Risk
                </span>
                <span className="px-3 py-1 bg-dark-700 rounded-full text-sm text-zinc-300">{selectedRisk.status}</span>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Likelihood</p>
                  <p className="text-white">{selectedRisk.likelihood}</p>
                </div>
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Impact</p>
                  <p className="text-white">{selectedRisk.impact}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-zinc-500 mb-1">Description</p>
                <p className="text-white">{selectedRisk.description}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Category</p>
                  <p className="text-white">{selectedRisk.category}</p>
                </div>
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Owner</p>
                  <p className="text-white">{selectedRisk.owner}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Created Date</p>
                  <p className="text-white">{selectedRisk.createdDate}</p>
                </div>
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Treated Date</p>
                  <p className="text-white">{selectedRisk.treatedDate || 'Not treated yet'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}