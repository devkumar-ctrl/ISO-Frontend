import { Link } from 'react-router-dom'

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-dark-950 text-zinc-200 px-4 py-8">
      <div className="max-w-4xl mx-auto card p-6 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Privacy Policy</h1>
          <p className="text-sm text-zinc-400 mt-1"><strong>Last Updated:</strong> 10 march 2026</p>
        </div>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">1. Introduction</h2>
          <p>This Privacy Policy describes how we collect, use, disclose, and protect information when you use our Information Security Management System (ISMS) platform ("Service").</p>
          <p className="mt-2">By accessing or using the Service, you agree to the terms of this Privacy Policy.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">2. Information We Collect</h2>
          <h3 className="font-medium text-zinc-100">2.1 Information You Provide</h3>
          <ul className="list-disc pl-6 mt-1 space-y-1">
            <li>Organization details (name, industry, structure)</li>
            <li>ISMS-related inputs (policies, processes, controls)</li>
            <li>Risk assessment data (assets, vulnerabilities, threats)</li>
            <li>Gap assessment responses</li>
            <li>Statement of Applicability (SOA) inputs</li>
            <li>Uploaded documents and files</li>
            <li>User account information (name, email, role)</li>
          </ul>
          <h3 className="font-medium text-zinc-100 mt-3">2.2 Automatically Collected Information</h3>
          <ul className="list-disc pl-6 mt-1 space-y-1">
            <li>IP address</li>
            <li>Browser type and device information</li>
            <li>Usage data (pages visited, actions taken)</li>
            <li>Log files and diagnostic data</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">3. How We Use Your Information</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Provide and operate the ISMS platform</li>
            <li>Generate ISMS documents (Policy, Risk Register, GAP Reports, SOA)</li>
            <li>Improve system performance and user experience</li>
            <li>Enable analytics and dashboard insights</li>
            <li>Ensure platform security and prevent misuse</li>
            <li>Comply with legal and regulatory requirements</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">4. AI-Generated Content</h2>
          <p>Our platform may use AI services to generate ISMS policies, risk assessment reports, gap analysis outputs, and SOA documentation.</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>AI-generated content is based solely on user-provided data</li>
            <li>We do NOT use your data to train external AI models</li>
            <li>Generated content should be reviewed before official use</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">5. Data Storage and Security</h2>
          <p>We implement appropriate technical and organizational measures to protect your data, including:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>Secure database storage</li>
            <li>Access control mechanisms</li>
            <li>Encryption (where applicable)</li>
            <li>Authentication and authorization controls</li>
          </ul>
          <p className="mt-2">However, no system is completely secure. Users are responsible for safeguarding their credentials.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">6. Data Sharing and Disclosure</h2>
          <p>We do NOT sell your data.</p>
          <p className="mt-2">We may share data only in the following cases:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>With trusted service providers (e.g., cloud infrastructure, AI APIs)</li>
            <li>To comply with legal obligations</li>
            <li>To protect rights, security, and integrity of the platform</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">7. Data Retention</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>As long as your account is active</li>
            <li>As required for compliance and audit purposes</li>
          </ul>
          <p className="mt-2">You may request deletion of your data at any time.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">8. Your Rights</h2>
          <p>Depending on your jurisdiction, you may have rights to access, correct, delete, or restrict processing of your data.</p>
          <p className="mt-2">To exercise these rights, contact us at: <strong>[Insert Email]</strong></p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">9. Cookies and Tracking</h2>
          <p>We may use cookies and similar technologies to maintain sessions, improve performance, and analyze usage.</p>
          <p className="mt-2">You can control cookies through your browser settings.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">10. Third-Party Services</h2>
          <p>Our platform may integrate with cloud storage providers, AI services (e.g., OpenAI API), and analytics tools. These services operate under their own privacy policies.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">11. Data Responsibility Disclaimer</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Users are responsible for the accuracy of submitted data</li>
            <li>Compliance outcomes depend on proper usage and validation</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">12. Changes to This Policy</h2>
          <p>We may update this Privacy Policy from time to time. Changes will be notified via platform notification and updated "Last Updated" date.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">13. Contact Us</h2>
          <p><strong>Email:</strong> info@itcindia.com</p>
          <p><strong>Organization:</strong> ITC India</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-2">14. Consent</h2>
          <p>By using this platform, you consent to this Privacy Policy and the processing of your information as described above.</p>
        </section>

        <div className="pt-2 text-sm">
          <Link to="/login" className="text-primary hover:underline">Back to Login</Link>
        </div>
      </div>
    </div>
  )
}
