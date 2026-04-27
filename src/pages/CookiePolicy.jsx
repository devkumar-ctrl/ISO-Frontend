import { Link } from 'react-router-dom'

export default function CookiePolicy() {
  return (
    <div className="min-h-screen bg-dark-950 text-zinc-200 px-4 py-8">
      <div className="max-w-4xl mx-auto card p-6 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Cookie Policy</h1>
          <p className="text-sm text-zinc-400 mt-1"><strong>Last Updated:</strong> 10 march 2026</p>
        </div>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">1. Introduction</h2>
          <p>This Cookie Policy explains how we use cookies and similar technologies when you use our Information Security Management System (ISMS) platform ("Service").</p>
          <p className="mt-2">By continuing to use the Service, you agree to the use of cookies as described in this policy.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">2. What Are Cookies?</h2>
          <p>Cookies are small text files stored on your device when you visit a website. They help the platform recognize your device and store information about your preferences or actions.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">3. Types of Cookies We Use</h2>
          <h3 className="font-medium text-zinc-100">3.1 Essential Cookies (Strictly Necessary)</h3>
          <p className="mt-1">Used for user authentication, session management, security controls, and access validation.</p>
          <p className="mt-1">Without these cookies, the platform cannot operate.</p>

          <h3 className="font-medium text-zinc-100 mt-3">3.2 Performance & Analytics Cookies</h3>
          <p className="mt-1">Used for tracking feature usage, performance metrics, and error identification. Data is aggregated and does not directly identify users.</p>

          <h3 className="font-medium text-zinc-100 mt-3">3.3 Functional Cookies</h3>
          <p className="mt-1">Used for saving user preferences, remembering assessment progress, and improving user experience.</p>

          <h3 className="font-medium text-zinc-100 mt-3">3.4 Security Cookies</h3>
          <p className="mt-1">Used for suspicious activity detection, session hijacking prevention, and authentication support.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">4. Third-Party Cookies</h2>
          <p>We may allow trusted third-party services to place cookies, including cloud infrastructure providers, analytics tools, and AI integrations. These providers have their own policies.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">5. How We Use Cookies</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Maintain secure sessions</li>
            <li>Store assessment progress (ISMS, GAP, Risk, SOA)</li>
            <li>Improve platform performance</li>
            <li>Enhance security monitoring</li>
            <li>Enable analytics and reporting</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">6. Managing Cookies</h2>
          <p>You can control or disable cookies through your browser settings. Most browsers allow viewing, deleting, blocking cookies, and setting per-site preferences.</p>
          <p className="mt-2 text-warning">Note: Disabling essential cookies may affect platform functionality.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">7. Data Protection and Security</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Cookies do not store sensitive information like passwords</li>
            <li>Cookies are protected through secure transmission mechanisms (HTTPS)</li>
            <li>Cookies are used in compliance with applicable data protection laws</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">8. Retention of Cookies</h2>
          <p>Cookies may be session-only or persistent for a defined period, depending on purpose.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">9. Updates to This Policy</h2>
          <p>We may update this Cookie Policy from time to time. Changes will be reflected by updating the "Last Updated" date.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">10. Contact Us</h2>
          <p><strong>Email:</strong> info@itcindia.com</p>
          <p><strong>Organization:</strong> ITC India</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">11. Consent</h2>
          <p>By using the platform, you consent to the use of cookies as described in this policy.</p>
        </section>

        <div className="pt-2 text-sm">
          <Link to="/login" className="text-primary hover:underline">Back to Login</Link>
        </div>
      </div>
    </div>
  )
}
