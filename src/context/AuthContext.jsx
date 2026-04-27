import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase, authApi } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user || null)
      setIsAuthenticated(!!session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user || null)
      setIsAuthenticated(!!session)
    })

    return () => subscription.unsubscribe()
  }, [])

  const login = useCallback(async (email, password) => {
    setError(null)
    try {
      const data = await authApi.login(email, password)
      if (data.session) {
        localStorage.setItem('itc_token', data.session.access_token)
      }
      setUser(data.user)
      setIsAuthenticated(true)
      localStorage.setItem('itc_user', JSON.stringify({ 
        id: data.user.id, 
        email: data.user.email, 
        organization: data.user.user_metadata?.organization || 'ITC India' 
      }))
      return data.user
    } catch (err) { 
      setError(err.message); 
      throw err; 
    }
  }, [])

  const signup = useCallback(async (organization, email, password) => {
    setError(null)
    try {
      const data = await authApi.signup(email, password, organization)
      if (data.session) {
        localStorage.setItem('itc_token', data.session.access_token)
      }
      setUser(data.user)
      setIsAuthenticated(true)
      localStorage.setItem('itc_user', JSON.stringify({ 
        id: data.user?.id, 
        email: data.user?.email, 
        organization 
      }))
      return data.user
    } catch (err) { 
      setError(err.message); 
      throw err; 
    }
  }, [])

  const logout = useCallback(async () => {
    try { await authApi.logout() } 
    catch (e) { console.error(e) }
    finally {
      localStorage.removeItem('itc_token')
      localStorage.removeItem('itc_user')
      setUser(null); setSession(null); setIsAuthenticated(false);
    }
  }, [])

  if (loading) return null

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, signup, logout, error, session }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}