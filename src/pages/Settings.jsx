import { useState } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { Settings as SettingsIcon, User, Building, Bell, Shield, Lock, Mail, Save, X, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react'

const tabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'organization', label: 'Organization', icon: Building },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell }
]

export default function Settings() {
  const { user, logout } = useAuth()
  const [activeTab, setActiveTab] = useState('profile')
  const [saved, setSaved] = useState(false)

  const [profileData, setProfileData] = useState({
    firstName: user?.email?.split('@')[0] || '',
    lastName: '',
    email: user?.email || '',
    phone: '',
    jobTitle: ''
  })

  const [orgData, setOrgData] = useState({
    name: 'ITC India',
    industry: 'Technology',
    size: '50-200',
    address: '',
    country: 'India'
  })

  const [securityData, setSecurityData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    twoFactor: false
  })

  const [notifData, setNotifData] = useState({
    emailAlerts: true,
    riskAlerts: true,
    taskReminders: true,
    weeklyDigest: false,
    policyUpdates: true
  })

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleLogout = () => {
    logout()
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="text-zinc-500 mt-1">Manage your account and preferences</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-64 flex-shrink-0">
            <div className="card p-2">
              <nav className="space-y-1">
                {tabs.map(tab => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition ${
                        activeTab === tab.id 
                          ? 'bg-primary/10 text-primary-light' 
                          : 'text-zinc-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{tab.label}</span>
                    </button>
                  )
                })}
              </nav>
            </div>
          </div>

          <div className="flex-1">
            {activeTab === 'profile' && (
              <div className="card p-6 space-y-6">
                <div className="flex items-center gap-4 pb-6 border-b border-white/5">
                  <div className="w-16 h-16 bg-gradient-to-br from-primary to-primary-light rounded-2xl flex items-center justify-center">
                    <span className="text-2xl text-white">{profileData.firstName?.[0]?.toUpperCase() || 'U'}</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">Profile Settings</h2>
                    <p className="text-sm text-zinc-500">Manage your personal information</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">First Name</label>
                    <input
                      type="text"
                      value={profileData.firstName}
                      onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">Last Name</label>
                    <input
                      type="text"
                      value={profileData.lastName}
                      onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    className="input-field"
                    disabled
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">Phone Number</label>
                    <input
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="input-field"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">Job Title</label>
                    <input
                      type="text"
                      value={profileData.jobTitle}
                      onChange={(e) => setProfileData({ ...profileData, jobTitle: e.target.value })}
                      className="input-field"
                      placeholder="Security Analyst"
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  <button onClick={handleLogout} className="text-danger hover:text-danger/80 text-sm">
                    Sign out of your account
                  </button>
                  <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                    {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                    {saved ? 'Saved!' : 'Save Changes'}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'organization' && (
              <div className="card p-6 space-y-6">
                <div className="flex items-center gap-4 pb-6 border-b border-white/5">
                  <div className="w-12 h-12 bg-dark-700 rounded-xl flex items-center justify-center">
                    <Building className="w-6 h-6 text-zinc-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">Organization</h2>
                    <p className="text-sm text-zinc-500">Manage your organization settings</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Organization Name</label>
                  <input
                    type="text"
                    value={orgData.name}
                    onChange={(e) => setOrgData({ ...orgData, name: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">Industry</label>
                    <select
                      value={orgData.industry}
                      onChange={(e) => setOrgData({ ...orgData, industry: e.target.value })}
                      className="input-field"
                    >
                      <option value="Technology">Technology</option>
                      <option value="Finance">Finance</option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Manufacturing">Manufacturing</option>
                      <option value="Retail">Retail</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">Company Size</label>
                    <select
                      value={orgData.size}
                      onChange={(e) => setOrgData({ ...orgData, size: e.target.value })}
                      className="input-field"
                    >
                      <option value="1-10">1-10 employees</option>
                      <option value="11-50">11-50 employees</option>
                      <option value="50-200">50-200 employees</option>
                      <option value="200-500">200-500 employees</option>
                      <option value="500+">500+ employees</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Address</label>
                  <textarea
                    value={orgData.address}
                    onChange={(e) => setOrgData({ ...orgData, address: e.target.value })}
                    className="input-field min-h-[80px]"
                    placeholder="Organization address"
                  />
                </div>

                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Country</label>
                  <select
                    value={orgData.country}
                    onChange={(e) => setOrgData({ ...orgData, country: e.target.value })}
                    className="input-field"
                  >
                    <option value="India">India</option>
                    <option value="United States">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Australia">Australia</option>
                    <option value="Canada">Canada</option>
                    <option value="Germany">Germany</option>
                  </select>
                </div>

                <div className="flex justify-end pt-4">
                  <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                    {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                    {saved ? 'Saved!' : 'Save Changes'}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="card p-6 space-y-6">
                <div className="flex items-center gap-4 pb-6 border-b border-white/5">
                  <div className="w-12 h-12 bg-dark-700 rounded-xl flex items-center justify-center">
                    <Shield className="w-6 h-6 text-zinc-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">Security</h2>
                    <p className="text-sm text-zinc-500">Manage your security settings</p>
                  </div>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">Current Password</label>
                    <input
                      type="password"
                      value={securityData.currentPassword}
                      onChange={(e) => setSecurityData({ ...securityData, currentPassword: e.target.value })}
                      className="input-field"
                      placeholder="Enter current password"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">New Password</label>
                    <input
                      type="password"
                      value={securityData.newPassword}
                      onChange={(e) => setSecurityData({ ...securityData, newPassword: e.target.value })}
                      className="input-field"
                      placeholder="Enter new password"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-zinc-400 mb-2">Confirm New Password</label>
                    <input
                      type="password"
                      value={securityData.confirmPassword}
                      onChange={(e) => setSecurityData({ ...securityData, confirmPassword: e.target.value })}
                      className="input-field"
                      placeholder="Confirm new password"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-dark-700/50 rounded-xl">
                  <div>
                    <div className="flex items-center gap-2">
                      <Lock className="w-5 h-5 text-primary" />
                      <p className="font-medium text-white">Two-Factor Authentication</p>
                    </div>
                    <p className="text-sm text-zinc-500 mt-1">Add an extra layer of security to your account</p>
                  </div>
                  <button
                    onClick={() => setSecurityData({ ...securityData, twoFactor: !securityData.twoFactor })}
                    className={`w-12 h-7 rounded-full transition ${
                      securityData.twoFactor ? 'bg-success' : 'bg-dark-600'
                    }`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full shadow transition ${
                      securityData.twoFactor ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                </div>

                <div className="flex justify-end pt-4">
                  <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                    {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                    {saved ? 'Saved!' : 'Update Password'}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="card p-6 space-y-6">
                <div className="flex items-center gap-4 pb-6 border-b border-white/5">
                  <div className="w-12 h-12 bg-dark-700 rounded-xl flex items-center justify-center">
                    <Bell className="w-6 h-6 text-zinc-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-white">Notifications</h2>
                    <p className="text-sm text-zinc-500">Manage your notification preferences</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {[
                    { key: 'emailAlerts', label: 'Email Alerts', desc: 'Receive important alerts via email' },
                    { key: 'riskAlerts', label: 'Risk Alerts', desc: 'Get notified about new or updated risks' },
                    { key: 'taskReminders', label: 'Task Reminders', desc: 'Receive reminders for upcoming tasks' },
                    { key: 'weeklyDigest', label: 'Weekly Digest', desc: 'Weekly summary of compliance activities' },
                    { key: 'policyUpdates', label: 'Policy Updates', desc: 'Get notified about policy changes' }
                  ].map(item => (
                    <div key={item.key} className="flex items-center justify-between p-4 bg-dark-700/50 rounded-xl">
                      <div>
                        <p className="font-medium text-white">{item.label}</p>
                        <p className="text-sm text-zinc-500">{item.desc}</p>
                      </div>
                      <button
                        onClick={() => setNotifData({ ...notifData, [item.key]: !notifData[item.key] })}
                        className={`w-12 h-7 rounded-full transition ${
                          notifData[item.key] ? 'bg-success' : 'bg-dark-600'
                        }`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full shadow transition ${
                          notifData[item.key] ? 'translate-x-6' : 'translate-x-1'
                        }`} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-4">
                  <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                    {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                    {saved ? 'Saved!' : 'Save Preferences'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}