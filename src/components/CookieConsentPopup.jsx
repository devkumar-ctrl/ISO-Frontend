import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const CONSENT_KEY = 'itc_cookie_privacy_consent_v1'

export default function CookieConsentPopup() {
  const [visible, setVisible] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const accepted = localStorage.getItem(CONSENT_KEY)
    if (!accepted) setVisible(true)
  }, [])

  if (!visible) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[90] md:left-auto md:w-[430px]">
      <div className="rounded-2xl border border-white/10 bg-dark-800/95 backdrop-blur-xl p-4 shadow-2xl">
        <p className="text-sm font-semibold text-white mb-1">Privacy & Cookie Notice</p>
        <p className="text-xs text-zinc-300 leading-relaxed">
          We use essential and security cookies to keep your ISMS session safe and functional.
          By continuing, you agree to our Privacy Policy and Cookie Policy.
        </p>
        <div className="mt-3 text-xs text-zinc-400 space-x-2">
          <Link to="/privacy-policy" state={{ from: location.pathname }} className="text-primary hover:underline">Privacy Policy</Link>
          <span>|</span>
          <Link to="/cookie-policy" state={{ from: location.pathname }} className="text-primary hover:underline">Cookie Policy</Link>
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(CONSENT_KEY, JSON.stringify({ accepted: true, acceptedAt: new Date().toISOString() }))
              setVisible(false)
            }}
            className="btn-primary flex-1"
          >
            Accept & Continue
          </button>
        </div>
      </div>
    </div>
  )
}
