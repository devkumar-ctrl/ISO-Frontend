import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Shield, Eye, EyeOff, ArrowRight } from 'lucide-react'
import { itcLogoUrl } from '../lib/brandAssets.js'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [logoError, setLogoError] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) { setError('Fill all fields'); return; }
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-dark-950">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px]" />
      </div>
      <div className="relative z-10 w-full max-w-md px-6">
        <div className="card p-8">
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto mb-5 bg-white border border-gray-200 rounded-xl flex items-center justify-center overflow-hidden shadow-sm">
              {!logoError ? (
                <img
                  src={itcLogoUrl}
                  alt="ITC"
                  className="w-full h-full object-contain p-1"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <Shield className="w-7 h-7 text-primary" />
              )}
            </div>
            <h1 className="text-2xl font-bold text-white">ITC ISMS Platform</h1>
            <p className="text-zinc-500 mt-2">Sign in to continue</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <div className="p-3 bg-danger/10 text-danger text-sm rounded-xl">{error}</div>}
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="you@company.com" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-2">Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="input-field pr-12" placeholder="Password" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn-primary w-full flex items-center justify-center space-x-2">
              <span>Sign In</span><ArrowRight className="w-4 h-4" />
            </button>
          </form>
          <p className="text-xs text-zinc-500 mt-4 text-center">
            By using this platform you agree to our{' '}
            <Link to="/privacy-policy" className="text-primary hover:underline">Privacy Policy</Link>
            {' '}and{' '}
            <Link to="/cookie-policy" className="text-primary hover:underline">Cookie Policy</Link>.
          </p>
          {<p className="text-center mt-6 text-zinc-500">Don't have an account? Contact to admin (dev@gmail.com) to get access  <Link to="/signup" className="text-primary">Create one</Link></p>}
        </div>
      </div>
    </div>
  )
}