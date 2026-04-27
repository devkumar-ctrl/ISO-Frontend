import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { evidenceApi, organizationsApi } from '../api/client'
import { FolderOpen, Upload, Search, FileText, Image, File, Download, Trash2, Eye, X, Filter, Clock, User, LinkIcon, FileIcon, CheckCircle, AlertCircle } from 'lucide-react'

const controlReferences = [
  'A.5.1', 'A.5.2', 'A.6.1', 'A.6.2', 'A.7.1', 'A.7.2', 'A.7.3', 'A.8.1', 'A.8.2',
  'A.9.1', 'A.9.2', 'A.9.3', 'A.9.4', 'A.10.1', 'A.11.1', 'A.11.2', 'A.12.1', 'A.12.2',
  'A.12.3', 'A.12.4', 'A.13.1', 'A.13.2', 'A.14.1', 'A.14.2', 'A.15.1', 'A.16.1', 'A.17.1', 'A.18.1', 'A.18.2'
]

const fileTypes = {
  'pdf': { icon: FileText, color: 'text-danger' },
  'doc': { icon: FileText, color: 'text-primary' },
  'docx': { icon: FileText, color: 'text-primary' },
  'xls': { icon: FileText, color: 'text-success' },
  'xlsx': { icon: FileText, color: 'text-success' },
  'ppt': { icon: FileText, color: 'text-warning' },
  'pptx': { icon: FileText, color: 'text-warning' },
  'jpg': { icon: Image, color: 'text-accent' },
  'jpeg': { icon: Image, color: 'text-accent' },
  'png': { icon: Image, color: 'text-accent' },
  'gif': { icon: Image, color: 'text-accent' },
  'zip': { icon: FolderOpen, color: 'text-zinc-400' },
  'rar': { icon: FolderOpen, color: 'text-zinc-400' }
}

export default function Evidence() {
  const [evidence, setEvidence] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterControl, setFilterControl] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [viewingFile, setViewingFile] = useState(null)
  const [organizations, setOrganizations] = useState([])
  const [selectedOrganizationId, setSelectedOrganizationId] = useState('')

  const [uploadData, setUploadData] = useState({
    controlId: '',
    description: ''
  })
  const [file, setFile] = useState(null)

  useEffect(() => {
    loadOrganizations()
  }, [])

  useEffect(() => {
    if (selectedOrganizationId) loadEvidence(selectedOrganizationId)
  }, [selectedOrganizationId])

  const loadOrganizations = async () => {
    try {
      const data = await organizationsApi.getAll()
      const orgs = data.organizations || []
      setOrganizations(orgs)
      if (!selectedOrganizationId && orgs.length > 0) {
        setSelectedOrganizationId(orgs[0].id)
      }
    } catch {
      setOrganizations([])
    }
  }

  const loadEvidence = async (organizationId) => {
    setLoading(true)
    try {
      const data = await evidenceApi.getAll(organizationId)
      setEvidence(data.evidence || [])
    } catch (err) {
      setEvidence([])
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file || !uploadData.controlId) return

    setUploading(true)
    try {
      await evidenceApi.upload(file, selectedOrganizationId, uploadData.controlId, uploadData.description)
      await loadEvidence(selectedOrganizationId)
    } catch (err) {
      const newFile = {
        id: Date.now(),
        name: file.name,
        controlId: uploadData.controlId,
        type: file.name.split('.').pop(),
        size: formatFileSize(file.size),
        uploadedBy: 'Current User',
        uploadDate: new Date().toISOString().split('T')[0],
        status: 'Pending'
      }
      setEvidence(prev => [...prev, newFile])
    }
    setShowUpload(false)
    setFile(null)
    setUploadData({ controlId: '', description: '' })
    setUploading(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this evidence?')) return
    try {
      await evidenceApi.delete(id)
    } catch (err) {}
    setEvidence(prev => prev.filter(e => e.id !== id))
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setDragActive(true)
  }

  const handleDragLeave = () => {
    setDragActive(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) setFile(droppedFile)
  }

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) setFile(selectedFile)
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const getFileIcon = (type) => {
    const config = fileTypes[type?.toLowerCase()]
    const Icon = config?.icon || FileIcon
    return <Icon className={`w-5 h-5 ${config?.color || 'text-zinc-400'}`} />
  }

  const filteredEvidence = evidence.filter(e => {
    const matchesSearch = e.name?.toLowerCase().includes(search.toLowerCase())
    const matchesControl = !filterControl || e.controlId === filterControl
    const matchesStatus = !filterStatus || e.status === filterStatus
    return matchesSearch && matchesControl && matchesStatus
  })

  const totalSize = formatFileSize(evidence.reduce((sum, e) => sum + Number(e.size || 0), 0))

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Evidence</h1>
            <p className="text-zinc-500 mt-1">Upload and manage evidence</p>
          </div>
          <button onClick={() => setShowUpload(true)} className="btn-primary flex items-center space-x-2">
            <Upload className="w-4 h-4" />
            <span>Upload Evidence</span>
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

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-white">{evidence.length}</p>
            <p className="text-sm text-zinc-500">Total Files</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-success">{evidence.filter(e => e.status === 'Verified').length}</p>
            <p className="text-sm text-zinc-500">Verified</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-warning">{evidence.filter(e => e.status === 'Pending').length}</p>
            <p className="text-sm text-zinc-500">Pending Review</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-3xl font-bold text-zinc-400">{totalSize}</p>
            <p className="text-sm text-zinc-500">Total Size</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search evidence..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-12"
            />
          </div>
          <select
            value={filterControl}
            onChange={(e) => setFilterControl(e.target.value)}
            className="input-field w-full sm:w-36"
          >
            <option value="">All Controls</option>
            {controlReferences.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input-field w-full sm:w-36"
          >
            <option value="">All Status</option>
            <option value="Verified">Verified</option>
            <option value="Pending">Pending</option>
          </select>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-zinc-500">Loading...</div>
          ) : filteredEvidence.length === 0 ? (
            <div className="text-center py-12">
              <FolderOpen className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
              <p className="text-zinc-500">No evidence found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-dark-800/50">
                  <tr>
                    <th className="text-left p-4 text-sm font-medium text-zinc-400">File</th>
                    <th className="text-left p-4 text-sm font-medium text-zinc-400">Control</th>
                    <th className="text-left p-4 text-sm font-medium text-zinc-400">Size</th>
                    <th className="text-left p-4 text-sm font-medium text-zinc-400">Uploaded</th>
                    <th className="text-left p-4 text-sm font-medium text-zinc-400">Status</th>
                    <th className="text-right p-4 text-sm font-medium text-zinc-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredEvidence.map(file => (
                    <tr key={file.id} className="hover:bg-white/5">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {getFileIcon(file.type)}
                          <div>
                            <p className="text-sm text-white">{file.name}</p>
                            <p className="text-xs text-zinc-500">{file.uploadedBy}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-sm text-primary font-mono">{file.controlId}</span>
                      </td>
                      <td className="p-4">
                        <span className="text-sm text-zinc-400">{formatFileSize(Number(file.size || 0))}</span>
                      </td>
                      <td className="p-4">
                        <span className="text-sm text-zinc-400">{file.uploadDate}</span>
                      </td>
                      <td className="p-4">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          file.status === 'Verified' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                        }`}>
                          {file.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => setViewingFile(file)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white">
                            <Eye className="w-4 h-4" />
                          </button>
                          <button className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white">
                            <Download className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(file.id)} className="p-2 hover:bg-danger/10 rounded-lg text-zinc-400 hover:text-danger">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showUpload && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-xl font-semibold text-white">Upload Evidence</h2>
              <button onClick={() => setShowUpload(false)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <form onSubmit={handleUpload} className="p-6 space-y-5">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition ${
                  dragActive ? 'border-primary bg-primary/5' : 'border-dark-600'
                }`}
              >
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-upload"
                />
                {file ? (
                  <div className="flex items-center justify-center gap-3">
                    {getFileIcon(file.name.split('.').pop())}
                    <div>
                      <p className="text-white">{file.name}</p>
                      <p className="text-xs text-zinc-500">{formatFileSize(file.size)}</p>
                    </div>
                    <button type="button" onClick={() => setFile(null)} className="p-1 hover:bg-white/5 rounded">
                      <X className="w-4 h-4 text-zinc-400" />
                    </button>
                  </div>
                ) : (
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload className="w-10 h-10 text-zinc-500 mx-auto mb-3" />
                    <p className="text-white mb-1">Drop files here or click to upload</p>
                    <p className="text-xs text-zinc-500">PDF, DOC, XLS, PNG, JPG (max 10MB)</p>
                  </label>
                )}
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Control Reference</label>
                <select
                  value={uploadData.controlId}
                  onChange={(e) => setUploadData({ ...uploadData, controlId: e.target.value })}
                  className="input-field"
                  required
                >
                  <option value="">Select Control</option>
                  {controlReferences.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Description (Optional)</label>
                <textarea
                  value={uploadData.description}
                  onChange={(e) => setUploadData({ ...uploadData, description: e.target.value })}
                  className="input-field min-h-[80px]"
                  placeholder="Describe this evidence..."
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowUpload(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={!file || !uploadData.controlId || uploading} className="btn-primary disabled:opacity-50">
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingFile && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-xl font-semibold text-white">Evidence Details</h2>
              <button onClick={() => setViewingFile(null)} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 p-4 bg-dark-700/50 rounded-xl">
                {getFileIcon(viewingFile.type)}
                <div>
                  <p className="text-white font-medium">{viewingFile.name}</p>
                  <p className="text-sm text-zinc-500">{formatFileSize(Number(viewingFile.size || 0))}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Control Reference</p>
                  <p className="text-white font-mono">{viewingFile.controlId}</p>
                </div>
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Status</p>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    viewingFile.status === 'Verified' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                  }`}>
                    {viewingFile.status}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Uploaded By</p>
                  <p className="text-white">{viewingFile.uploadedBy}</p>
                </div>
                <div>
                  <p className="text-sm text-zinc-500 mb-1">Upload Date</p>
                  <p className="text-white">{viewingFile.uploadDate}</p>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button className="btn-secondary flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Download
                </button>
                <button onClick={() => setViewingFile(null)} className="btn-primary">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}