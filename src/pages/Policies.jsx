import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { organizationsApi, policiesApi } from '../api/client'
import { FileText, Upload, Search, Edit2, Trash2, Eye, X, Clock, Filter } from 'lucide-react'

const policyCategories = [
  'Information Security',
  'Access Control',
  'Cryptography',
  'Physical Security',
  'Operations Security',
  'Communications Security',
  'Acquisition & Development',
  'Supplier Relationships',
  'Incident Management',
  'Business Continuity',
  'Compliance'
]

const policyStatus = ['Draft', 'Under Review', 'Approved', 'Published']

export default function Policies() {
  const [organizations, setOrganizations] = useState([])
  const [selectedOrganizationId, setSelectedOrganizationId] = useState('')
  const [uploadTargets, setUploadTargets] = useState([])
  const [policies, setPolicies] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingPolicy, setEditingPolicy] = useState(null)
  const [viewingPolicy, setViewingPolicy] = useState(null)

  const [formData, setFormData] = useState({
    organization_id: '',
    title: '',
    category: '',
    status: 'Draft',
    version: '1.0',
    description: '',
    file: null,
    target_user_name: ''
  })

  useEffect(() => {
    loadOrganizations()
  }, [])

  useEffect(() => {
    if (!selectedOrganizationId) return
    loadPolicies(selectedOrganizationId)
    loadUploadTargets(selectedOrganizationId)
  }, [selectedOrganizationId])

  const loadOrganizations = async () => {
    setLoading(true)
    try {
      const data = await organizationsApi.getAll()
      const list = data.organizations || []
      setOrganizations(list)
      if (list.length > 0) {
        setSelectedOrganizationId(list[0].org_id)
      }
    } catch (err) {
      setOrganizations([])
      setPolicies([])
    } finally {
      setLoading(false)
    }
  }

  const loadUploadTargets = async (organizationId) => {
    try {
      const data = await policiesApi.getUploadTargets(organizationId)
      setUploadTargets(data.users || [])
    } catch (err) {
      setUploadTargets([])
    }
  }

  const loadPolicies = async (organizationId) => {
    setLoading(true)
    try {
      const data = await policiesApi.getAll(organizationId)
      setPolicies(data.policies || [])
    } catch (err) {
      setPolicies([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingPolicy) {
        await policiesApi.update(editingPolicy.id, formData)
      } else {
        if (!formData.file) throw new Error('Please select a policy file')
        await policiesApi.upload({
          ...formData,
          organization_id: selectedOrganizationId
        })
      }
      await loadPolicies(selectedOrganizationId)
    } catch (err) {
      alert(err?.message || 'Unable to save policy')
    }
    closeModal()
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this policy?')) return
    try {
      await policiesApi.delete(id)
    } catch (err) {}
    setPolicies(prev => prev.filter(p => p.id !== id))
  }

  const handleDeleteAll = async () => {
    if (!selectedOrganizationId) return
    if (!confirm('Delete all policies for selected organization?')) return
    try {
      await policiesApi.deleteAll(selectedOrganizationId)
      setPolicies([])
    } catch (err) {
      alert(err?.message || 'Unable to delete all policies')
    }
  }

  const openModal = (policy = null) => {
    if (policy) {
      setEditingPolicy(policy)
      setFormData({
        ...policy,
        organization_id: policy.organization_id || selectedOrganizationId,
        file: null,
        target_user_name: policy.owner || ''
      })
    } else {
      setEditingPolicy(null)
      setFormData({
        organization_id: selectedOrganizationId,
        title: '',
        category: 'Information Security',
        status: 'Draft',
        version: '1.0',
        description: '',
        file: null,
        target_user_name: uploadTargets[0]?.name || ''
      })
    }
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingPolicy(null)
  }

  const filteredPolicies = policies.filter(p => {
    const matchesSearch = p.title?.toLowerCase().includes(search.toLowerCase()) || 
                         p.description?.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = !filterCategory || p.category === filterCategory
    const matchesStatus = !filterStatus || p.status === filterStatus
    return matchesSearch && matchesCategory && matchesStatus
  })

  const getStatusColor = (status) => {
    switch (status) {
      case 'Published': return 'bg-success/10 text-success'
      case 'Approved': return 'bg-primary/10 text-primary'
      case 'Under Review': return 'bg-warning/10 text-warning'
      default: return 'bg-zinc-600/50 text-zinc-400'
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Policies</h1>
            <p className="text-zinc-500 mt-1">Upload and manage policy documents</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleDeleteAll} className="btn-secondary text-danger border-danger/30">
              Delete All
            </button>
            <button onClick={() => openModal()} className="btn-primary flex items-center space-x-2">
              <Upload className="w-4 h-4" />
              <span>Upload Policy</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <select
            value={selectedOrganizationId}
            onChange={(e) => setSelectedOrganizationId(e.target.value)}
            className="input-field w-full sm:w-72"
          >
            <option value="">Select Organization</option>
            {organizations.map((org) => (
              <option key={org.org_id} value={org.org_id}>{org.org_name || org.org_id}</option>
            ))}
          </select>
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search policies..."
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
            {policyCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input-field w-full sm:w-40"
          >
            <option value="">All Status</option>
            {policyStatus.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="grid gap-4">
          {loading ? (
            <div className="text-center py-12 text-zinc-500">Loading...</div>
          ) : filteredPolicies.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-500">No policies found</p>
            </div>
          ) : (
            filteredPolicies.map(policy => (
              <div key={policy.id} className="card p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="w-5 h-5 text-primary flex-shrink-0" />
                      <h3 className="font-semibold text-white truncate">{policy.title}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(policy.status)}`}>
                        {policy.status}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-400 line-clamp-2">{policy.description}</p>
                    <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-zinc-500">
                      <span className="flex items-center gap-1"><Filter className="w-4 h-4" />{policy.category}</span>
                      <span>v{policy.version}</span>
                      <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{policy.lastUpdated}</span>
                      <span>User: {policy.owner || 'Unassigned'}</span>
                      {policy.document_url && (
                        <a href={policy.document_url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                          View file
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 lg:flex-shrink-0">
                    <button onClick={() => setViewingPolicy(policy)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white">
                      <Eye className="w-5 h-5" />
                    </button>
                    <button onClick={() => openModal(policy)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white">
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button onClick={() => handleDelete(policy.id)} className="p-2 hover:bg-danger/10 rounded-lg text-zinc-400 hover:text-danger">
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
                {editingPolicy ? 'Edit Policy' : 'Upload Policy'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Policy File</label>
                <input
                  type="file"
                  onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || null })}
                  className="input-field"
                  required={!editingPolicy}
                />
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Policy Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="input-field"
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
                    {policyCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="input-field"
                  >
                    {policyStatus.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Version</label>
                  <input
                    type="text"
                    value={formData.version}
                    onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Upload As User</label>
                  <select
                    value={formData.target_user_name}
                    onChange={(e) => setFormData({ ...formData, target_user_name: e.target.value })}
                    className="input-field"
                    required
                  >
                    <option value="">Select user</option>
                    {uploadTargets.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name}{u.organization_name ? ` (${u.organization_name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field min-h-[100px]"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">
                  {editingPolicy ? 'Update Policy' : 'Upload Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingPolicy && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-xl font-semibold text-white">{viewingPolicy.title}</h2>
              <button onClick={() => setViewingPolicy(null)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap gap-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(viewingPolicy.status)}`}>
                  {viewingPolicy.status}
                </span>
                <span className="px-3 py-1 bg-dark-700 rounded-full text-sm text-zinc-300">v{viewingPolicy.version}</span>
              </div>
              <div>
                <p className="text-sm text-zinc-500 mb-1">Category</p>
                <p className="text-white">{viewingPolicy.category}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-500 mb-1">Uploaded As User</p>
                <p className="text-white">{viewingPolicy.owner}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-500 mb-1">Last Updated</p>
                <p className="text-white">{viewingPolicy.lastUpdated}</p>
              </div>
              {viewingPolicy.document_url && (
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Document</p>
                  <a href={viewingPolicy.document_url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                    Open uploaded policy file
                  </a>
                </div>
              )}
              <div>
                <p className="text-sm text-zinc-500 mb-1">Description</p>
                <p className="text-white">{viewingPolicy.description}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}