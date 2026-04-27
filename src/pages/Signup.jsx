import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Shield, ArrowRight } from 'lucide-react'

export default function Signup() {
  const [org, setOrg] = useState('ITC India')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { signup } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!org || !email || !password) { setError('Fill all fields'); return; }
    try {
      await signup(org, email, password)
      navigate('/dashboard')
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-dark-950">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px]" />
      </div>
      <div className="relative z-10 w-full max-w-md px-6">
        <div className="card p-8">
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-primary to-primary-light rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">Create Account</h1>
            <p className="text-zinc-500 mt-2">Start ISO 27001 journey</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <div className="p-3 bg-danger/10 text-danger text-sm rounded-xl">{error}</div>}
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Organization</label>
              <input type="text" value={org} onChange={(e) => setOrg(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" />
            </div>
            <button type="submit" className="btn-primary w-full flex items-center justify-center space-x-2">
              <span>Create Account</span><ArrowRight className="w-4 h-4" />
            </button>
          </form>
          <p className="text-center mt-6 text-zinc-500">Have an account? <Link to="/login" className="text-primary">Sign in</Link></p>
        </div>
      </div>
    </div>
  )
}