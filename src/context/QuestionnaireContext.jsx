import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { assessmentApi } from '../api/client';
import { questionBank, calculateComplianceScore, getTotalQuestions } from '../data/questions';

const QuestionnaireContext = createContext(null);

const STORAGE_KEY = 'itc_questionnaire_data'

export function QuestionnaireProvider({ children }) {
  const [assessmentId, setAssessmentId] = useState(null)
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [answers, setAnswers] = useState({})
  const [initialData, setInitialData] = useState({})
  const [preassessmentComplete, setPreassessmentComplete] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [phase, setPhase] = useState('preassessment')
  const [phases] = useState([
    { id: 'preassessment', title: 'Initial Setup' },
    { id: '4', title: 'Clause 4 - Context' },
    { id: '5', title: 'Clause 5 - Policies' },
    { id: '6', title: 'Clause 6 - Organization' },
    { id: '7', title: 'Clause 7 - Human Resources' },
    { id: '8', title: 'Clause 8 - Assets' },
    { id: '9', title: 'Clause 9 - Access Control' }
  ])
  const [phaseProgress, setPhaseProgress] = useState(1)
  const [totalPhases] = useState(7)
  const [currentClause, setCurrentClause] = useState('4')
  const [report, setReport] = useState(null)

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const data = JSON.parse(saved)
        if (data.assessmentId) setAssessmentId(data.assessmentId)
        if (data.answers) setAnswers(data.answers)
        if (data.initialData) setInitialData(data.initialData)
        if (data.phase) setPhase(data.phase)
        if (data.currentClause) setCurrentClause(data.currentClause)
        if (data.phaseProgress) setPhaseProgress(data.phaseProgress)
        if (data.preassessmentComplete !== undefined) setPreassessmentComplete(data.preassessmentComplete)
      } catch (e) {
        console.error('Failed to load saved data:', e)
      }
    }
  }, [])

  const saveToStorage = useCallback((data) => {
    const currentData = {
      assessmentId: data.assessmentId || assessmentId,
      answers: data.answers || answers,
      initialData: data.initialData || initialData,
      phase: data.phase || phase,
      currentClause: data.currentClause || currentClause,
      phaseProgress: data.phaseProgress || phaseProgress,
      preassessmentComplete: data.preassessmentComplete ?? preassessmentComplete,
      lastSaved: new Date().toISOString()
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentData))
  }, [assessmentId, answers, initialData, phase, currentClause, phaseProgress, preassessmentComplete])

  const initializePreassessment = useCallback(async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Always start fresh from preassessment
      setPhase('preassessment')
      setPhaseProgress(1)
      setPreassessmentComplete(false)
      setCurrentClause('4')
      setAnswers({})
      setCurrentQuestion(questionBank.preassessment.steps[0])
      
      saveToStorage({
        phase: 'preassessment',
        phaseProgress: 1,
        preassessmentComplete: false,
        currentClause: '4',
        answers: {},
        currentQuestion: questionBank.preassessment.steps[0]
      })
      
      return questionBank.preassessment.steps[0]
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [saveToStorage])

  const submitInitialAnswer = useCallback(async (stepId, answer) => {
    setLoading(true)
    try {
      const newAnswers = { ...answers, [stepId]: answer }
      setAnswers(newAnswers)
      
      const steps = questionBank.preassessment.steps
      const currentIndex = steps.findIndex(s => s.id === stepId)
      
      if (currentIndex < steps.length - 1) {
        // Move to next preassessment step
        const nextStep = steps[currentIndex + 1]
        setCurrentQuestion(nextStep)
        
        // Try to init assessment on backend
        if (currentIndex === 0 && assessmentId === null) {
          try {
            const result = await assessmentApi.init({
              assessorName: newAnswers.assessor_name,
              assessorRole: newAnswers.assessor_role,
              assessorEmail: newAnswers.assessor_email,
              orgName: newAnswers.org_name,
              orgSize: newAnswers.org_size,
              scope: newAnswers.assessment_scope
            })
            if (result.assessmentId) {
              setAssessmentId(result.assessmentId)
            }
          } catch (e) {
            console.log('Backend not available, using local mode')
          }
        }
      } else {
        // Preassessment complete - move to clause 4
        setInitialData({
          assessorName: newAnswers.assessor_name,
          assessorRole: newAnswers.assessor_role,
          assessorEmail: newAnswers.assessor_email,
          organizationName: newAnswers.org_name,
          orgSize: newAnswers.org_size,
          assessmentScope: newAnswers.assessment_scope,
          industry: newAnswers.industry,
          certificationGoal: newAnswers.certification_goal
        })
        setPreassessmentComplete(true)
        setPhase('clause')
        setPhaseProgress(2)
        setCurrentClause('4')
        setCurrentQuestion(questionBank.clauses['4'].controls[0])
        
        saveToStorage({
          initialData: {
            assessorName: newAnswers.assessor_name,
            assessorRole: newAnswers.assessor_role,
            assessorEmail: newAnswers.assessor_email,
            organizationName: newAnswers.org_name,
            orgSize: newAnswers.org_size,
            assessmentScope: newAnswers.assessment_scope,
            industry: newAnswers.industry,
            certificationGoal: newAnswers.certification_goal
          },
          preassessmentComplete: true,
          phase: 'clause',
          phaseProgress: 2,
          currentClause: '4',
          currentQuestion: questionBank.clauses['4'].controls[0]
        })
      }
      
      saveToStorage({ answers: newAnswers })
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [answers, assessmentId, saveToStorage])

  const submitClauseAnswer = useCallback(async (questionId, answer) => {
    setLoading(true)
    try {
      const newAnswers = { ...answers, [questionId]: answer }
      setAnswers(newAnswers)
      
      // Try to sync with backend
      if (assessmentId) {
        try {
          await assessmentApi.answer(assessmentId, questionId, answer, currentClause, phase)
        } catch (e) {
          // Continue without backend sync
        }
      }
      
      // Find next question locally
      const clauseData = questionBank.clauses[currentClause]
      const currentIndex = clauseData.controls.findIndex(c => c.id === questionId)
      
      if (currentIndex < clauseData.controls.length - 1) {
        // Next question in same clause
        setCurrentQuestion(clauseData.controls[currentIndex + 1])
      } else {
        // Move to next clause or finish
        if (currentClause < '9') {
          const nextClauseNum = String(parseInt(currentClause) + 1)
          const nextClauseData = questionBank.clauses[nextClauseNum]
          
          if (nextClauseData) {
            setCurrentClause(nextClauseNum)
            setPhaseProgress(prev => prev + 1)
            setCurrentQuestion(nextClauseData.controls[0])
          }
        } else {
          // Assessment complete
          setPhaseProgress(7)
        }
      }
      
      saveToStorage({ answers: newAnswers })
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [answers, assessmentId, currentClause, phase, saveToStorage])

  const getComplianceScore = useCallback(() => {
    return calculateComplianceScore(answers)
  }, [answers])

  const getClauseProgress = useCallback((clauseNum) => {
    const clause = questionBank.clauses[clauseNum]
    if (!clause) return 0
    
    let answered = 0
    clause.controls.forEach(control => {
      if (answers[control.id] !== undefined) {
        answered++
      }
    })
    
    return Math.round((answered / clause.controls.length) * 100)
  }, [answers])

  const generateReport = useCallback(async () => {
    const score = getComplianceScore()
    
    const reportData = {
      initialData,
      complianceScore: score,
      totalQuestions: getTotalQuestions(),
      answeredQuestions: Object.keys(answers).length,
      answers,
      clauses: {}
    }
    
    Object.keys(questionBank.clauses).forEach(clauseNum => {
      const clause = questionBank.clauses[clauseNum]
      let clauseAnswered = 0
      clause.controls.forEach(c => {
        if (answers[c.id]) clauseAnswered++
      })
      reportData.clauses[clauseNum] = {
        title: clause.title,
        progress: getClauseProgress(clauseNum),
        total: clause.controls.length,
        answered: clauseAnswered
      }
    })
    
    setReport(reportData)
    return reportData
  }, [initialData, answers, getComplianceScore, getClauseProgress])

  const reset = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setAssessmentId(null)
    setAnswers({})
    setInitialData({})
    setPreassessmentComplete(false)
    setPhase('preassessment')
    setPhaseProgress(1)
    setCurrentClause('4')
    setCurrentQuestion(null)
    setReport(null)
    setError(null)
  }, [])

  const progress = useMemo(() => {
    const total = getTotalQuestions()
    return {
      completed: Object.keys(answers).length,
      total: total
    }
  }, [answers])

  return (
    <QuestionnaireContext.Provider value={{
      assessmentId,
      currentQuestion,
      answers,
      progress,
      loading,
      error,
      phase,
      phases,
      phaseProgress,
      totalPhases,
      currentClause,
      report,
      initialData,
      preassessmentComplete,
      initializePreassessment,
      submitInitialAnswer,
      submitClauseAnswer,
      getComplianceScore,
      getClauseProgress,
      generateReport,
      reset
    }}>
      {children}
    </QuestionnaireContext.Provider>
  )
}

export function useQuestionnaire() {
  const context = useContext(QuestionnaireContext)
  if (!context) {
    throw new Error('useQuestionnaire must be used within QuestionnaireProvider')
  }
  return context
}