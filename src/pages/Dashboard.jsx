import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import { Shield, ClipboardList, FileText, AlertTriangle, ListChecks, Kanban } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiBaseUrl } from '../lib/apiBase'

const API_BASE = getApiBaseUrl()

function authHeaders(extra = {}) {
  const token = localStorage.getItem('itc_token')
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra
  }
}

export default function Dashboard() {
  const { user } = useAuth()
  const [clients, setClients] = useState([])
  const [selectedClient, setSelectedClient] = useState('')
  const [error, setError] = useState('')

  const loadDashboard = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/gap/dashboard`, {
        headers: authHeaders({ 'x-user-id': user?.id || 'anonymous' })
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error || 'Unable to load dashboard data')
      setClients(data.clients || [])
      if (!selectedClient && data.clients?.length) setSelectedClient(data.clients[0].org_id)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [user?.id])

  const active = useMemo(
    () => clients.find((c) => c.org_id === selectedClient) || clients[0],
    [clients, selectedClient]
  )

  const stats = [
    { label: 'Compliance Score', value: `${Math.max(0, 100 - Math.round((active?.summary?.criticalGaps || 0) * 5))}%`, icon: Shield, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Assessments', value: String(active?.summary?.controls || 0), icon: ClipboardList, color: 'text-accent', bg: 'bg-accent/10' },
    { label: 'Avg Maturity', value: String(active?.summary?.averageMaturity || 0), icon: FileText, color: 'text-warning', bg: 'bg-warning/10' },
    { label: 'Critical Gaps', value: String(active?.summary?.criticalGaps || 0), icon: AlertTriangle, color: 'text-danger', bg: 'bg-danger/10' },
  ]

  const updateControl = async (control, patch) => {
    await fetch(`${API_BASE}/api/gap/dashboard/control`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        organization_id: active.org_id,
        control_name: control.control_name,
        maturity: patch.maturity ?? control.maturity,
        evidence: patch.evidence ?? control.evidence
      })
    })
    loadDashboard()
  }

  const deleteClient = async () => {
    if (!active?.org_id) return
    await fetch(`${API_BASE}/api/gap/dashboard/client/${active.org_id}`, {
      method: 'DELETE',
      headers: authHeaders()
    })
    setSelectedClient('')
    loadDashboard()
  }

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Welcome{user ? `, ${user.email?.split('@')[0]}` : ''}</h1>
          <p className="text-zinc-500 mt-1">Your ISO 27001 compliance overview</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <div key={i} className="card card-hover p-6">
              <div className={`w-12 h-12 ${stat.bg} rounded-xl flex items-center justify-center mb-4`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
              <p className="text-sm text-zinc-500">{stat.label}</p>
            </div>
          ))}
        </div>
        {error && <div className="card p-4 text-danger">{error}</div>}
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-zinc-500">Client Sections</p>
              <select
                className="input-field mt-2 min-w-[260px]"
                value={active?.org_id || ''}
                onChange={(e) => setSelectedClient(e.target.value)}
              >
                {(clients || []).map((c) => (
                  <option key={c.org_id} value={c.org_id}>{c.org_name || c.org_id}</option>
                ))}
              </select>
            </div>
            <button onClick={deleteClient} className="btn-secondary hover:border-danger/40 hover:text-danger">Delete Client Data</button>
          </div>
          <div>
            <p className="text-sm text-zinc-500 mb-2">Gap Heatmap (avg gap by clause)</p>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
              {(active?.summary?.heatmap || []).map((h) => {
                const tone = h.averageGap >= 3 ? 'bg-danger/20 border-danger/40 text-danger' : h.averageGap >= 2 ? 'bg-warning/20 border-warning/40 text-warning' : 'bg-success/20 border-success/40 text-success'
                return (
                  <div key={h.clause} className={`rounded-lg border p-3 ${tone}`}>
                    <p className="text-xs">{h.clause}</p>
                    <p className="text-lg font-semibold">{h.averageGap}</p>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="space-y-2 max-h-[320px] overflow-auto pr-1">
            {(active?.rows || []).slice(0, 30).map((row, idx) => (
              <div key={`${row.control_name}-${idx}`} className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-lg border border-white/10 p-3">
                <div className="md:col-span-5 text-sm text-zinc-300">{row.control_name}</div>
                <div className="md:col-span-2 text-xs text-zinc-500">{row.iso_clause}</div>
                <input
                  className="input-field md:col-span-3"
                  placeholder="Evidence"
                  defaultValue={row.evidence || ''}
                  onBlur={(e) => updateControl(row, { evidence: e.target.value })}
                />
                <select
                  className="input-field md:col-span-2"
                  value={row.maturity ?? 0}
                  onChange={(e) => updateControl(row, { maturity: Number(e.target.value) })}
                >
                  {[0, 1, 2, 3, 4, 5].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/assessment" className="card card-hover p-6"><ClipboardList className="w-6 h-6 text-primary mb-2" /><p className="font-semibold text-white">Start Assessment</p></Link>
          <Link to="/assessment" className="card card-hover p-6"><FileText className="w-6 h-6 text-accent mb-2" /><p className="font-semibold text-white">Smart Assessment</p></Link>
          <Link to="/policies" className="card card-hover p-6"><FileText className="w-6 h-6 text-warning mb-2" /><p className="font-semibold text-white">Policies</p></Link>
          <Link to="/risk-register" className="card card-hover p-6"><AlertTriangle className="w-6 h-6 text-danger mb-2" /><p className="font-semibold text-white">Risks</p></Link>
          <Link to="/gap-analysis" className="card card-hover p-6"><ListChecks className="w-6 h-6 text-success mb-2" /><p className="font-semibold text-white">Gap Analysis</p></Link>
          <Link to="/soa" className="card card-hover p-6"><Kanban className="w-6 h-6 text-info mb-2" /><p className="font-semibold text-white">Statement of Applicability</p></Link>
        </div>
      </div>
    </Layout>
  )
}