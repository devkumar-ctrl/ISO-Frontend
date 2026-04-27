import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle, Loader, Lock, Unlock } from 'lucide-react'
import Layout from '../components/Layout'
import DocumentUploadZone from '../components/DocumentUploadZone'
import {
  ASSESSMENT_STEPS,
  checkEligibility,
  getResumeStep,
  isStepCompleted,
  loadAssessmentState,
  saveStepData
} from '../utils/assessmentState'
import { getApiBaseUrl } from '../lib/apiBase'

const API_BASE = getApiBaseUrl()

function authHeaders(extra = {}) {
  const token = localStorage.getItem('itc_token')
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra
}

function hasAuthToken() {
  return Boolean(localStorage.getItem('itc_token'))
}

function isWeakText(value) {
  const text = String(value || '').trim().toLowerCase()
  if (text.length < 20) return true
  const words = text.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
  const unique = new Set(words)
  if (words.length > 0 && unique.size <= Math.max(2, Math.floor(words.length * 0.35))) return true
  const keywords = ['policy', 'control', 'risk', 'incident', 'access', 'asset', 'audit', 'backup', 'recovery', 'supplier', 'compliance']
  return !keywords.some((k) => text.includes(k))
}

function hasFieldValue(value, field) {
  if (value === null || value === undefined) return false
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'object') return Object.values(value).some((v) => String(v || '').trim().length > 0)
  const text = String(value).trim()
  if (!text) return false
  if (field?.minChars && text.length < field.minChars) return false
  return true
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function prettyGapFindings(gapReport) {
  if (!gapReport) return []
  if (Array.isArray(gapReport)) return gapReport
  if (Array.isArray(gapReport.critical_gaps)) return gapReport.critical_gaps
  if (Array.isArray(gapReport.findings)) return gapReport.findings
  if (Array.isArray(gapReport.report)) return gapReport.report
  return []
}

function toSentenceCase(text) {
  const value = String(text || '').replace(/_/g, ' ').trim()
  if (!value) return ''
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function tryParseJson(text) {
  try {
    return JSON.parse(String(text || ''))
  } catch {
    const raw = String(text || '')
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1].trim())
      } catch {}
    }
    const start = raw.indexOf('{')
    const end = raw.lastIndexOf('}')
    if (start >= 0 && end > start) {
      const maybe = raw.slice(start, end + 1)
      try {
        return JSON.parse(maybe)
      } catch {}
    }
    return null
  }
}

function isPrimitive(value) {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value)
}

function collectIssueTexts(value, acc = []) {
  if (value === null || value === undefined) return acc
  if (typeof value === 'string') {
    const text = value.trim()
    if (text.length >= 8) acc.push(text)
    return acc
  }
  if (Array.isArray(value)) {
    value.forEach((v) => collectIssueTexts(v, acc))
    return acc
  }
  if (typeof value === 'object') {
    Object.values(value).forEach((v) => collectIssueTexts(v, acc))
  }
  return acc
}

function buildPolicySentence(question, answerMap) {
  if (!question) return ''
  const answerValue = answerMap.answer
  const answerText = Array.isArray(answerValue)
    ? answerValue.join(', ')
    : typeof answerValue === 'object' && answerValue
      ? Object.entries(answerValue).map(([k, v]) => `${k}: ${v}`).join(', ')
      : String(answerValue || '').trim()
  const owner = String(answerMap.owner_role || '').trim()
  const tool = String(answerMap.tooling || '').trim()
  const freq = String(answerMap.control_frequency || '').trim()
  const evidence = String(answerMap.evidence_ref || '').trim()
  const missing = []
  if (!answerText) missing.push('main answer')
  if (!owner) missing.push('owner role')
  if (!tool) missing.push('tool')
  if (!freq) missing.push('frequency')
  if (!evidence) missing.push('evidence reference')

  if (missing.length > 0) {
    const q = String(question.question || '').toLowerCase()
    const needsHint = /(rto|rpo|segregation|privileged|root cause|escalation|compliance|classification|scope|stakeholder|vulnerability|patch|encryption|retention|audit)/i.test(q)
    if (!needsHint) return ''

    let explainer = 'Write in simple business words: who handles this, how you do it, and where proof is kept.'
    if (q.includes('legal name')) explainer = 'Use exact company legal name as per registration certificate (for example, ABC Technologies Private Limited).'
    else if (q.includes('scope')) explainer = 'Scope means what is included and what is excluded. Mention locations, teams, and systems clearly.'
    else if (q.includes('stakeholder')) explainer = 'Stakeholders are people impacted by security: customers, regulators, partners, auditors, management.'
    else if (q.includes('segregation')) explainer = 'Segregation means maker-checker. One person should not request, approve, and close same sensitive action.'
    else if (q.includes('privileged')) explainer = 'Privileged access means admin/root level rights. Mention who gets it, approval method, and review cycle.'
    else if (q.includes('rto') || q.includes('rpo')) explainer = 'RTO is max acceptable downtime. RPO is max acceptable data loss window. Give practical numbers.'
    else if (q.includes('root cause')) explainer = 'Root cause means actual reason of incident, not symptoms. Mention how team analyses and prevents repeat.'
    else if (q.includes('retention')) explainer = 'Retention means how long records are kept, where stored, and when securely deleted.'
    else if (q.includes('vulnerability') || q.includes('patch')) explainer = 'Mention how issues are found, severity-based timelines, and who signs off closure.'
    else if (q.includes('encryption')) explainer = 'Mention where encryption is used (at rest/in transit), tool/standard, and who manages keys.'

    return `Simple explanation: ${explainer} Missing now: ${missing.join(', ')}.`
  }

  return `${question.sectionTitle}: ${answerText}. Owner: ${owner}. Tool/record system: ${tool}. Review frequency: ${freq}. Evidence source: ${evidence}.`
}

async function parseJsonResponse(res) {
  const text = await res.text()
  const trimmed = text.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    const hint =
      import.meta.env.DEV
        ? ' Is the backend running on port 3001? Restart `npm run dev` after updating Vite proxy.'
        : ' Check VITE_API_URL points to your API server.'
    throw new Error(`Server returned non-JSON (${res.status}).${hint}`)
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`Invalid JSON from server (${res.status}).`)
  }
}

const defaultNoTeamStakeholder = () => ({ name: '', email: '', designation: '', responsibility: '' })

const defaultDivisionRow = () => ({ unitName: '', locationOrSite: '', headcountBand: '' })

function hydrateDivisions(stored) {
  if (Array.isArray(stored.divisions) && stored.divisions.length > 0) {
    return stored.divisions.map((d) => ({
      unitName: d.unitName || d.name || '',
      locationOrSite: d.locationOrSite || d.location || '',
      headcountBand: d.headcountBand || ''
    }))
  }
  return [defaultDivisionRow()]
}

function hydrateNoTeamStakeholders(stored) {
  if (Array.isArray(stored.noTeamStakeholders) && stored.noTeamStakeholders.length > 0) {
    return stored.noTeamStakeholders.map((r) => ({
      name: r.name || '',
      email: r.email || '',
      designation: r.designation || r.role || '',
      responsibility: r.responsibility || ''
    }))
  }
  if (stored.securityOwnerName || stored.securityOwnerEmail || stored.securityOwnerRole) {
    return [{
      name: stored.securityOwnerName || '',
      email: stored.securityOwnerEmail || '',
      designation: stored.securityOwnerRole || '',
      responsibility: ''
    }]
  }
  return [defaultNoTeamStakeholder()]
}

export default function AssessmentFlow() {
  const [assessmentState, setAssessmentState] = useState(loadAssessmentState())
  const storedPersonalInfo = assessmentState?.personalInfo?.data || {}
  const [currentStep, setCurrentStep] = useState('personalInfo')
  const [loading, setLoading] = useState(false)
  const [hasDoc, setHasDoc] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [selectedFile, setSelectedFile] = useState(null)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [ismsSections, setIsmsSections] = useState([])
  const [ismsPreview, setIsmsPreview] = useState(null)
  const [ismsGamification, setIsmsGamification] = useState(null)
  const [weakWarnings, setWeakWarnings] = useState([])
  const [activeSectionKey, setActiveSectionKey] = useState('')
  const [gapControls, setGapControls] = useState([])
  const [gapReport, setGapReport] = useState(null)
  const [riskAssets, setRiskAssets] = useState([])
  const [riskNetworkProfile, setRiskNetworkProfile] = useState({})
  const [riskSoftwareControls, setRiskSoftwareControls] = useState({})
  const [riskThreatLibrary, setRiskThreatLibrary] = useState([])
  const [riskRegister, setRiskRegister] = useState([])
  const [riskReport, setRiskReport] = useState(null)
  const [soaControls, setSoaControls] = useState([])
  const [soaStatusFilter, setSoaStatusFilter] = useState('all')
  const autoSaveRef = useRef(null)
  const hydratedStepRef = useRef('')
  const [personalInfo, setPersonalInfo] = useState({
    fullName: storedPersonalInfo.fullName || '',
    email: storedPersonalInfo.email || '',
    organization: storedPersonalInfo.organization || '',
    companyName: storedPersonalInfo.companyName || '',
    hasSecurityTeam: storedPersonalInfo.hasSecurityTeam || '',
    // When hasSecurityTeam === 'yes': formal IS team + CISO/lead
    cisoName: storedPersonalInfo.cisoName || '',
    cisoEmail: storedPersonalInfo.cisoEmail || '',
    cisoTitle: storedPersonalInfo.cisoTitle || '',
    securityTeamMembers: storedPersonalInfo.securityTeamMembers || [{ name: '', role: '', responsibility: '' }],
    // When hasSecurityTeam === 'no': people who own security work without a dedicated IS team
    noTeamStakeholders: hydrateNoTeamStakeholders(storedPersonalInfo),
    noTeamSecurityModel: storedPersonalInfo.noTeamSecurityModel || '',
    // ISO 27001 — HR / People (Clause 7) & scope (Clause 4.3)
    hrContactName: storedPersonalInfo.hrContactName || '',
    hrContactEmail: storedPersonalInfo.hrContactEmail || '',
    hrContactTitle: storedPersonalInfo.hrContactTitle || '',
    scopeCoverage: storedPersonalInfo.scopeCoverage || '',
    scopeNarrative: storedPersonalInfo.scopeNarrative || '',
    divisions: hydrateDivisions(storedPersonalInfo)
  })

  const steps = [
    { key: 'personalInfo', apiId: null, title: 'Org & scope', ask: 'Assessor, HR, divisions, and security ownership.' },
    { key: 'ismsPolicy', apiId: 'isms', title: 'ISMS Policy', ask: 'Do you already have an ISMS Policy?' },
    { key: 'gapAssessment', apiId: 'gap', title: 'Gap Assessment', ask: 'Do you already have a Gap Assessment?' },
    { key: 'riskAssessment', apiId: 'risk', title: 'Risk Assessment', ask: 'Do you already have a Risk Assessment?' },
    { key: 'soa', apiId: 'soa', title: 'Statement of Applicability', ask: 'Do you already have a Statement of Applicability?' }
  ]

  const current = useMemo(() => steps.find((step) => step.key === currentStep), [currentStep])
  const isLocked = !checkEligibility(currentStep, assessmentState).allowed
  const lockReason = checkEligibility(currentStep, assessmentState).reason
  const canResume = ASSESSMENT_STEPS.some((step) => isStepCompleted(step, assessmentState))
  const [fieldErrors, setFieldErrors] = useState({})

  const nextStepDescription = useMemo(() => {
    if (currentStep === 'ismsPolicy') return 'Next step opens Gap Assessment. The system will validate control maturity and missing evidence.'
    if (currentStep === 'gapAssessment') return 'Next step opens Risk Assessment. You will review assets, threats, and risk scoring.'
    if (currentStep === 'riskAssessment') return 'Next step opens Statement of Applicability (SoA). Controls are mapped with implementation status.'
    if (currentStep === 'soa') return 'Assessment cycle is complete. You can review outputs and export reports.'
    return 'Next step continues the assessment workflow.'
  }, [currentStep])

  const parsedResult = useMemo(() => {
    const parsed = tryParseJson(result)
    return parsed && typeof parsed === 'object' ? parsed : null
  }, [result])

  const resultVerdict = useMemo(() => {
    if (!parsedResult) return null
    const textPool = collectIssueTexts(parsedResult).join(' ').toLowerCase()
    const hasCritical = /(critical|severe|major|urgent|non.?compliant|not implemented|no policy)/i.test(textPool)
    const hasModerate = /(gap|missing|weak|partial|insufficient|improve|recommend)/i.test(textPool)
    const issuesCount = collectIssueTexts(parsedResult).filter((t) => /(gap|missing|weak|insufficient|risk|not)/i.test(t.toLowerCase())).length
    if (hasCritical) {
      return {
        level: 'Critical',
        tone: 'text-danger',
        box: 'border-danger/40 bg-danger/10',
        summary: 'High-priority weaknesses detected. Immediate remediation is required before claiming readiness.'
      }
    }
    if (hasModerate || issuesCount > 0) {
      return {
        level: 'Needs Improvement',
        tone: 'text-warning',
        box: 'border-warning/40 bg-warning/10',
        summary: 'Some controls are present, but important gaps remain. Complete recommended actions before the next audit step.'
      }
    }
    return {
      level: 'Good',
      tone: 'text-success',
      box: 'border-success/40 bg-success/10',
      summary: 'No major weaknesses detected in this output. Proceed to the next step and validate supporting evidence.'
    }
  }, [parsedResult])

  const topUserActions = useMemo(() => {
    if (!parsedResult) return []
    const candidates = collectIssueTexts(parsedResult)
      .filter((t) => /(recommend|should|must|improve|missing|define|implement|review|document|training|awareness|risk)/i.test(t.toLowerCase()))
      .map((t) => t.replace(/^[-*\d.\s]+/, '').trim())
      .filter(Boolean)
    return [...new Set(candidates)].slice(0, 5)
  }, [parsedResult])

  const renderStructuredValue = (value, depth = 0, label = '') => {
    if (isPrimitive(value)) {
      return (
        <div className="rounded-md border border-white/10 bg-dark-800/40 px-3 py-2">
          {label && <p className="text-xs text-zinc-500 mb-1">{toSentenceCase(label)}</p>}
          <p className="text-sm text-zinc-200 whitespace-pre-wrap">{String(value ?? 'N/A')}</p>
        </div>
      )
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return (
          <div className="rounded-md border border-white/10 bg-dark-800/40 px-3 py-2">
            {label && <p className="text-xs text-zinc-500 mb-1">{toSentenceCase(label)}</p>}
            <p className="text-sm text-zinc-400">No items</p>
          </div>
        )
      }

      const simpleItems = value.every((item) => isPrimitive(item))
      if (simpleItems) {
        return (
          <div className="rounded-md border border-white/10 bg-dark-800/40 px-3 py-2">
            {label && <p className="text-xs text-zinc-500 mb-1">{toSentenceCase(label)}</p>}
            <ul className="list-disc pl-5 space-y-1">
              {value.map((item, idx) => (
                <li key={`${label}-item-${idx}`} className="text-sm text-zinc-200">{String(item)}</li>
              ))}
            </ul>
          </div>
        )
      }

      return (
        <div className="space-y-2">
          {label && <p className="text-xs uppercase tracking-wide text-zinc-500">{toSentenceCase(label)}</p>}
          {value.map((item, idx) => (
            <div key={`${label}-obj-${idx}`} className="rounded-md border border-white/10 bg-dark-800/40 p-3">
              <p className="text-xs text-primary-light mb-2">Item {idx + 1}</p>
              {renderStructuredValue(item, depth + 1)}
            </div>
          ))}
        </div>
      )
    }

    const entries = Object.entries(value || {})
    if (entries.length === 0) {
      return (
        <div className="rounded-md border border-white/10 bg-dark-800/40 px-3 py-2">
          {label && <p className="text-xs text-zinc-500 mb-1">{toSentenceCase(label)}</p>}
          <p className="text-sm text-zinc-400">No details available</p>
        </div>
      )
    }

    return (
      <div className="space-y-2">
        {label && <p className="text-xs uppercase tracking-wide text-zinc-500">{toSentenceCase(label)}</p>}
        {entries.map(([k, v]) => {
          const nested = !isPrimitive(v)
          return (
            <div key={`${label}-${k}`} className="rounded-md border border-white/10 bg-dark-800/40 p-3">
              {nested ? (
                renderStructuredValue(v, depth + 1, k)
              ) : (
                <>
                  <p className="text-xs text-zinc-500 mb-1">{toSentenceCase(k)}</p>
                  <p className="text-sm text-zinc-200 whitespace-pre-wrap">{String(v ?? 'N/A')}</p>
                </>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  const getMissingRequiredFields = (question) => {
    const required = (question.fields || []).filter((field) => field.required)
    return required.filter((field) => {
      const value = answers[question.id]?.[field.key]
      if (!hasFieldValue(value, field)) return true
      return ['long_text', 'tag_list'].includes(field.type) && isWeakText(value)
    })
  }

  const isQuestionComplete = (question) => getMissingRequiredFields(question).length === 0

  const defaultAssetRow = () => ({
    asset_id: `asset_${Date.now()}`,
    asset_name: '',
    asset_type: 'Hardware',
    mac_address: '',
    ip_address: '',
    owner_name: '',
    owner_designation: '',
    department: '',
    location: '',
    classification: 'Internal',
    platform: '',
    installed_software: [],
    antivirus_enabled: false,
    antivirus_name: '',
    patch_status: 'Unknown',
    internet_facing: false,
    critical_asset: false,
    backup_enabled: false,
    encryption_enabled: false,
    access_control_enabled: false,
    logging_enabled: false
  })

  const resetStepUi = () => {
    setHasDoc(null)
    setQuestions([])
    setAnswers({})
    setSelectedFile(null)
    setResult('')
    setError('')
    setFieldErrors({})
    setWeakWarnings([])
    setIsmsPreview(null)
    setActiveSectionKey('')
    setGapControls([])
    setGapReport(null)
    setRiskAssets([])
    setRiskNetworkProfile({})
    setRiskSoftwareControls({})
    setRiskThreatLibrary([])
    setRiskRegister([])
    setRiskReport(null)
    setSoaControls([])
    setSoaStatusFilter('all')
  }

  const refreshState = () => setAssessmentState(loadAssessmentState())

  const goToStep = (stepKey) => {
    const eligibility = checkEligibility(stepKey, assessmentState)
    if (!eligibility.allowed) {
      setError(eligibility.reason)
      return
    }
    setCurrentStep(stepKey)
    resetStepUi()
  }

  const goNextStep = () => {
    const idx = ASSESSMENT_STEPS.indexOf(currentStep)
    if (idx >= ASSESSMENT_STEPS.length - 1) return
    goToStep(ASSESSMENT_STEPS[idx + 1])
  }

  const handleResume = () => {
    goToStep(getResumeStep(assessmentState))
  }

  const addTeamMember = () => {
    setPersonalInfo((prev) => ({
      ...prev,
      securityTeamMembers: [...prev.securityTeamMembers, { name: '', role: '', responsibility: '' }]
    }))
  }

  const updateTeamMember = (idx, field, value) => {
    setPersonalInfo((prev) => ({
      ...prev,
      securityTeamMembers: prev.securityTeamMembers.map((member, index) =>
        index === idx ? { ...member, [field]: value } : member
      )
    }))
  }

  const removeTeamMember = (idx) => {
    setPersonalInfo((prev) => ({
      ...prev,
      securityTeamMembers: prev.securityTeamMembers.filter((_, index) => index !== idx)
    }))
  }

  const addNoTeamStakeholder = () => {
    setPersonalInfo((prev) => ({
      ...prev,
      noTeamStakeholders: [...(prev.noTeamStakeholders || []), defaultNoTeamStakeholder()]
    }))
  }

  const updateNoTeamStakeholder = (idx, field, value) => {
    setPersonalInfo((prev) => ({
      ...prev,
      noTeamStakeholders: (prev.noTeamStakeholders || []).map((row, i) =>
        i === idx ? { ...row, [field]: value } : row
      )
    }))
  }

  const removeNoTeamStakeholder = (idx) => {
    setPersonalInfo((prev) => {
      const list = [...(prev.noTeamStakeholders || [])]
      if (list.length <= 1) return { ...prev, noTeamStakeholders: [defaultNoTeamStakeholder()] }
      list.splice(idx, 1)
      return { ...prev, noTeamStakeholders: list }
    })
  }

  const addDivision = () => {
    setPersonalInfo((prev) => ({
      ...prev,
      divisions: [...(prev.divisions || []), defaultDivisionRow()]
    }))
  }

  const updateDivision = (idx, field, value) => {
    setPersonalInfo((prev) => ({
      ...prev,
      divisions: (prev.divisions || []).map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    }))
  }

  const removeDivision = (idx) => {
    setPersonalInfo((prev) => {
      const list = [...(prev.divisions || [])]
      if (list.length <= 1) return { ...prev, divisions: [defaultDivisionRow()] }
      list.splice(idx, 1)
      return { ...prev, divisions: list }
    })
  }

  /** Clear fields that belong only to the other branch so saved state is always coherent. */
  const setHasSecurityTeamChoice = (opt) => {
    setError('')
    setPersonalInfo((prev) => {
      if (opt === 'yes') {
        return {
          ...prev,
          hasSecurityTeam: 'yes',
          noTeamStakeholders: [defaultNoTeamStakeholder()],
          noTeamSecurityModel: ''
        }
      }
      if (opt === 'no') {
        return {
          ...prev,
          hasSecurityTeam: 'no',
          cisoName: '',
          cisoEmail: '',
          cisoTitle: '',
          securityTeamMembers: [{ name: '', role: '', responsibility: '' }],
          noTeamStakeholders: [defaultNoTeamStakeholder()]
        }
      }
      return { ...prev, hasSecurityTeam: opt }
    })
  }

  const handlePersonalInfoSave = async () => {
    if (!personalInfo.fullName || !personalInfo.email || !personalInfo.organization || !personalInfo.companyName || !personalInfo.hasSecurityTeam) {
      setError('Please complete required organization and assessor fields.')
      return
    }
    if (!personalInfo.hrContactName?.trim() || !personalInfo.hrContactEmail?.trim()) {
      setError('HR / People operations contact (name and work email)')
      return
    }
    if (!personalInfo.scopeCoverage) {
      setError('Select whether the ISMS scope is the whole organization or specific divisions / sites / business units.')
      return
    }
    let scopePayload = { divisions: [], scopeNarrative: '' }
    if (personalInfo.scopeCoverage === 'whole_organization') {
      if (!personalInfo.scopeNarrative?.trim()) {
        setError('Describe the organization-wide ISMS scope (legal entity, geography, main activities, any exclusions).')
        return
      }
      scopePayload = { scopeNarrative: personalInfo.scopeNarrative.trim(), divisions: [] }
    } else if (personalInfo.scopeCoverage === 'selected_divisions') {
      const divRows = (personalInfo.divisions || []).filter(
        (d) => d.unitName?.trim() || d.locationOrSite?.trim() || d.headcountBand?.trim()
      )
      const named = divRows.filter((d) => d.unitName?.trim())
      if (named.length === 0) {
        setError('Add at least one in-scope division, site, or business unit (name is required per row).')
        return
      }
      const missingSiteOrSize = named.some((d) => !d.locationOrSite?.trim() && !d.headcountBand?.trim())
      if (missingSiteOrSize) {
        setError('For each in-scope division, add either site / location or approximate headcount (ISO scope & context).')
        return
      }
      const incomplete = divRows.some(
        (d) => (d.unitName || d.locationOrSite || d.headcountBand) && !d.unitName?.trim()
      )
      if (incomplete) {
        setError('Each division row you started must include the unit / division name (or clear the row).')
        return
      }
      scopePayload = {
        scopeNarrative: personalInfo.scopeNarrative?.trim() || '',
        divisions: named.map((d) => ({
          unitName: d.unitName.trim(),
          locationOrSite: (d.locationOrSite || '').trim(),
          headcountBand: (d.headcountBand || '').trim()
        }))
      }
    } else {
      setError('Invalid scope selection.')
      return
    }

    let normalizedPersonalInfo

    if (personalInfo.hasSecurityTeam === 'yes') {
      if (!personalInfo.cisoName?.trim() || !personalInfo.cisoTitle?.trim() || !personalInfo.cisoEmail?.trim()) {
        setError('With a security team: provide CISO / IS lead name, email, and designation.')
        return
      }
      const teamMembers = (personalInfo.securityTeamMembers || []).filter((member) =>
        member.name?.trim() || member.role?.trim() || member.responsibility?.trim()
      )
      if (teamMembers.length === 0) {
        setError('With a security team: add at least one team member (name, role, responsibility).')
        return
      }
      normalizedPersonalInfo = {
        ...personalInfo,
        securityTeamMembers: teamMembers,
        noTeamStakeholders: [],
        noTeamSecurityModel: '',
        ...scopePayload
      }
    } else if (personalInfo.hasSecurityTeam === 'no') {
      const stakeholders = (personalInfo.noTeamStakeholders || []).filter(
        (s) => s.name?.trim() || s.email?.trim() || s.designation?.trim() || s.responsibility?.trim()
      )
      const completeRows = stakeholders.filter(
        (s) => s.name?.trim() && s.designation?.trim() && s.responsibility?.trim()
      )
      if (completeRows.length === 0) {
        setError('Add at least one person: name, designation, and responsibility are required (email recommended).')
        return
      }
      const incomplete = stakeholders.some(
        (s) => (s.name || s.designation || s.responsibility || s.email) &&
          !(s.name?.trim() && s.designation?.trim() && s.responsibility?.trim())
      )
      if (incomplete) {
        setError('Each row you started must include name, designation, and responsibility (or clear the row).')
        return
      }
      if (!personalInfo.noTeamSecurityModel?.trim()) {
        setError('Briefly describe how security is operated without a dedicated team (e.g. IT + management reviews).')
        return
      }
      const primary = completeRows[0]
      normalizedPersonalInfo = {
        ...personalInfo,
        cisoName: '',
        cisoEmail: '',
        cisoTitle: '',
        securityTeamMembers: [],
        noTeamStakeholders: completeRows,
        // Back-compat for exports / older ISMS copy
        securityOwnerName: primary.name,
        securityOwnerEmail: primary.email || '',
        securityOwnerRole: primary.designation,
        ...scopePayload
      }
    } else {
      setError('Select whether you have an Information Security Team (Yes or No).')
      return
    }

    try {
      await fetch(`${API_BASE}/api/assessment/personal-info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: normalizedPersonalInfo })
      })
    } catch {
      // Continue even if backend profile endpoint is unavailable.
    }

    saveStepData('personalInfo', {
      exists: true,
      uploaded: false,
      completed: true,
      data: normalizedPersonalInfo,
      file: null
    })
    refreshState()
    goToStep('ismsPolicy')
  }

  const fetchQuestions = async (docType) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(docType === 'isms' ? `${API_BASE}/api/isms/smart-questions` : `${API_BASE}/api/questions/${docType}`)
      const data = await parseJsonResponse(res)
      if (data.success) {
        if (docType === 'isms') {
          setIsmsSections(data.sections || [])
          const flat = (data.sections || []).flatMap((section) => section.questions || [])
          setQuestions(flat)
          setAnswers(data.answers || {})
          setIsmsGamification(data.gamification || null)
          setActiveSectionKey(data.sections?.[0]?.key || '')
        } else {
          if (docType === 'gap') {
            const gapRes = await fetch(`${API_BASE}/api/gap/controls`, { headers: authHeaders() })
            const gapData = await parseJsonResponse(gapRes)
            if (gapData.success) {
              setGapControls(gapData.controls || [])
              setGapReport(gapData.report || null)
              setQuestions([])
            } else {
              setError(gapData.error || 'Unable to load gap controls.')
            }
          } else if (docType === 'risk') {
            const riskRes = await fetch(`${API_BASE}/api/risk/profile`, { headers: authHeaders() })
            const riskData = await parseJsonResponse(riskRes)
            if (riskData.success) {
              setRiskAssets((riskData.assets || []).length > 0 ? riskData.assets : [defaultAssetRow()])
              setRiskNetworkProfile(riskData.networkProfile || {})
              setRiskSoftwareControls(riskData.softwareControls || {})
              setRiskThreatLibrary(riskData.threatLibrary || [])
              setRiskRegister(riskData.risks || [])
              setRiskReport(riskData.report || null)
              setQuestions([])
            } else {
              setError(riskData.error || 'Unable to load risk profile.')
            }
          } else if (docType === 'soa') {
            const soaRes = await fetch(`${API_BASE}/api/soa/controls`, { headers: authHeaders() })
            const soaData = await parseJsonResponse(soaRes)
            if (soaData.success) {
              setSoaControls(soaData.controls || [])
              setQuestions([])
            } else {
              setError(soaData.error || 'Unable to load SOA controls.')
            }
          } else {
            const baseQuestions = data.questions || []
            setQuestions(baseQuestions)
          }
        }
      } else {
        setError(data.error || 'Unable to load questions.')
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const handleDocAnswer = (answer) => {
    setHasDoc(answer)
    setResult('')
    setError('')
    if (!current) return
    saveStepData(current.key, { exists: answer === 'yes' })
    refreshState()
    if (current?.apiId === 'isms') {
      if (!hasAuthToken()) {
        setError('Missing Bearer token. Please login again.')
        return
      }
      fetch(`${API_BASE}/api/isms/has-policy`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ hasPolicy: answer })
      }).catch(() => {})
    }
    if (answer === 'no' && current.apiId) fetchQuestions(current.apiId)
  }

  const handleUpload = async () => {
    if (!selectedFile || !current?.apiId) {
      setError('Please select a file.')
      return
    }
    if (!hasAuthToken()) {
      setError('Missing Bearer token. Please login again.')
      return
    }
    setLoading(true)
    setError('')
    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      const res = await fetch(`${API_BASE}/api/upload/${current.apiId}`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData
      })
      const data = await parseJsonResponse(res)
      if (!data.success) {
        setError(data.error || 'Upload failed.')
      } else {
        setResult(data.analysis || 'Document uploaded successfully.')
        saveStepData(current.key, {
          exists: true,
          uploaded: true,
          completed: true,
          data: { analysis: data.analysis || '' },
          file: {
            name: selectedFile.name,
            type: selectedFile.type,
            uploadedAt: new Date().toISOString()
          }
        })
        refreshState()
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const handleSaveAnswers = async () => {
    if (!current?.apiId) return
    if (!hasAuthToken()) {
      setError('Missing Bearer token. Please login again.')
      return
    }
    if (current.apiId === 'isms') {
      const missing = {}
      questions.forEach((q) => {
        const missingFields = getMissingRequiredFields(q)
        if (missingFields.length > 0) {
          missing[q.id] = missingFields.map((f) => f.key)
        }
      })
      setFieldErrors(missing)
      if (Object.keys(missing).length > 0) {
        setError('Complete all required Who/What/How/Where/Frequency fields before continuing.')
        return
      }
    } else if (current.apiId !== 'gap' && Object.keys(answers).length < questions.length) {
      setError('Please answer all questions.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const saveEndpoint =
        current.apiId === 'isms'
          ? `${API_BASE}/api/isms/answers`
          : current.apiId === 'gap'
            ? `${API_BASE}/api/gap/answers`
            : `${API_BASE}/api/answers/${current.apiId}`
      const saveRes = await fetch(saveEndpoint, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(
          current.apiId === 'gap'
            ? {
                validations: Object.fromEntries(
                  gapControls.map((c) => [c.id, c.validation])
                )
              }
            : { answers, finalize: current.apiId === 'isms' }
        )
      })
      const saveData = await parseJsonResponse(saveRes)
      if (!saveData.success) {
        if (Array.isArray(saveData.validationErrors)) {
          const mapped = {}
          saveData.validationErrors.forEach((e) => {
            if (!mapped[e.questionId]) mapped[e.questionId] = []
            mapped[e.questionId].push(e.field)
          })
          setFieldErrors(mapped)
        }
        setError(saveData.error || 'Unable to save answers.')
        setLoading(false)
        return
      }
      if (current.apiId === 'isms') {
        setWeakWarnings(saveData.weakWarnings || [])
        setIsmsGamification(saveData.gamification || null)
        setFieldErrors({})
        setResult('Saved. Continue with Gap, Risk, and SoA. Final ISMS generation is enabled only after all assessment steps are complete.')
        saveStepData(current.key, {
          exists: false,
          uploaded: false,
          completed: true,
          data: { answers, generated: false },
          file: null
        })
        refreshState()
      } else if (current.apiId === 'gap') {
        setGapControls(saveData.controls || [])
        setGapReport(saveData.report || null)
        setResult('Gap assessment validation and scoring completed.')
        saveStepData(current.key, {
          exists: false,
          uploaded: false,
          completed: true,
          data: { report: saveData.report || {}, validated: true },
          file: null
        })
        refreshState()
      } else if (current.apiId === 'risk') {
        const [assetsRes, networkRes, softwareRes, generateRes] = await Promise.all([
          fetch(`${API_BASE}/api/risk/assets`, {
            method: 'POST',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ assets: riskAssets })
          }),
          fetch(`${API_BASE}/api/risk/network-profile`, {
            method: 'POST',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ networkProfile: riskNetworkProfile })
          }),
          fetch(`${API_BASE}/api/risk/software-controls`, {
            method: 'POST',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ softwareControls: riskSoftwareControls })
          }),
          fetch(`${API_BASE}/api/risk/generate`, {
            method: 'POST',
            headers: authHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({})
          })
        ])
        const generated = await parseJsonResponse(generateRes)
        if (!generated.success) {
          setError(generated.error || 'Unable to generate risk register.')
          setLoading(false)
          return
        }
        setRiskRegister(generated.risks || [])
        setRiskReport(generated.report || null)
        setResult('Risk register generated and saved. Continue to SOA.')
        saveStepData(current.key, {
          exists: false,
          uploaded: false,
          completed: true,
          data: { report: generated.report || {}, generatedRisks: (generated.risks || []).length },
          file: null
        })
        refreshState()
      } else if (current.apiId === 'soa') {
        const generateRes = await fetch(`${API_BASE}/api/soa/generate`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({})
        })
        const generated = await parseJsonResponse(generateRes)
        if (!generated.success) {
          setError(generated.error || 'Unable to auto-generate SOA controls.')
          setLoading(false)
          return
        }
        const saveRes = await fetch(`${API_BASE}/api/soa/controls/save`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ controls: soaControls.length > 0 ? soaControls : generated.controls || [] })
        })
        const saved = await parseJsonResponse(saveRes)
        if (!saved.success) {
          setError(saved.error || 'Unable to save SOA controls.')
          setLoading(false)
          return
        }
        setSoaControls(soaControls.length > 0 ? soaControls : generated.controls || [])
        setResult('SOA controls auto-generated from ISMS, Gap, and Risk data and saved.')
        saveStepData(current.key, {
          exists: false,
          uploaded: false,
          completed: true,
          data: { generated: true, controlCount: (soaControls.length > 0 ? soaControls : generated.controls || []).length },
          file: null
        })
        refreshState()
      } else {
        const res = await fetch(`${API_BASE}/api/generate/${current.apiId}`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({})
        })
        const data = await parseJsonResponse(res)
        if (!data.success) {
          setError(data.error || 'Unable to generate output.')
        } else {
          setResult(data.document?.substring(0, 1000) || 'Completed using questionnaire fallback.')
          saveStepData(current.key, {
            exists: false,
            uploaded: false,
            completed: true,
            data: { answers, generated: true },
            file: null
          })
          refreshState()
        }
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!(current?.apiId === 'isms' && hasDoc === 'no' && Object.keys(answers).length > 0)) return
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current)
    autoSaveRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/isms/answers`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ answers })
        })
        const data = await parseJsonResponse(res)
        if (data.success) {
          setWeakWarnings(data.weakWarnings || [])
          setIsmsGamification(data.gamification || null)
        }
      } catch {
        // Keep local answers as source of truth if autosave API fails.
      }
    }, 700)
    return () => clearTimeout(autoSaveRef.current)
  }, [answers, current?.apiId, hasDoc])

  useEffect(() => {
    if (!current || currentStep === 'personalInfo') return
    if (hydratedStepRef.current === currentStep) return
    hydratedStepRef.current = currentStep

    const stepState = assessmentState?.[currentStep] || {}
    const hasStoredData = Object.keys(stepState.data || {}).length > 0
    const inferredHasDoc = stepState.uploaded || stepState.exists ? 'yes' : (stepState.completed || hasStoredData ? 'no' : null)
    if (!inferredHasDoc) return

    setHasDoc(inferredHasDoc)

    if (inferredHasDoc === 'yes') {
      if (stepState.file) setSelectedFile(stepState.file)
      if (stepState.data?.analysis) setResult(stepState.data.analysis)
      return
    }

    if (current.apiId === 'gap') {
      if (stepState.data?.report) setGapReport(stepState.data.report)
      fetchQuestions('gap')
    } else if (current.apiId === 'risk') {
      fetchQuestions('risk')
    } else if (current.apiId === 'soa') {
      fetchQuestions('soa')
    } else if (current.apiId === 'isms' && !stepState.uploaded) {
      fetchQuestions('isms')
    }
  }, [assessmentState, current, currentStep])

  const handlePreview = async () => {
    try {
      if (!hasAuthToken()) {
        setError('Missing Bearer token. Please login again.')
        return
      }
      const res = await fetch(`${API_BASE}/api/isms/preview`, { headers: authHeaders() })
      const data = await parseJsonResponse(res)
      if (data.success) {
        setIsmsPreview(data.preview)
        setIsmsGamification(data.gamification || null)
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const handleGenerateFinalPolicy = async () => {
    try {
      if (!hasAuthToken()) {
        setError('Missing Bearer token. Please login again.')
        return
      }
      const res = await fetch(`${API_BASE}/api/isms/generate-final`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({})
      })
      const data = await parseJsonResponse(res)
      if (!data.success) {
        setError(data.error || 'Unable to generate ISMS policy.')
        return
      }
      setResult(data.document || 'ISMS policy generated.')
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleSkipStep = () => {
    if (!current) return
    saveStepData(current.key, {
      exists: false,
      uploaded: false,
      completed: true,
      data: {
        skipped: true,
        skippedAt: new Date().toISOString()
      },
      file: null
    })
    refreshState()
    setError('')
    setResult(`${current.title} skipped for testing.`)
    goNextStep()
  }

  const downloadIsmsExport = (format) => {
    const url = `${API_BASE}/api/isms/export?format=${format}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
        <div className="card p-6 border border-primary/20 bg-gradient-to-r from-primary/10 to-transparent">
          <h1 className="text-2xl font-bold text-white mb-0">Assessment Flow</h1>
          <p className="text-zinc-400 mb-3">Step dependency is strict. Locked steps cannot start before prerequisites are complete.</p>
          <p className="text-zinc-400 mb-3">Please take  a pause and answer each question.</p>
          {canResume && <button onClick={handleResume} className="text-sm text-primary hover:text-primary-light transition-colors">Resume Assessment</button>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          {steps.map((step, index) => {
            const locked = !checkEligibility(step.key, assessmentState).allowed
            const complete = isStepCompleted(step.key, assessmentState)
            const active = step.key === currentStep
            return (
              <button
                key={step.key}
                onClick={() => goToStep(step.key)}
                className={`py-2 px-2 rounded-xl text-xs border flex items-center justify-center gap-1 transition-all ${
                  active ? 'bg-primary/20 text-primary-light border-primary/50 shadow-lg shadow-primary/10' :
                  complete ? 'bg-success/10 border-success/30 text-success' :
                  locked ? 'bg-dark-700/60 border-dark-600 text-zinc-500' : 'bg-dark-700/40 border-white/10 text-zinc-300 hover:border-primary/30'
                }`}
              >
                {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                {index + 1}. {step.title}
              </button>
            )
          })}
        </div>

        {currentStep === 'personalInfo' ? (
          <div className="card p-8">
            <h2 className="text-xl font-semibold text-white mb-1">Step 1: Organization profile</h2>
            <p className="text-xs text-zinc-500 mb-4">Assessor, HR (Clause 7), scope & divisions (Clause 4.3), then security ownership.</p>
            <div className="space-y-3 mb-4">
              <input className="input-field" placeholder="Full Name" value={personalInfo.fullName} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, fullName: e.target.value }))} />
              <input className="input-field" placeholder="Email" value={personalInfo.email} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, email: e.target.value }))} />
              <input className="input-field" placeholder="Organization / Business Unit" value={personalInfo.organization} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, organization: e.target.value }))} />
              <input className="input-field" placeholder="Company Legal Name" value={personalInfo.companyName} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, companyName: e.target.value }))} />

              <div className="pt-3 border-t border-white/5 space-y-3">
                <p className="text-sm text-primary-light font-medium">HR / People operations (ISO 27001 — Clause 7)</p>
                <p className="text-xs text-zinc-500">Primary HR contact for screening, contracts, awareness, joiner-mover-leaver, and HR-related incidents.</p>
                <input className="input-field" placeholder="HR contact full name" value={personalInfo.hrContactName} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, hrContactName: e.target.value }))} />
                <input className="input-field" placeholder="HR work email" value={personalInfo.hrContactEmail} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, hrContactEmail: e.target.value }))} />
                <input className="input-field" placeholder="HR title / designation (e.g. HR Manager, Head of People)" value={personalInfo.hrContactTitle} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, hrContactTitle: e.target.value }))} />
              </div>

              <div className="pt-3 border-t border-white/5 space-y-3">
                <p className="text-sm text-primary-light font-medium">ISMS scope & divisions (ISO 27001 — Clause 4.3)</p>
                <label className="block text-sm text-zinc-400 mb-2">What does this assessment / ISMS scope cover?</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: 'whole_organization', label: 'Whole organization' },
                    { id: 'selected_divisions', label: 'Specific divisions / sites / units' }
                  ].map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPersonalInfo((prev) => ({ ...prev, scopeCoverage: id }))}
                      className={`py-2 px-3 rounded-lg text-sm transition-all duration-200 border ${
                        personalInfo.scopeCoverage === id
                          ? 'bg-primary text-white border-primary'
                          : 'bg-dark-700 text-zinc-300 border-white/10 hover:border-primary/40'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {personalInfo.scopeCoverage === 'whole_organization' && (
                  <textarea
                    className="input-field min-h-[88px]"
                    placeholder="Describe scope: legal entities, countries/regions, main products or services, and any explicit exclusions."
                    value={personalInfo.scopeNarrative}
                    onChange={(e) => setPersonalInfo((prev) => ({ ...prev, scopeNarrative: e.target.value }))}
                  />
                )}
                {personalInfo.scopeCoverage === 'selected_divisions' && (
                  <div className="space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <label className="text-sm text-zinc-400">In-scope divisions / sites / business units</label>
                      <button type="button" onClick={addDivision} className="text-xs text-primary hover:text-primary-light">+ Add division / site</button>
                    </div>
                    {(personalInfo.divisions || [defaultDivisionRow()]).map((div, idx) => (
                      <div key={`div-${idx}`} className="grid grid-cols-1 md:grid-cols-3 gap-2 bg-dark-800/60 p-3 rounded-xl border border-white/5">
                        <input className="input-field" placeholder="Division / unit / site name" value={div.unitName} onChange={(e) => updateDivision(idx, 'unitName', e.target.value)} />
                        <input className="input-field" placeholder="Location (city / country / site)" value={div.locationOrSite} onChange={(e) => updateDivision(idx, 'locationOrSite', e.target.value)} />
                        <div className="flex gap-2">
                          <input className="input-field flex-1" placeholder="Approx. headcount (e.g. 1–50, 200+)" value={div.headcountBand} onChange={(e) => updateDivision(idx, 'headcountBand', e.target.value)} />
                          {(personalInfo.divisions || []).length > 1 && (
                            <button type="button" onClick={() => removeDivision(idx)} className="px-3 rounded-lg bg-danger/10 text-danger hover:bg-danger/20 shrink-0">X</button>
                          )}
                        </div>
                      </div>
                    ))}
                    <textarea
                      className="input-field min-h-[72px]"
                      placeholder="Optional: shared services, group IT, or interfaces between these units and the rest of the company."
                      value={personalInfo.scopeNarrative}
                      onChange={(e) => setPersonalInfo((prev) => ({ ...prev, scopeNarrative: e.target.value }))}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm text-zinc-400 mb-2">Do you have a dedicated Information Security Team?</label>
                <div className="flex gap-2">
                  {['yes', 'no'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setHasSecurityTeamChoice(opt)}
                      className={`flex-1 py-2 rounded-lg transition-all duration-200 ${personalInfo.hasSecurityTeam === opt ? 'bg-primary text-white' : 'bg-dark-700 text-zinc-300 hover:bg-dark-600'}`}
                    >
                      {opt.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {personalInfo.hasSecurityTeam === 'yes' && (
                <div className="space-y-3 pt-2 border-t border-white/5 animate-fadeIn">
                  <p className="text-sm text-primary-light font-medium">Security team path</p>
                  <input className="input-field" placeholder="CISO / Information Security Lead Name" value={personalInfo.cisoName} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, cisoName: e.target.value }))} />
                  <input className="input-field" placeholder="CISO / IS Lead Email" value={personalInfo.cisoEmail} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, cisoEmail: e.target.value }))} />
                  <input className="input-field" placeholder="CISO / IS Lead Designation" value={personalInfo.cisoTitle} onChange={(e) => setPersonalInfo((prev) => ({ ...prev, cisoTitle: e.target.value }))} />
                  <div className="pt-2">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm text-zinc-400">Team members (Name, Role, Responsibility)</label>
                      <button type="button" onClick={addTeamMember} className="text-xs text-primary hover:text-primary-light">+ Add Member</button>
                    </div>
                    <div className="space-y-3">
                      {personalInfo.securityTeamMembers.map((member, idx) => (
                        <div key={`member-${idx}`} className="grid grid-cols-1 md:grid-cols-3 gap-2 bg-dark-800/60 p-3 rounded-xl border border-white/5 transition-all duration-200">
                          <input className="input-field" placeholder="Member Name" value={member.name} onChange={(e) => updateTeamMember(idx, 'name', e.target.value)} />
                          <input className="input-field" placeholder="Role" value={member.role} onChange={(e) => updateTeamMember(idx, 'role', e.target.value)} />
                          <div className="flex gap-2">
                            <input className="input-field" placeholder="Responsibility" value={member.responsibility} onChange={(e) => updateTeamMember(idx, 'responsibility', e.target.value)} />
                            {personalInfo.securityTeamMembers.length > 1 && (
                              <button type="button" onClick={() => removeTeamMember(idx)} className="px-3 rounded-lg bg-danger/10 text-danger hover:bg-danger/20">X</button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {personalInfo.hasSecurityTeam === 'no' && (
                <div className="space-y-3 pt-2 border-t border-white/5 animate-fadeIn">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm text-primary-light font-medium">No dedicated team — who does the security work? add atleast two person </p>
                      <p className="text-xs text-zinc-500 mt-1">Add rows below for people who own security work without a dedicated IS team.</p>
                    </div>
                    <button type="button" onClick={addNoTeamStakeholder} className="text-xs text-primary hover:text-primary-light shrink-0">+ Add person</button>
                  </div>
                  <div className="space-y-3">
                    {(personalInfo.noTeamStakeholders || [defaultNoTeamStakeholder()]).map((row, idx) => (
                      <div
                        key={`nostake-${idx}`}
                        className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-dark-800/60 p-3 rounded-xl border border-white/5 transition-all duration-200"
                      >
                        <input
                          className="input-field"
                          placeholder="Full name"
                          value={row.name}
                          onChange={(e) => updateNoTeamStakeholder(idx, 'name', e.target.value)}
                        />
                        <input
                          className="input-field"
                          placeholder="Work email (recommended)"
                          value={row.email}
                          onChange={(e) => updateNoTeamStakeholder(idx, 'email', e.target.value)}
                        />
                        <input
                          className="input-field"
                          placeholder="Designation / title (e.g. IT Manager, COO)"
                          value={row.designation}
                          onChange={(e) => updateNoTeamStakeholder(idx, 'designation', e.target.value)}
                        />
                        <div className="flex gap-2">
                          <input
                            className="input-field flex-1"
                            placeholder="Security responsibility (what they own)"
                            value={row.responsibility}
                            onChange={(e) => updateNoTeamStakeholder(idx, 'responsibility', e.target.value)}
                          />
                          {(personalInfo.noTeamStakeholders || []).length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeNoTeamStakeholder(idx)}
                              className="px-3 rounded-lg bg-danger/10 text-danger hover:bg-danger/20 shrink-0"
                              aria-label="Remove row"
                            >
                              X
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <textarea
                    className="input-field min-h-[88px]"
                    placeholder="How is information security operated overall without a dedicated team? (e.g. IT runs controls, monthly management review, external consultant)"
                    value={personalInfo.noTeamSecurityModel}
                    onChange={(e) => setPersonalInfo((prev) => ({ ...prev, noTeamSecurityModel: e.target.value }))}
                  />
                </div>
              )}
            </div>
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <button onClick={handlePersonalInfoSave} className="btn-primary w-full">Save & Continue</button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="card p-8">
              <h2 className="text-xl font-semibold text-white mb-2">{current?.title}</h2>
              <p className="text-zinc-400 mb-4">{current?.ask}</p>
              {isLocked ? (
                <p className="text-red-600 font-medium">{lockReason}</p>
              ) : (
                <div className="space-y-3">
                  <div className="flex gap-4">
                    <button
                      onClick={() => handleDocAnswer('yes')}
                      className={`flex-1 py-3 rounded-xl border-2 transition-all ${hasDoc === 'yes' ? 'border-success bg-success/10 text-success' : 'border-white/20 text-zinc-300 hover:border-success/40'}`}
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => handleDocAnswer('no')}
                      className={`flex-1 py-3 rounded-xl border-2 transition-all ${hasDoc === 'no' ? 'border-primary bg-primary/10 text-primary-light' : 'border-white/20 text-zinc-300 hover:border-primary/40'}`}
                    >
                      No
                    </button>
                  </div>
                  {hasDoc === 'yes' && <p className="text-xs text-zinc-500">Great. Please upload your existing document.</p>}
                  {hasDoc === 'no' && <p className="text-xs text-zinc-500">No problem. We will prepare it using guided questions.</p>}
                </div>
              )}
            </div>

            {!isLocked && hasDoc === 'yes' && (
              <div className="card p-8 overflow-hidden">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white tracking-tight">Upload {current?.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                    Drag and drop or browse. We accept policy and register files in standard formats; analysis runs on your backend.
                  </p>
                </div>
                <DocumentUploadZone
                  selectedFile={selectedFile}
                  onFileSelect={setSelectedFile}
                  disabled={loading}
                  accept=".pdf,.docx,.xlsx"
                />
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={!selectedFile || loading}
                  className="btn-primary mt-6 w-full disabled:pointer-events-none disabled:opacity-45"
                >
                  {loading ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <Loader className="h-4 w-4 animate-spin" />
                      Uploading…
                    </span>
                  ) : (
                    'Upload & analyze'
                  )}
                </button>
              </div>
            )}

            {!isLocked && hasDoc === 'no' && questions.length > 0 && (
              <div className="card p-8">
                {current?.apiId === 'isms' ? (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                      <div className="rounded-xl border border-white/10 bg-dark-800/40 p-4 lg:col-span-1">
                        <p className="text-xs text-zinc-400 mb-3">Policy Tree</p>
                        <div className="space-y-2 max-h-[520px] overflow-auto pr-1">
                          {(ismsSections || []).map((section) => {
                            const question = (section.questions || [])[0]
                            const done = question ? isQuestionComplete(question) : false
                            return (
                              <button
                                key={section.key}
                                type="button"
                                onClick={() => setActiveSectionKey(section.key)}
                                className={`w-full text-left rounded-lg px-3 py-2 border transition ${
                                  activeSectionKey === section.key
                                    ? 'border-primary/60 bg-primary/10 text-white'
                                    : done
                                      ? 'border-success/35 bg-success/10 text-success'
                                      : 'border-white/10 bg-dark-700/50 text-zinc-300'
                                }`}
                              >
                                <p className="text-[11px] text-zinc-500">{question?.treePath || section.title}</p>
                                <p className="text-sm font-medium">{section.title}</p>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <div className="lg:col-span-3 space-y-4">
                        {weakWarnings.length > 0 && (
                          <div className="rounded-lg border border-warning/35 bg-warning/10 p-3 text-warning text-sm">
                            Answer too weak for policy generation. Strengthen short/repetitive responses with control-level detail.
                          </div>
                        )}
                        {(ismsSections || [])
                          .filter((s) => !activeSectionKey || s.key === activeSectionKey)
                          .map((section) => {
                            const sectionQuestions = section.questions || []
                            return sectionQuestions.map((q) => (
                              <div key={q.id} className="rounded-xl border border-white/10 bg-dark-800/50 p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                  <h3 className="text-base font-semibold text-white">{section.title}</h3>
                                  <span className="text-xs text-zinc-400">{isQuestionComplete(q) ? 'Completed badge' : 'Locked until complete'}</span>
                                </div>
                                <p className="text-xs text-zinc-500">{q.treePath}</p>
                                <p className="text-sm text-zinc-300">{q.question}</p>
                                {q.helperText && (
                                  <div className="rounded-lg border border-info/30 bg-info/10 p-3">
                                    <p className="text-xs text-info mb-1">Helper (easy explanation)</p>
                                    <p className="text-sm text-zinc-200">{q.helperText}</p>
                                  </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {(q.fields || []).map((field) => {
                                    const showField = !field.dependsOn || answers[q.id]?.[field.dependsOn.key] === field.dependsOn.value
                                    if (!showField) return null
                                    const hasError = fieldErrors[q.id]?.includes(field.key)
                                    if (field.type === 'select' || field.type === 'single_choice') {
                                      return (
                                        <select
                                          key={`${q.id}-${field.key}`}
                                          className={`input-field ${hasError ? 'border-danger' : ''}`}
                                          style={{ colorScheme: 'dark' }}
                                          value={answers[q.id]?.[field.key] || ''}
                                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: { ...(prev[q.id] || {}), [field.key]: e.target.value } }))}
                                        >
                                          <option value="">{field.label}</option>
                                          {(field.options || []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                                        </select>
                                      )
                                    }
                                    if (field.type === 'long_text') {
                                      return (
                                        <textarea
                                          key={`${q.id}-${field.key}`}
                                          className={`input-field min-h-[96px] ${hasError ? 'border-danger focus:border-danger' : ''}`}
                                          placeholder={field.placeholder || field.label}
                                          value={answers[q.id]?.[field.key] || ''}
                                          onChange={(e) => {
                                            const nextValue = e.target.value
                                            setAnswers((prev) => ({ ...prev, [q.id]: { ...(prev[q.id] || {}), [field.key]: nextValue } }))
                                          }}
                                        />
                                      )
                                    }
                                    if (field.type === 'checkbox_group') {
                                      const values = answers[q.id]?.[field.key] || []
                                      return (
                                        <div key={`${q.id}-${field.key}`} className={`rounded-xl border p-3 ${hasError ? 'border-danger' : 'border-white/10'} md:col-span-2`}>
                                          <p className="text-sm text-zinc-300 mb-2">{field.label}</p>
                                          <div className="flex flex-wrap gap-2">
                                            {(field.options || []).map((opt) => {
                                              const active = values.includes(opt)
                                              return (
                                                <button
                                                  key={opt}
                                                  type="button"
                                                  onClick={() => {
                                                    const next = active ? values.filter((v) => v !== opt) : [...values, opt]
                                                    setAnswers((prev) => ({ ...prev, [q.id]: { ...(prev[q.id] || {}), [field.key]: next } }))
                                                  }}
                                                  className={`px-3 py-1.5 rounded-lg text-xs border ${active ? 'bg-primary/20 border-primary/40 text-primary-light' : 'border-white/10 text-zinc-400 hover:border-primary/30'}`}
                                                >
                                                  {opt}
                                                </button>
                                              )
                                            })}
                                          </div>
                                        </div>
                                      )
                                    }
                                    if (field.type === 'fill_blanks') {
                                      const valueObj = answers[q.id]?.[field.key] || {}
                                      return (
                                        <div key={`${q.id}-${field.key}`} className={`rounded-xl border p-3 ${hasError ? 'border-danger' : 'border-white/10'} md:col-span-2`}>
                                          <p className="text-sm text-zinc-300 mb-2">{field.label}</p>
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            {(field.blanks || []).map((blank) => (
                                              <input
                                                key={blank.key}
                                                className="input-field"
                                                placeholder={blank.placeholder || blank.label}
                                                value={valueObj[blank.key] || ''}
                                                onChange={(e) =>
                                                  setAnswers((prev) => ({
                                                    ...prev,
                                                    [q.id]: {
                                                      ...(prev[q.id] || {}),
                                                      [field.key]: { ...(valueObj || {}), [blank.key]: e.target.value }
                                                    }
                                                  }))
                                                }
                                              />
                                            ))}
                                          </div>
                                        </div>
                                      )
                                    }
                                    if (field.type === 'rank_order') {
                                      const options = answers[q.id]?.[field.key] || field.options || []
                                      const move = (idx, dir) => {
                                        const next = [...options]
                                        const target = idx + dir
                                        if (target < 0 || target >= next.length) return
                                        ;[next[idx], next[target]] = [next[target], next[idx]]
                                        setAnswers((prev) => ({ ...prev, [q.id]: { ...(prev[q.id] || {}), [field.key]: next } }))
                                      }
                                      return (
                                        <div key={`${q.id}-${field.key}`} className={`rounded-xl border p-3 ${hasError ? 'border-danger' : 'border-white/10'} md:col-span-2`}>
                                          <p className="text-sm text-zinc-300 mb-2">{field.label} (rank)</p>
                                          <div className="space-y-2">
                                            {options.map((opt, idx) => (
                                              <div key={`${opt}-${idx}`} className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-300">
                                                <span>{idx + 1}. {opt}</span>
                                                <div className="flex gap-1">
                                                  <button type="button" className="btn-secondary px-2 py-1" onClick={() => move(idx, -1)}>Up</button>
                                                  <button type="button" className="btn-secondary px-2 py-1" onClick={() => move(idx, 1)}>Down</button>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )
                                    }
                                    if (field.type === 'tag_list') {
                                      return (
                                        <input
                                          key={`${q.id}-${field.key}`}
                                          className={`input-field ${hasError ? 'border-danger focus:border-danger' : ''}`}
                                          placeholder={field.placeholder || 'Comma separated values'}
                                          value={answers[q.id]?.[field.key] || ''}
                                          onChange={(e) => {
                                            const nextValue = e.target.value
                                            setAnswers((prev) => ({ ...prev, [q.id]: { ...(prev[q.id] || {}), [field.key]: nextValue } }))
                                          }}
                                        />
                                      )
                                    }
                                    return (
                                      <input
                                        key={`${q.id}-${field.key}`}
                                        className={`input-field ${hasError ? 'border-danger focus:border-danger' : ''}`}
                                        placeholder={field.placeholder || field.label}
                                        value={answers[q.id]?.[field.key] || ''}
                                        onChange={(e) => {
                                          const nextValue = e.target.value
                                          setAnswers((prev) => ({ ...prev, [q.id]: { ...(prev[q.id] || {}), [field.key]: nextValue } }))
                                        }}
                                      />
                                    )
                                  })}
                                </div>
                                {!isQuestionComplete(q) && (
                                  <p className="text-xs text-danger">Missing or weak: {getMissingRequiredFields(q).map((f) => f.label).join(', ')}</p>
                                )}
                                {(() => {
                                  const helper = buildPolicySentence(q, answers[q.id] || {})
                                  if (!helper) return null
                                  return (
                                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                                      <p className="text-xs text-primary-light mb-1">Draft helper for non-technical users</p>
                                      <p className="text-sm text-zinc-300">{helper}</p>
                                    </div>
                                  )
                                })()}
                              </div>
                            ))
                          })}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                      <button onClick={handlePreview} className="btn-secondary">Preview Policy</button>
                      <button onClick={handleSaveAnswers} disabled={loading} className="btn-primary disabled:opacity-50">
                        {loading ? 'Saving...' : 'Save & Continue'}
                      </button>
                      <button onClick={handleSkipStep} className="btn-secondary">Skip All & Next</button>
                      <button onClick={handleGenerateFinalPolicy} className="btn-secondary">Final Generate</button>
                      <button onClick={() => downloadIsmsExport('pdf')} className="btn-secondary">Export PDF</button>
                      <button onClick={() => downloadIsmsExport('docx')} className="btn-secondary">Export DOCX</button>
                    </div>
                    {ismsPreview && (
                      <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
                        <p className="text-sm text-primary-light mb-2">Preview (no OpenAI cost)</p>
                        <pre className="text-xs text-zinc-300 max-h-52 overflow-auto">{JSON.stringify(ismsPreview, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {questions.map((q) => (
                      <div key={q.id} className="mb-4">
                        <label className="block font-medium text-white mb-2">{q.question}</label>
                        {q.type === 'text' ? (
                          <input type="text" value={answers[q.id] || ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} className="input-field" />
                        ) : q.type === 'yesno' ? (
                          <div className="flex gap-2">
                            {['yes', 'no'].map((opt) => (
                              <button key={opt} onClick={() => setAnswers({ ...answers, [q.id]: opt })} className={`flex-1 py-2 rounded-lg transition-all ${answers[q.id] === opt ? 'bg-primary text-white' : 'bg-dark-700 text-zinc-300 hover:bg-dark-600'}`}>{opt.toUpperCase()}</button>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {(q.options || []).map((opt) => (
                              <button key={opt} onClick={() => setAnswers({ ...answers, [q.id]: opt })} className={`px-3 py-1 rounded-lg transition-all ${answers[q.id] === opt ? 'bg-primary text-white' : 'bg-dark-700 text-zinc-300 hover:bg-dark-600'}`}>{opt}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <button onClick={handleSaveAnswers} disabled={loading || Object.keys(answers).length < questions.length} className="btn-primary w-full disabled:opacity-50">
                        {loading ? 'Saving...' : 'Save & Generate'}
                      </button>
                      <button onClick={handleSkipStep} className="btn-secondary w-full">Skip All & Next</button>
                    </div>
                  </>
                )}
              </div>
            )}

            {!isLocked && hasDoc === 'no' && current?.apiId === 'gap' && gapControls.length > 0 && (
              <div className="card p-8 space-y-4">
                <h3 className="text-lg font-semibold text-white">Gap Validation & Maturity Scoring</h3>
                <p className="text-sm text-zinc-400">Reused ISMS answers are prefilled. Only validate documentation, owner, evidence, and maturity.</p>
                <div className="space-y-4 max-h-[560px] overflow-auto pr-1">
                  {gapControls.map((control) => (
                    <div
                      key={control.id}
                      className={`rounded-xl border p-4 ${control.critical_gap ? 'border-danger/40 bg-danger/5' : 'border-white/10 bg-dark-800/40'}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium text-white">{control.control_name}</p>
                        <span className="text-xs text-zinc-400">{control.iso_clause}</span>
                      </div>
                      <p className="mt-2 text-sm text-zinc-400">ISMS answer: {control.base_answer}</p>
                      {control.weak_base_answer ? (
                        <p className="mt-2 text-sm text-danger">Critical gap auto-detected (missing/weak/No answer). Maturity locked at 0.</p>
                      ) : (
                        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                          <label className="flex items-center gap-2 text-sm text-zinc-300">
                            <input
                              type="checkbox"
                              checked={Boolean(control.validation?.is_documented)}
                              onChange={(e) =>
                                setGapControls((prev) =>
                                  prev.map((c) =>
                                    c.id === control.id
                                      ? { ...c, validation: { ...(c.validation || {}), is_documented: e.target.checked } }
                                      : c
                                  )
                                )
                              }
                            />
                            Is documented
                          </label>
                          <input
                            className="input-field"
                            placeholder="Validation owner"
                            value={control.validation?.owner || ''}
                            onChange={(e) =>
                              setGapControls((prev) =>
                                prev.map((c) =>
                                  c.id === control.id
                                    ? { ...c, validation: { ...(c.validation || {}), owner: e.target.value } }
                                    : c
                                )
                              )
                            }
                          />
                          <input
                            className={`input-field ${!(control.validation?.evidence || '').trim() ? 'border-warning/50' : ''}`}
                            placeholder="Evidence reference (doc/link)"
                            value={control.validation?.evidence || ''}
                            onChange={(e) =>
                              setGapControls((prev) =>
                                prev.map((c) =>
                                  c.id === control.id
                                    ? { ...c, validation: { ...(c.validation || {}), evidence: e.target.value } }
                                    : c
                                )
                              )
                            }
                          />
                          <div>
                            <label className="text-xs text-zinc-400">Maturity: {control.validation?.maturity ?? 0}</label>
                            <input
                              type="range"
                              min={0}
                              max={5}
                              step={1}
                              value={control.validation?.maturity ?? 0}
                              onChange={(e) =>
                                setGapControls((prev) =>
                                  prev.map((c) =>
                                    c.id === control.id
                                      ? { ...c, validation: { ...(c.validation || {}), maturity: Number(e.target.value) } }
                                      : c
                                  )
                                )
                              }
                              className="w-full"
                            />
                          </div>
                        </div>
                      )}
                      <p className="mt-2 text-xs text-zinc-500">Gap Score: {control.gap_score} (Expected maturity: 4)</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button onClick={handleSaveAnswers} className="btn-primary">Save Gap Validation</button>
                  <button onClick={handleSkipStep} className="btn-secondary">Skip All & Next</button>
                </div>
                {gapReport && (
                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
                    <p className="text-sm text-primary-light mb-2">Gap Assessment Report Snapshot</p>
                    {(() => {
                      const findings = prettyGapFindings(gapReport)
                      const byClause = findings.reduce((acc, item) => {
                        const clause = item.iso_clause || 'Unknown clause'
                        acc[clause] = (acc[clause] || 0) + 1
                        return acc
                      }, {})
                      const topClauses = Object.entries(byClause)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 5)
                      return (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                            <div className="rounded-lg border border-white/10 bg-dark-800/50 p-3">
                              <p className="text-xs text-zinc-500">Critical gaps</p>
                              <p className="text-xl font-semibold text-danger">{findings.length}</p>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-dark-800/50 p-3">
                              <p className="text-xs text-zinc-500">Clauses impacted</p>
                              <p className="text-xl font-semibold text-warning">{Object.keys(byClause).length}</p>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-dark-800/50 p-3">
                              <p className="text-xs text-zinc-500">Report type</p>
                              <p className="text-sm font-medium text-zinc-200">Gap readiness review</p>
                            </div>
                          </div>

                          {topClauses.length > 0 && (
                            <div className="rounded-lg border border-white/10 bg-dark-800/40 p-3">
                              <p className="text-xs text-zinc-400 mb-2">Top impacted clauses</p>
                              <div className="flex flex-wrap gap-2">
                                {topClauses.map(([clause, count]) => (
                                  <span key={clause} className="px-2 py-1 rounded-md bg-danger/10 border border-danger/30 text-xs text-danger">
                                    {clause}: {count}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="rounded-lg border border-white/10 bg-dark-800/40">
                            <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-white/10 text-xs text-zinc-400">
                              <div className="col-span-5">Control</div>
                              <div className="col-span-3">ISO Clause</div>
                              <div className="col-span-4">Missing / Issue</div>
                            </div>
                            <div className="max-h-60 overflow-auto">
                              {findings.length === 0 ? (
                                <p className="px-3 py-3 text-sm text-zinc-400">No critical gaps reported.</p>
                              ) : (
                                findings.map((item, idx) => (
                                  <div key={`${item.control_name || 'control'}-${idx}`} className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-white/5 text-xs">
                                    <div className="col-span-5 text-zinc-200">{item.control_name || 'Unnamed control'}</div>
                                    <div className="col-span-3 text-zinc-400">{item.iso_clause || 'N/A'}</div>
                                    <div className="col-span-4 text-danger">
                                      {asArray(item.missing_items).join(', ') || item.base_answer || 'Insufficient evidence'}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>
            )}

            {!isLocked && hasDoc === 'no' && current?.apiId === 'gap' && !loading && gapControls.length === 0 && (
              <div className="card p-8">
                <p className="text-sm text-zinc-300 mb-3">
                  Guided Gap controls are not loaded yet. If you are not logged in or the session expired, this step will not open.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button onClick={() => fetchQuestions('gap')} className="btn-primary">Retry Load Gap Controls</button>
                  <button onClick={handleSkipStep} className="btn-secondary">Skip All & Next</button>
                </div>
              </div>
            )}

            {!isLocked && hasDoc === 'no' && current?.apiId === 'risk' && (
              <div className="card p-8 space-y-5">
                <h3 className="text-lg font-semibold text-white">Asset-Centric Risk Assessment Engine</h3>
                <p className="text-sm text-zinc-400">Add assets, environment controls, then auto-generate an auditor-ready risk register.</p>

                <div className="rounded-xl border border-white/10 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-primary-light">Asset Registry</p>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setRiskAssets((prev) => [...prev, defaultAssetRow()])}
                    >
                      + Add Asset
                    </button>
                  </div>
                  <div className="space-y-3 max-h-[360px] overflow-auto pr-1">
                    {(riskAssets || []).map((asset, idx) => (
                      <div key={`${asset.asset_id}-${idx}`} className={`rounded-lg border p-3 ${asset.critical_asset ? 'border-danger/40 bg-danger/5' : 'border-white/10 bg-dark-800/40'}`}>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                          <input className="input-field" placeholder="Asset ID" value={asset.asset_id || ''} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, asset_id: e.target.value } : a))} />
                          <input className="input-field" placeholder="Asset Name" value={asset.asset_name || ''} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, asset_name: e.target.value } : a))} />
                          <select className="input-field" value={asset.asset_type || 'Hardware'} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, asset_type: e.target.value } : a))}>
                            {['Hardware', 'Software', 'Data', 'Network', 'People'].map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                          <select className="input-field" value={asset.classification || 'Internal'} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, classification: e.target.value } : a))}>
                            {['Public', 'Internal', 'Confidential', 'Critical'].map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                          <input className="input-field" placeholder="IP Address" value={asset.ip_address || ''} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, ip_address: e.target.value } : a))} />
                          <input className="input-field" placeholder="Owner Name" value={asset.owner_name || ''} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, owner_name: e.target.value } : a))} />
                          <input className="input-field" placeholder="Department" value={asset.department || ''} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, department: e.target.value } : a))} />
                          <input className="input-field" placeholder="Platform / OS" value={asset.platform || ''} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, platform: e.target.value } : a))} />
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-3">
                          {[
                            ['antivirus_enabled', 'Antivirus'],
                            ['backup_enabled', 'Backup'],
                            ['encryption_enabled', 'Encryption'],
                            ['access_control_enabled', 'Access Control'],
                            ['logging_enabled', 'Logging']
                          ].map(([key, label]) => (
                            <label key={key} className="flex items-center gap-2 text-xs text-zinc-300">
                              <input type="checkbox" checked={Boolean(asset[key])} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, [key]: e.target.checked } : a))} />
                              {label}
                            </label>
                          ))}
                          <label className="flex items-center gap-2 text-xs text-danger">
                            <input type="checkbox" checked={Boolean(asset.critical_asset)} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, critical_asset: e.target.checked } : a))} />
                            Critical Asset
                          </label>
                          <label className="flex items-center gap-2 text-xs text-zinc-300">
                            <input type="checkbox" checked={Boolean(asset.internet_facing)} onChange={(e) => setRiskAssets((prev) => prev.map((a, i) => i === idx ? { ...a, internet_facing: e.target.checked } : a))} />
                            Internet Facing
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-white/10 p-4 space-y-2">
                    <p className="text-sm text-primary-light">Network & Infrastructure</p>
                    <input className="input-field" placeholder="ISP provider" value={riskNetworkProfile.isp_provider || ''} onChange={(e) => setRiskNetworkProfile((prev) => ({ ...prev, isp_provider: e.target.value }))} />
                    <input className="input-field" placeholder="Bandwidth" value={riskNetworkProfile.bandwidth || ''} onChange={(e) => setRiskNetworkProfile((prev) => ({ ...prev, bandwidth: e.target.value }))} />
                    <select className="input-field" value={riskNetworkProfile.network_segmentation || 'None'} onChange={(e) => setRiskNetworkProfile((prev) => ({ ...prev, network_segmentation: e.target.value }))}>
                      {['None', 'VLAN', 'Zero Trust'].map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                    <label className="flex items-center gap-2 text-xs text-zinc-300">
                      <input type="checkbox" checked={Boolean(riskNetworkProfile.firewall_enabled)} onChange={(e) => setRiskNetworkProfile((prev) => ({ ...prev, firewall_enabled: e.target.checked }))} />
                      Firewall Enabled
                    </label>
                  </div>
                  <div className="rounded-xl border border-white/10 p-4 space-y-2">
                    <p className="text-sm text-primary-light">Software & Endpoint Security</p>
                    <select className="input-field" value={riskSoftwareControls.endpoint_protection || 'AV'} onChange={(e) => setRiskSoftwareControls((prev) => ({ ...prev, endpoint_protection: e.target.value }))}>
                      {['AV', 'EDR', 'XDR'].map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                    <textarea className="input-field min-h-[72px]" placeholder="Patch management process" value={riskSoftwareControls.patch_management_process || ''} onChange={(e) => setRiskSoftwareControls((prev) => ({ ...prev, patch_management_process: e.target.value }))} />
                    <label className="flex items-center gap-2 text-xs text-zinc-300">
                      <input type="checkbox" checked={Boolean(riskSoftwareControls.pirated_software_present)} onChange={(e) => setRiskSoftwareControls((prev) => ({ ...prev, pirated_software_present: e.target.checked }))} />
                      Pirated/modified software present
                    </label>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 p-4">
                  <p className="text-sm text-zinc-400 mb-2">Threat library: {(riskThreatLibrary || []).join(', ')}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <button onClick={handleSaveAnswers} className="btn-primary">Generate Risk Register</button>
                    <button onClick={handleSkipStep} className="btn-secondary">Skip All & Next</button>
                  </div>
                </div>

                {riskReport && (
                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
                    <p className="text-sm text-primary-light mb-2">Risk Summary Dashboard Snapshot</p>
                    <p className="text-xs text-zinc-400 mb-2">
                      Risk Score %: {riskReport.risk_score_percent || 0} | Security Posture: {riskReport.security_posture_score || 0}
                    </p>
                    <pre className="text-xs text-zinc-300 max-h-56 overflow-auto">{JSON.stringify(riskReport, null, 2)}</pre>
                  </div>
                )}

                {riskRegister.length > 0 && (
                  <div className="rounded-xl border border-white/10 p-4">
                    <p className="text-sm text-primary-light mb-2">Risk Register (Top 50)</p>
                    <div className="max-h-[320px] overflow-auto space-y-2 pr-1">
                      {riskRegister.slice(0, 50).map((risk, idx) => (
                        <div key={`${risk.risk_id}-${idx}`} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300">
                          {risk.asset_name} | {risk.threat} | Score {risk.risk_score} ({risk.risk_level}) | {risk.vulnerability}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isLocked && hasDoc === 'no' && current?.apiId === 'soa' && (
              <div className="card p-8 space-y-4">
                <h3 className="text-lg font-semibold text-white">Automated Statement of Applicability</h3>
                <p className="text-sm text-zinc-400">Generated from ISMS responses, Gap controls, and Risk register with full audit traceability.</p>
                <div className="flex flex-wrap gap-2">
                  {['all', 'Implemented', 'Partially Implemented', 'Not Implemented', 'Not Applicable'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setSoaStatusFilter(status)}
                      className={`btn-secondary ${soaStatusFilter === status ? '!border-primary/60 !text-primary-light' : ''}`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
                <div className="space-y-2 max-h-[520px] overflow-auto pr-1">
                  {(soaControls || [])
                    .filter((c) => soaStatusFilter === 'all' || c.implementation_status === soaStatusFilter)
                    .map((control) => (
                      <div
                        key={control.control_id}
                        className={`rounded-xl border p-4 ${control.critical_missing ? 'border-danger/50 bg-danger/5' : 'border-white/10 bg-dark-800/40'}`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-white">{control.control_id} - {control.control_name}</p>
                          <span className="text-xs text-zinc-400">{control.implementation_status}</span>
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">{control.domain}</p>
                        <p className="text-sm text-zinc-300 mt-2">{control.justification}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-3">
                          <label className="flex items-center gap-2 text-xs text-zinc-300">
                            <input
                              type="checkbox"
                              checked={Boolean(control.applicable)}
                              onChange={(e) =>
                                setSoaControls((prev) =>
                                  prev.map((c) => c.control_id === control.control_id ? { ...c, applicable: e.target.checked } : c)
                                )
                              }
                            />
                            Applicable
                          </label>
                          <select
                            className="input-field"
                            value={control.implementation_status || 'Not Implemented'}
                            onChange={(e) =>
                              setSoaControls((prev) =>
                                prev.map((c) => c.control_id === control.control_id ? { ...c, implementation_status: e.target.value } : c)
                              )
                            }
                          >
                            {['Implemented', 'Partially Implemented', 'Not Implemented', 'Not Applicable'].map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                          <input
                            className="input-field md:col-span-2"
                            placeholder="Evidence upload placeholder (doc link/reference)"
                            value={control.evidence_ref || ''}
                            onChange={(e) =>
                              setSoaControls((prev) =>
                                prev.map((c) => c.control_id === control.control_id ? { ...c, evidence_ref: e.target.value } : c)
                              )
                            }
                          />
                        </div>
                        <p className="text-xs text-zinc-500 mt-2">
                          Linked risks: {(control.linked_risks || []).length} | Linked gaps: {(control.linked_gaps || []).length}
                        </p>
                      </div>
                    ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button onClick={handleSaveAnswers} className="btn-primary">Generate & Save SOA</button>
                  <button onClick={handleSkipStep} className="btn-secondary">Skip All & Next</button>
                </div>
              </div>
            )}

            {result && (
              <div className="card p-8">
                <div className="flex items-center gap-2 text-green-600 mb-3">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">{current?.title} completed</span>
                </div>
                {parsedResult ? (
                  <div className="bg-dark-700/70 border border-white/10 p-4 rounded-xl text-sm text-zinc-200 max-h-72 overflow-auto mb-4 space-y-3">
                    {resultVerdict && (
                      <div className={`rounded-lg border p-3 ${resultVerdict.box}`}>
                        <p className={`text-sm font-semibold ${resultVerdict.tone}`}>Assessment status: {resultVerdict.level}</p>
                        <p className="text-xs text-zinc-200 mt-1">{resultVerdict.summary}</p>
                      </div>
                    )}
                    {topUserActions.length > 0 && (
                      <div className="rounded-lg border border-white/10 bg-dark-800/50 p-3">
                        <p className="text-sm text-primary-light font-medium mb-1">What you should do now</p>
                        <ul className="list-disc pl-5 space-y-1 text-xs text-zinc-200">
                          {topUserActions.map((item, idx) => (
                            <li key={`action-${idx}`}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="rounded-lg border border-primary/25 bg-primary/5 p-3">
                      <p className="text-sm text-primary-light font-medium">Readable Report View</p>
                      <p className="text-xs text-zinc-400">Structured in sections for non-technical users.</p>
                    </div>
                    {renderStructuredValue(parsedResult)}
                  </div>
                ) : (
                  <pre className="bg-dark-700 p-4 rounded-xl text-sm text-zinc-300 max-h-64 overflow-auto mb-4 whitespace-pre-wrap">{result}</pre>
                )}
                {currentStep !== 'soa' ? (
                  <div className="space-y-2">
                    <button onClick={goNextStep} className="btn-primary w-full">Next Step</button>
                    <p className="text-xs text-zinc-400">{nextStepDescription}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button className="btn-primary w-full">Assessment Complete</button>
                    <p className="text-xs text-zinc-400">{nextStepDescription}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="card p-8 text-center mt-6">
            <Loader className="w-8 h-8 mx-auto mb-3 animate-spin text-blue-600" />
            <p className="text-zinc-400">Processing...</p>
          </div>
        )}
        {error && <p className="text-red-500 mt-4">{error}</p>}
      </div>
    </Layout>
  )
}