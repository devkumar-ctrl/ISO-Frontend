export const ASSESSMENT_STEPS = ['personalInfo', 'ismsPolicy', 'gapAssessment', 'riskAssessment', 'soa']

const STORAGE_KEYS = {
  personalInfo: 'personalInfo',
  ismsPolicy: 'ismsPolicy',
  gapAssessment: 'gapAssessment',
  riskAssessment: 'riskAssessment',
  soa: 'soa'
}

const DEFAULT_STEP_STATE = {
  exists: false,
  uploaded: false,
  completed: false,
  data: {},
  file: null
}

function cloneDefaultState() {
  return JSON.parse(JSON.stringify(DEFAULT_STEP_STATE))
}

export function getInitialAssessmentState() {
  return {
    personalInfo: cloneDefaultState(),
    ismsPolicy: cloneDefaultState(),
    gapAssessment: cloneDefaultState(),
    riskAssessment: cloneDefaultState(),
    soa: cloneDefaultState()
  }
}

function parseStoredItem(key) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[key])
    if (!raw) return cloneDefaultState()
    const parsed = JSON.parse(raw)
    return { ...cloneDefaultState(), ...parsed }
  } catch {
    return cloneDefaultState()
  }
}

export function loadAssessmentState() {
  return {
    personalInfo: parseStoredItem('personalInfo'),
    ismsPolicy: parseStoredItem('ismsPolicy'),
    gapAssessment: parseStoredItem('gapAssessment'),
    riskAssessment: parseStoredItem('riskAssessment'),
    soa: parseStoredItem('soa')
  }
}

export function saveStepData(step, data) {
  const current = parseStoredItem(step)
  const merged = {
    ...current,
    ...data,
    data: { ...(current.data || {}), ...(data.data || {}) }
  }
  localStorage.setItem(STORAGE_KEYS[step], JSON.stringify(merged))
  return merged
}

export function isStepCompleted(step, state) {
  const item = state?.[step] || parseStoredItem(step)
  return Boolean(item.completed || item.uploaded || (item.exists && Object.keys(item.data || {}).length > 0))
}

export function getStepIndex(step) {
  return ASSESSMENT_STEPS.indexOf(step)
}

export function checkEligibility(step, state) {
  const index = getStepIndex(step)
  if (index < 0) return { allowed: false, reason: 'Unknown assessment step.' }

  const dependencies = {
    personalInfo: [],
    ismsPolicy: ['personalInfo'],
    gapAssessment: ['ismsPolicy'],
    riskAssessment: ['gapAssessment'],
    soa: ['riskAssessment']
  }

  const missing = dependencies[step].filter((dep) => !isStepCompleted(dep, state))

  if (missing.length === 0) return { allowed: true, reason: '' }

  const reasons = {
    personalInfo: 'Complete Personal Info first.',
    ismsPolicy: 'Complete Personal Info first.',
    gapAssessment: 'Complete ISMS Policy first.',
    riskAssessment: 'Complete Gap Assessment first',
    soa: 'Complete Risk Assessment first'
  }

  return { allowed: false, reason: reasons[step] || 'Complete previous step first.' }
}

export function getResumeStep(state) {
  for (const step of ASSESSMENT_STEPS) {
    const eligibility = checkEligibility(step, state)
    if (!eligibility.allowed) return step
    if (!isStepCompleted(step, state)) return step
  }
  return 'soa'
}

