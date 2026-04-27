import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { useQuestionnaire } from '../context/QuestionnaireContext'
import { useAuth } from '../context/AuthContext'
import { documentsApi } from '../api/client'
import { questionBank } from '../data/questions'
import { 
  CheckCircle, Circle, Square, CheckSquare, Sparkles, Loader, Trophy, 
  FileText, BarChart3, Shield, ClipboardCheck, Download, ArrowRight, 
  User, Building, Mail, Users, Briefcase, AlertTriangle, 
  Play, RotateCcw, FileSpreadsheet, FileBadge2, Wand2, Package, 
  Check, X, Clock, TrendingUp, Calendar, ChevronRight
} from 'lucide-react'

import { getApiBaseUrl } from '../lib/apiBase'

const API_BASE_URL = getApiBaseUrl()

const severityStyles = {
  critical: 'border-l-danger bg-danger/5',
  high: 'border-l-warning bg-warning/5',
  medium: 'border-l-primary bg-primary/5',
  low: 'border-l-zinc-500 bg-zinc-500/5'
}

export default function Questionnaire() {
  const navigate = useNavigate()
  const { user } = useAuth()
const {
    currentQuestion, answers, progress, loading, error,
    phase, phases, phaseProgress, totalPhases, currentClause, report,
    initialData, preassessmentComplete,
    initializePreassessment, submitInitialAnswer, submitClauseAnswer, 
    getComplianceScore, getClauseProgress, reset, generateReport
  } = useQuestionnaire()
  
  const [answer, setAnswer] = useState(null)
  const [textAnswer, setTextAnswer] = useState('')
  const [multiSelect, setMultiSelect] = useState([])
  const [downloadingDoc, setDownloadingDoc] = useState(null)

  const preassessmentSteps = useMemo(() => [
    { id: 'assessor_name', icon: User, label: 'Full Name', type: 'text' },
    { id: 'assessor_role', icon: Briefcase, label: 'Your Role', type: 'text' },
    { id: 'assessor_email', icon: Mail, label: 'Email Address', type: 'email' },
    { id: 'org_name', icon: Building, label: 'Organization', type: 'text' },
    { id: 'org_size', icon: Users, label: 'Company Size', type: 'choice' },
    { id: 'assessment_scope', icon: Shield, label: 'Assessment Scope', type: 'choice' },
    { id: 'industry', icon: Building, label: 'Industry', type: 'choice' },
    { id: 'certification_goal', icon: ClipboardCheck, label: 'Goal', type: 'choice' }
  ], [])

  const initialize = useCallback(async () => {
    if (!user) {
      navigate('/login')
      return
    }
    await initializePreassessment()
  }, [user, navigate, initializePreassessment])

  useEffect(() => {
    initialize()
  }, [])

  useEffect(() => {
    if (currentQuestion) {
      const savedAnswer = answers[currentQuestion.id]
      if (savedAnswer !== undefined) {
        if (currentQuestion.type === 'multiselect') {
          setMultiSelect(Array.isArray(savedAnswer) ? savedAnswer : [])
          setAnswer(null)
        } else if (currentQuestion.type === 'text' || currentQuestion.type === 'email') {
          setTextAnswer(savedAnswer)
          setAnswer(null)
        } else {
          setAnswer(savedAnswer)
          setTextAnswer('')
          setMultiSelect([])
        }
      } else {
        setAnswer(null)
        setTextAnswer('')
        setMultiSelect([])
      }
    }
  }, [currentQuestion, answers])

  const handlePreassessmentSubmit = async () => {
    let value
    if (currentQuestion.type === 'multiselect') {
      value = multiSelect
    } else if (currentQuestion.type === 'choice') {
      value = answer
    } else {
      value = textAnswer
    }
    if (!value || (Array.isArray(value) && value.length === 0)) return
    
    try {
      await submitInitialAnswer(currentQuestion.id, value)
      setAnswer(null)
      setTextAnswer('')
      setMultiSelect([])
    } catch (e) {
      console.error(e)
    }
  }

  const handleClauseSubmit = async () => {
    let value
    if (currentQuestion.type === 'multiselect') {
      value = multiSelect
    } else if (currentQuestion.type === 'choice') {
      value = answer
    } else {
      value = answer
    }
    if (!value || (Array.isArray(value) && value.length === 0)) return
    
    try {
      await submitClauseAnswer(currentQuestion.id, value)
      setAnswer(null)
      setMultiSelect([])
    } catch (e) {
      console.error(e)
    }
  }

  const handleFinish = async () => {
    await generateReport()
  }

  const toggleMultiSelect = (option) => {
    setMultiSelect(prev => 
      prev.includes(option) ? prev.filter(o => o !== option) : [...prev, option]
    )
  }

  const downloadDocument = async (docType) => {
    if (downloadingDoc) return
    setDownloadingDoc(docType)
    
    try {
      let blob
      let fileName
      
      switch (docType) {
        case 'pdf-report':
          blob = await documentsApi.generatePdfReport(answers, initialData)
          fileName = `ISO27001_Assessment_Report_${(initialData?.organizationName || 'Organization').replace(/\s+/g, '_')}.pdf`
          break
        case 'gap-assessment':
          blob = await documentsApi.generateGapAssessment(answers, initialData)
          fileName = `GAP_Assessment_${(initialData?.organizationName || 'Organization').replace(/\s+/g, '_')}.xlsx`
          break
        case 'soa':
          blob = await documentsApi.generateSOA(answers, initialData)
          fileName = `SOA_${(initialData?.organizationName || 'Organization').replace(/\s+/g, '_')}.xlsx`
          break
        case 'isms-policy':
          const info = await documentsApi.getISMSPolicyInfo()
          if (info?.downloadUrl) {
            const token = localStorage.getItem('itc_token')
            const response = await fetch(`${API_BASE_URL}${info.downloadUrl}`, {
              headers: { 'Authorization': `Bearer ${token}` }
            })
            blob = await response.blob()
            fileName = `ISMS_Policy_Template.docx`
          }
          break
      }
      
      if (blob) {
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (err) {
      console.error('Download failed:', err)
    } finally {
      setTimeout(() => setDownloadingDoc(null), 1000)
    }
  }

  // Loading state
  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
            <p className="text-zinc-400">Loading...</p>
          </div>
        </div>
      </Layout>
    )
  }

  // Error state
  if (error) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center card p-8">
            <AlertTriangle className="w-12 h-12 text-danger mx-auto mb-4" />
            <p className="text-danger mb-4">{error}</p>
            <button onClick={initialize} className="btn-primary">Try Again</button>
          </div>
        </div>
      </Layout>
    )
  }

  // Assessment complete state - Download Center
  if (phaseProgress >= totalPhases && preassessmentComplete) {
    const score = getComplianceScore()
    const riskLevel = score >= 80 ? 'LOW' : score >= 60 ? 'MEDIUM' : 'HIGH'
    const riskColor = riskLevel === 'LOW' ? 'text-success' : riskLevel === 'MEDIUM' ? 'text-warning' : 'text-danger'
    
    const documentCards = [
      {
        id: 'pdf-report',
        icon: FileText,
        title: 'Assessment Report',
        description: 'Complete compliance report with executive summary, clause-by-clause analysis, and recommendations',
        format: 'PDF',
        color: 'from-blue-500 to-blue-600',
        size: '~2 MB'
      },
      {
        id: 'gap-assessment',
        icon: FileSpreadsheet,
        title: 'Gap Assessment',
        description: 'Detailed spreadsheet mapping your current controls against ISO 27001 requirements',
        format: 'XLSX',
        color: 'from-emerald-500 to-emerald-600',
        size: '~150 KB'
      },
      {
        id: 'soa',
        icon: FileBadge2,
        title: 'Statement of Applicability',
        description: 'ISO 27001 Annex A controls with applicability and implementation status',
        format: 'XLSX',
        color: 'from-amber-500 to-amber-600',
        size: '~100 KB'
      },
      {
        id: 'isms-policy',
        icon: Package,
        title: 'ISMS Policy Template',
        description: '30-page comprehensive Information Security Management System Policy template',
        format: 'DOCX',
        color: 'from-purple-500 to-purple-600',
        size: '~500 KB'
      }
    ]
    
    return (
      <Layout>
        <div className="space-y-8 animate-fadeIn max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-success to-success/70 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white">Assessment Complete!</h1>
            <p className="text-zinc-500 mt-2">Your ISO 27001 compliance assessment has been generated</p>
          </div>
          
          {/* Results Summary */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Results Summary
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-5 bg-gradient-to-br from-dark-700/50 to-dark-800/50 rounded-xl border border-white/5">
                <p className="text-4xl font-bold text-primary mb-1">{score}%</p>
                <p className="text-sm text-zinc-500">Compliance Score</p>
                <div className="mt-2 h-1.5 bg-dark-600 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-primary to-primary-light transition-all" 
                    style={{ width: `${score}%` }} 
                  />
                </div>
              </div>
              
              <div className="p-5 bg-dark-700/50 rounded-xl border border-white/5">
                <p className={`text-2xl font-bold mb-1 ${riskColor}`}>{riskLevel} RISK</p>
                <p className="text-sm text-zinc-500">Current Risk Level</p>
              </div>
              
              <div className="p-5 bg-dark-700/50 rounded-xl border border-white/5">
                <p className="text-2xl font-bold text-white mb-1">{Object.keys(answers).filter(k => !k.startsWith('assessor') && !k.startsWith('org') && !k.startsWith('industry') && !k.startsWith('certification')).length}</p>
                <p className="text-sm text-zinc-500">Controls Assessed</p>
              </div>
            </div>
            
            {/* Clause Progress */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {['4', '5', '6', '7', '8', '9'].map(clause => (
                <div key={clause} className="p-3 bg-dark-700/30 rounded-lg text-center">
                  <p className="text-xs text-zinc-500 mb-1">Clause {clause}</p>
                  <p className="text-lg font-bold text-primary">{getClauseProgress(clause)}%</p>
                </div>
              ))}
            </div>
          </div>
          
          {/* Download Center */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                <Download className="w-5 h-5 text-primary" />
                Download Center
              </h2>
              <span className="text-sm text-zinc-500">Click to download</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {documentCards.map((doc) => {
                const Icon = doc.icon
                const isDownloading = downloadingDoc === doc.id
                
                return (
                  <button
                    key={doc.id}
                    onClick={() => downloadDocument(doc.id)}
                    disabled={isDownloading}
                    className="group p-5 bg-dark-700/50 border border-white/5 rounded-xl hover:border-primary/50 hover:bg-dark-600/50 transition-all text-left"
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${doc.color} flex items-center justify-center flex-shrink-0`}>
                        {isDownloading ? (
                          <Loader className="w-6 h-6 text-white animate-spin" />
                        ) : (
                          <Icon className="w-6 h-6 text-white" />
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-white truncate">{doc.title}</h3>
                          <span className="px-2 py-0.5 bg-dark-600 text-zinc-400 text-xs rounded">
                            {doc.format}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-500 mb-2 line-clamp-2">{doc.description}</p>
                        <div className="flex items-center gap-2 text-xs text-zinc-600">
                          <span>{doc.size}</span>
                          {!isDownloading && (
                            <span className="flex items-center gap-1 text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                              Download <ChevronRight className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
          
          {/* AI Enhancement Option */}
          <div className="card p-6 border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center flex-shrink-0">
                <Wand2 className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-white mb-1">AI-Powered Policy Enhancement</h3>
                <p className="text-sm text-zinc-500 mb-3">
                  Let AI customize your ISMS Policy template based on your assessment answers. 
                  This will take approximately 30 seconds and uses ~500 OpenAI credits.
                </p>
                <button className="btn-secondary flex items-center gap-2">
                  <Wand2 className="w-4 h-4" />
                  Enhance with AI
                </button>
              </div>
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button 
              onClick={() => { reset(); navigate('/dashboard'); }}
              className="flex-1 btn-secondary flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Return to Dashboard
            </button>
            <button 
              onClick={() => { reset(); navigate('/'); }}
              className="flex-1 btn-secondary flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Start New Assessment
            </button>
          </div>
        </div>
      </Layout>
    )
  }

  // Pre-assessment screen
  if (phase === 'preassessment') {
    const currentStep = currentQuestion
    const completedCount = preassessmentSteps.filter(s => answers[s.id]).length
    const progressPercent = (completedCount / preassessmentSteps.length) * 100
    
    return (
      <Layout>
        <div className="space-y-8 animate-fadeIn max-w-2xl mx-auto">
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-primary to-primary-light rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">ISO 27001 Assessment</h1>
            <p className="text-zinc-500 mt-2">Let's start with some basic information</p>
          </div>
          
          <div className="card p-6">
            <div className="mb-6">
              <div className="flex justify-between text-sm text-zinc-500 mb-3">
                <span>Step {completedCount + 1} of {preassessmentSteps.length}</span>
                <span className="text-primary font-medium">{Math.round(progressPercent)}%</span>
              </div>
              <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary to-primary-light transition-all" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
            
            {currentStep && (
              <div>
                <label className="block text-lg text-white mb-4">{currentStep.question}</label>
                
                {currentStep.type === 'choice' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                    {currentStep.options?.map(opt => (
                      <button
                        key={opt}
                        onClick={() => setAnswer(opt)}
                        className={`p-4 rounded-xl border-2 text-left flex justify-between ${
                          answer === opt ? 'border-primary bg-primary/10' : 'border-dark-600 hover:border-primary/50'
                        }`}
                      >
                        <span className="font-medium text-white">{opt}</span>
                        {answer === opt ? <CheckCircle className="w-5 h-5 text-primary" /> : <Circle className="w-5 h-5 text-zinc-600" />}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    type={currentStep.type}
                    value={textAnswer}
                    onChange={(e) => setTextAnswer(e.target.value)}
                    className="input-field mb-6"
                    placeholder={`Enter ${currentStep.label?.toLowerCase() || 'your answer'}`}
                  />
                )}
                
                <button 
                  onClick={handlePreassessmentSubmit}
                  disabled={currentStep.type === 'choice' ? !answer : !textAnswer}
                  className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {completedCount === preassessmentSteps.length - 1 ? (
                    <>
                      <Play className="w-4 h-4" />
                      Start Assessment
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </Layout>
    )
  }

  // Clause questions screen
  if (!currentQuestion) {
    return (
      <Layout>
        <div className="text-center py-20">
          <Loader className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
          <p className="text-zinc-400">Loading question...</p>
          <button onClick={initialize} className="btn-primary mt-4">Restart</button>
        </div>
      </Layout>
    )
  }

  const completedCount = progress.completed || 0
  const totalCount = progress.total || 1
  const progressPercent = (completedCount / totalCount) * 100

  return (
    <Layout>
      <div className="space-y-8 animate-fadeIn max-w-3xl mx-auto">
        {/* Phase indicators */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 overflow-x-auto">
            {phases.map((p, i) => {
              const isActive = p.id === phase || p.id === currentClause
              const isCompleted = i < phaseProgress - 1
              return (
                <div key={p.id} className={`flex items-center ${isActive ? 'text-primary' : isCompleted ? 'text-success' : 'text-zinc-600'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs ${
                    isActive ? 'bg-primary/20' : isCompleted ? 'bg-success/20' : 'bg-dark-700'
                  }`}>
                    {isCompleted ? <CheckCircle className="w-4 h-4" /> : i + 1}
                  </div>
                  {i < phases.length - 1 && <div className={`w-4 h-0.5 ${isCompleted ? 'bg-success' : 'bg-dark-700'}`} />}
                </div>
              )
            })}
          </div>
          <div className="text-right">
            <p className="text-zinc-500 text-sm">Clause {currentClause} of 9</p>
            <p className="text-primary font-medium">{phases.find(p => p.id === currentClause)?.title}</p>
          </div>
        </div>
        
        {/* Question card */}
        <div className={`card p-8 border-l-4 ${severityStyles[currentQuestion.severity] || ''}`}>
          <div className="mb-6">
            <div className="flex justify-between text-sm text-zinc-500 mb-3">
              <span className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span>{currentQuestion.clause} - {currentQuestion.title}</span>
              </span>
              <span className="text-primary font-medium">{Math.round(progressPercent)}%</span>
            </div>
            <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary to-primary-light transition-all" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
          
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 bg-primary/10 text-primary-light text-xs rounded-lg">
                {currentQuestion.clause?.toUpperCase()}
              </span>
              <span className={`px-3 py-1 text-xs rounded-lg ${
                currentQuestion.severity === 'critical' ? 'bg-danger/10 text-danger' :
                currentQuestion.severity === 'high' ? 'bg-warning/10 text-warning' :
                'bg-dark-700 text-zinc-400'
              }`}>
                {currentQuestion.severity?.toUpperCase() || 'REQUIRED'}
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white">{currentQuestion.question}</h2>
            {currentQuestion.guidance && (
              <p className="text-sm text-zinc-400 mt-2 italic">{currentQuestion.guidance}</p>
            )}
          </div>
          
          {/* Yes/No buttons */}
          {currentQuestion.type === 'yesno' && (
            <div className="grid grid-cols-2 gap-4 mb-6">
              {['Yes', 'No'].map(opt => (
                <button
                  key={opt}
                  onClick={() => setAnswer(opt)}
                  className={`p-6 rounded-xl border-2 text-center ${
                    answer === opt ? 'border-primary bg-primary/10' : 'border-dark-600 hover:border-primary/50'
                  }`}
                >
                  <span className="font-medium text-white text-lg">{opt}</span>
                </button>
              ))}
            </div>
          )}
          
          {/* Choice buttons */}
          {currentQuestion.type === 'choice' && currentQuestion.options && (
            <div className="grid grid-cols-1 gap-3 mb-6">
              {currentQuestion.options.map(opt => (
                <button
                  key={opt}
                  onClick={() => setAnswer(opt)}
                  className={`p-4 rounded-xl border-2 text-left flex justify-between ${
                    answer === opt ? 'border-primary bg-primary/10' : 'border-dark-600 hover:border-primary/50'
                  }`}
                >
                  <span className="font-medium text-white text-sm">{opt}</span>
                  {answer === opt ? <CheckCircle className="w-5 h-5 text-primary" /> : <Circle className="w-5 h-5 text-zinc-600" />}
                </button>
              ))}
            </div>
          )}
          
          {/* Multi-select */}
          {currentQuestion.type === 'multiselect' && currentQuestion.options && (
            <div className="grid grid-cols-1 gap-3 mb-6">
              <p className="text-sm text-zinc-400 mb-2">Select all that apply:</p>
              {currentQuestion.options.map(opt => {
                const isSelected = multiSelect.includes(opt)
                return (
                  <button
                    key={opt}
                    onClick={() => toggleMultiSelect(opt)}
                    className={`p-4 rounded-xl border-2 text-left flex justify-between ${
                      isSelected ? 'border-primary bg-primary/10' : 'border-dark-600 hover:border-primary/50'
                    }`}
                  >
                    <span className="font-medium text-white text-sm">{opt}</span>
                    {isSelected ? <CheckSquare className="w-5 h-5 text-primary" /> : <Square className="w-5 h-5 text-zinc-600" />}
                  </button>
                )
              })}
            </div>
          )}
          
          <div className="flex justify-between mt-8 pt-6 border-t border-white/5">
            <button onClick={reset} className="btn-secondary flex items-center gap-2">
              <RotateCcw className="w-4 h-4" />
              Restart
            </button>
            <button 
              onClick={handleClauseSubmit} 
              disabled={currentQuestion.type === 'multiselect' ? multiSelect.length === 0 : !answer}
              className="btn-primary flex items-center gap-2 disabled:opacity-50"
            >
              {phaseProgress >= 6 ? 'Finish Assessment' : 'Next'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </Layout>
  )
}