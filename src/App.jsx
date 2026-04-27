import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/AuthContext'
import { QuestionnaireProvider } from './context/QuestionnaireContext'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import Questionnaire from './pages/Questionnaire'
import Policies from './pages/Policies'
import RiskRegister from './pages/RiskRegister'
import GapAnalysis from './pages/GapAnalysis'
import SoA from './pages/SoA'
import Tasks from './pages/Tasks'
import Evidence from './pages/Evidence'
import Settings from './pages/Settings'
import AssessmentFlow from './pages/AssessmentFlow'
import { loadAssessmentState, isStepCompleted } from './utils/assessmentState'
import PrivacyPolicy from './pages/PrivacyPolicy'
import CookiePolicy from './pages/CookiePolicy'
import CookieConsentPopup from './components/CookieConsentPopup'

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" />
  return children
}

function PublicRoute({ children }) {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to="/dashboard" />
  return children
}

function StepGuardRoute({ requiredStep, children }) {
  const state = loadAssessmentState()
  if (!isStepCompleted(requiredStep, state)) {
    return <Navigate to="/assessment" />
  }
  return children
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <CookieConsentPopup />
        <Routes>
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/cookie-policy" element={<CookiePolicy />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/questionnaire" element={<ProtectedRoute><QuestionnaireProvider><Questionnaire /></QuestionnaireProvider></ProtectedRoute>} />
          <Route path="/policies" element={<ProtectedRoute><Policies /></ProtectedRoute>} />
          <Route path="/risk-register" element={<ProtectedRoute><StepGuardRoute requiredStep="gapAssessment"><RiskRegister /></StepGuardRoute></ProtectedRoute>} />
          <Route path="/gap-analysis" element={<ProtectedRoute><GapAnalysis /></ProtectedRoute>} />
          <Route path="/soa" element={<ProtectedRoute><StepGuardRoute requiredStep="riskAssessment"><SoA /></StepGuardRoute></ProtectedRoute>} />
          <Route path="/tasks" element={<ProtectedRoute><Tasks /></ProtectedRoute>} />
          <Route path="/evidence" element={<ProtectedRoute><Evidence /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          <Route path="/assessment" element={<ProtectedRoute><AssessmentFlow /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App