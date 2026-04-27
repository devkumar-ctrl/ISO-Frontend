export const questionBank = {
  preassessment: {
    steps: [
      { id: 'assessor_name', question: 'What is your full name?', type: 'text', placeholder: 'Enter your full name' },
      { id: 'assessor_role', question: 'What is your role in the organization?', type: 'text', placeholder: 'e.g., CISO, IT Manager, Compliance Officer' },
      { id: 'assessor_email', question: 'What is your email address?', type: 'email', placeholder: 'name@company.com' },
      { id: 'org_name', question: 'What is the organization name being assessed?', type: 'text', placeholder: 'Company name' },
      { id: 'org_size', question: 'How many employees does the organization have?', type: 'choice', options: ['1-10', '11-50', '51-200', '201-500', '500-1000', '1000+'] },
      { id: 'assessment_scope', question: 'What is the scope of this ISO 27001 assessment?', type: 'choice', options: ['Whole Organization', 'Specific Division', 'Specific Department', 'Specific System/Application', 'Multiple Locations', 'Subsidiary/Business Unit'] },
      { id: 'industry', question: 'What industry does your organization operate in?', type: 'choice', options: ['Technology/IT', 'Financial Services', 'Healthcare', 'Manufacturing', 'Retail/E-commerce', 'Government/Public Sector', 'Education', 'Telecommunications', 'Energy/Utilities', 'Other'] },
      { id: 'certification_goal', question: 'What is your primary goal for ISO 27001?', type: 'choice', options: ['Certification (Stage 1 & 2 Audit)', 'Gap Assessment Only', 'Internal Compliance Review', 'Vendor/Supplier Assessment', 'Preparing for Next Audit Cycle', 'Framework Implementation'] }
    ]
  },
  clauses: {
    '4': {
      title: 'Context of the Organization',
      controls: [
        { id: '4.1', clause: 'A.4.1', title: 'Does the organization have a formal, written list of internal weaknesses (like budget, staff, or internal culture issues) that could prevent it from achieving its desired security goals?', type: 'yesno', severity: 'critical', guidance: 'Consider: organizational structure, culture, technology infrastructure, strategic objectives, resource constraints, and internal stakeholder expectations.' },
        { id: '4.1a', clause: 'A.4.1', title: 'Business Context Documentation', question: 'Is there documented evidence of how your organization\'s business context, including its mission, vision, values, and strategic direction, influences information security requirements?', type: 'choice', options: ['Fully documented', 'Partially documented', 'Informal understanding exists', 'Not documented'], severity: 'high' },
        { id: '4.1b', clause: 'A.4.1', title: 'Internal Audits', question: 'How frequently does your organization conduct internal audits of its information security controls?', type: 'choice', options: ['Quarterly or more', 'Bi-annually', 'Annually', 'Less than annually', 'No formal internal audit program'], severity: 'high' },
        { id: '4.2', clause: 'A.4.2', title: 'Interested Parties', question: 'Has the organization identified all interested parties (internal and external) that have a stake in information security, and documented their requirements?', type: 'yesno', severity: 'high', guidance: 'Include: customers, regulators, shareholders, employees, suppliers, partners, and other stakeholders.' },
        { id: '4.2a', clause: 'A.4.2', title: 'Regulatory Requirements', question: 'Which regulatory and legal requirements apply to your organization\'s information security posture?', type: 'multiselect', options: ['GDPR (EU Data Protection)', 'PDPA/PDPB (India)', 'HIPAA (Healthcare)', 'SOX/GLBA (Finance)', 'PCI-DSS (Payment Cards)', 'ISO 27001/27002', 'NIST Framework', 'SOC 2', 'LGPD (Brazil)', 'PIPEDA (Canada)', 'DPDPA (INDIA)', 'Other'], severity: 'critical' },
        { id: '4.2b', clause: 'A.4.2', title: 'Customer Requirements', question: 'Are there documented customer security requirements or contractual obligations that specify information security controls?', type: 'yesno', severity: 'high' },
        { id: '4.3', clause: 'A.4.3', title: 'ISMS Scope', question: 'Has the organization defined and documented the scope and boundaries of its Information Security Management System (ISMS)?', type: 'yesno', severity: 'critical', guidance: 'Scope should clearly define: organizational boundaries, physical locations, IT systems, services, and any exclusions.' },
        { id: '4.3a', clause: 'A.4.3', title: 'Scope Documentation', question: 'How is the ISMS scope documented and communicated?', type: 'choice', options: ['Formal documented scope statement', 'Included in ISMS manual', 'Only in management approval', 'Informal/internal knowledge', 'Not documented'], severity: 'high' },
        { id: '4.3b', clause: 'A.4.3', title: 'Exclusions', question: 'Are any Annex A controls excluded from the ISMS scope? If yes, are justifications documented?', type: 'choice', options: ['Yes, with full justification', 'Yes, but not formally justified', 'No exclusions', 'Unaware of exclusion requirements'], severity: 'high' },
        { id: '4.4', clause: 'A.4.4', title: 'Risk Assessment Methodology', question: 'Does your organization have a documented risk assessment methodology for identifying and evaluating information security risks?', type: 'yesno', severity: 'critical' },
        { id: '4.4a', clause: 'A.4.4', title: 'Risk Assessment Approach', question: 'Which risk assessment methodology or framework does your organization use?', type: 'choice', options: ['ISO 31000', 'NIST SP 800-30', 'OCTAVE', 'MEHARI', 'FBI/C3 IT Risk Methodology', 'Custom methodology', 'No formal methodology', 'Using consultant\'s methodology'], severity: 'high' },
        { id: '4.4b', clause: 'A.4.4', title: 'Risk Assessment Frequency', question: 'How frequently are formal information security risk assessments conducted?', type: 'choice', options: ['Quarterly', 'Bi-annually', 'Annually', 'Every 2-3 years', 'Only when triggered', 'Never formally'], severity: 'critical' },
        { id: '4.4c', clause: 'A.4.4', title: 'Risk Register', question: 'Is there a maintained risk register that documents identified risks, their likelihood, impact, and treatment plans?', type: 'yesno', severity: 'critical' },
        { id: '4.4d', clause: 'A.4.4', title: 'Risk Acceptance Criteria', question: 'Are risk acceptance criteria defined, documented, and approved by appropriate management?', type: 'yesno', severity: 'high' }
      ]
    },
    '5': {
      title: 'Information Security Policies',
      controls: [
        { id: '5.1', clause: 'A.5.1', title: 'Policy Framework', question: 'Does your organization have an information security policy that has been approved by top management and communicated to all employees?', type: 'yesno', severity: 'critical', guidance: 'Policy should include: objectives, commitment to information security, legal compliance, and management responsibilities.' },
        { id: '5.1a', clause: 'A.5.1', title: 'Policy Version', question: 'When was the information security policy last reviewed and approved?', type: 'choice', options: ['Within last 3 months', 'Within last 6 months', 'Within last year', 'Within last 2 years', 'More than 2 years ago', 'Never reviewed'], severity: 'high' },
        { id: '5.1b', clause: 'A.5.1', title: 'Policy Distribution', question: 'How is the information security policy communicated to employees and relevant external parties?', type: 'multiselect', options: ['Intranet portal', 'Email communication', 'Employee handbook', 'Induction training', 'Published notice boards', 'External stakeholder communication', 'Not formally communicated'], severity: 'high' },
        { id: '5.2', clause: 'A.5.2', title: 'Policy Review', question: 'Is there a defined process to review the information security policy at planned intervals or when significant changes occur?', type: 'yesno', severity: 'high' },
        { id: '5.2a', clause: 'A.5.2', title: 'Policy Review Triggers', question: 'What triggers a review of the information security policy?', type: 'multiselect', options: ['Time-based (annual)', 'Organizational changes', 'Security incidents', 'Regulatory changes', 'Technology changes', 'Audit findings', 'Customer requirements', 'No formal triggers'], severity: 'medium' },
        { id: '5.3', clause: 'A.5.3', title: 'Roles and Responsibilities', question: 'Have roles and responsibilities for information security been defined, documented, and communicated throughout the organization?', type: 'yesno', severity: 'critical' },
        { id: '5.3a', clause: 'A.5.3', title: 'CISO/ISO Appointment', question: 'Is there a designated person (e.g., CISO, ISO) with overall responsibility for information security?', type: 'yesno', severity: 'critical' },
        { id: '5.3b', clause: 'A.5.3', title: 'Security Steering Committee', question: 'Is there an information security steering committee or similar governance body that meets regularly?', type: 'yesno', severity: 'high' },
        { id: '5.3c', clause: 'A.5.3', title: 'Asset Owners', question: 'Are information asset owners defined and do they understand their responsibilities?', type: 'yesno', severity: 'high' },
        { id: '5.4', clause: 'A.5.4', title: 'Segregation of Duties', question: 'Are conflicting duties and areas of responsibility segregated to reduce opportunities for unauthorized modification or misuse?', type: 'yesno', severity: 'high' },
        { id: '5.4a', clause: 'A.5.4', title: 'Privileged Access Separation', question: 'Is there appropriate segregation between those who develop/test and those who operate production systems?', type: 'yesno', severity: 'high' },
        { id: '5.5', clause: 'A.5.5', title: 'Contact with Authorities', question: 'Is there a defined process for contacting law enforcement and relevant authorities in case of information security incidents?', type: 'yesno', severity: 'medium' },
        { id: '5.6', clause: 'A.5.6', title: 'Contact with Special Interest Groups', question: 'Is there appropriate contact with relevant special interest groups or other security forums for information security benchmarking?', type: 'yesno', severity: 'low' }
      ]
    },
    '6': {
      title: 'Organization of Information Security',
      controls: [
        { id: '6.1', clause: 'A.6.1', title: 'Mobile Device Policy', question: 'Does your organization have a documented policy and controls for mobile devices and remote working that protect information accessed, processed, or stored outside organizational premises?', type: 'yesno', severity: 'critical', guidance: 'Include: BYOD, remote access, work-from-home arrangements, and traveling with devices.' },
        { id: '6.1a', clause: 'A.6.1', title: 'Remote Work Security', question: 'Are there security controls for employees working remotely (home office, traveling)?', type: 'multiselect', options: ['VPN required', 'Full disk encryption', ' MFA authentication', 'Endpoint protection', 'Mobile Device Management', 'Remote wipe capability', 'Security awareness training', 'No formal remote work security'], severity: 'critical' },
        { id: '6.1b', clause: 'A.6.1', title: 'BYOD Policy', question: 'Is there a Bring Your Own Device (BYOD) policy that addresses security requirements for personal devices accessing organizational data?', type: 'yesno', severity: 'high' },
        { id: '6.1c', clause: 'A.6.1', title: 'Public WiFi Usage', question: 'Are there policies or controls restricting the use of public WiFi for accessing organizational systems?', type: 'yesno', severity: 'medium' },
        { id: '6.2', clause: 'A.6.2', title: 'Project Management', question: 'Are information security requirements integrated into project management methodologies for all projects?', type: 'yesno', severity: 'high' },
        { id: '6.2a', clause: 'A.6.2', title: 'Security in SDLC', question: 'Are security requirements included in the system development lifecycle (requirements, design, testing, deployment)?', type: 'choice', options: ['Integrated throughout SDLC', 'Only at requirements phase', 'Only before deployment', 'Security tested post-development', 'Not formally integrated'], severity: 'high' },
        { id: '6.3', clause: 'A.6.3', title: 'Awareness Program', question: 'Does your organization have an ongoing information security awareness and training program?', type: 'yesno', severity: 'critical' },
        { id: '6.3a', clause: 'A.6.3', title: 'Training Frequency', question: 'How frequently is security awareness training provided to all employees?', type: 'choice', options: ['Quarterly', 'Bi-annually', 'Annually', 'Only at onboarding', 'As needed', 'No formal training program'], severity: 'high' },
        { id: '6.3b', clause: 'A.6.3', title: 'Training Topics', question: 'What topics are covered in your security awareness training?', type: 'multiselect', options: ['Phishing/social engineering', 'Password security', 'Data handling', 'Physical security', 'Incident reporting', 'Remote work security', 'Compliance requirements', 'Role-specific training'], severity: 'high' },
        { id: '6.3c', clause: 'A.6.3', title: 'Phishing Simulations', question: 'Does your organization conduct periodic phishing simulations to test employee awareness?', type: 'yesno', severity: 'high' },
        { id: '6.3d', clause: 'A.6.3', title: 'Training Effectiveness', question: 'How do you measure the effectiveness of your security awareness program?', type: 'multiselect', options: ['Phishing simulation results', 'Incident statistics', 'Training completion rates', 'Feedback surveys', 'Knowledge assessments', 'No formal measurement'], severity: 'medium' },
        { id: '6.4', clause: 'A.6.4', title: 'Disciplinary Process', question: 'Is there a defined disciplinary process for employees who violate information security policies?', type: 'yesno', severity: 'high' },
        { id: '6.5', clause: 'A.6.5', title: 'Outsourcing Responsibilities', question: 'Are information security requirements clearly defined and communicated before granting access to external parties (suppliers, contractors)?', type: 'yesno', severity: 'high' },
        { id: '6.5a', clause: 'A.6.5', title: 'Third Party Assessment', question: 'Are third-party suppliers and service providers assessed for information security risks before engagement?', type: 'choice', options: ['Formal security assessment', 'Questionnaire only', 'Based on reputation', 'No formal assessment', 'Only for critical suppliers'], severity: 'high' }
      ]
    },
    '7': {
      title: 'Human Resource Security',
      controls: [
        { id: '7.1', clause: 'A.7.1', title: 'Background Verification', question: 'Are background verification checks conducted on candidates prior to employment, in accordance with relevant laws and business requirements?', type: 'yesno', severity: 'high', guidance: 'Include: identity verification, criminal records, employment history, education verification.' },
        { id: '7.1a', clause: 'A.7.1', title: 'Verification Scope', question: 'What background checks are performed for new employees?', type: 'multiselect', options: ['Identity verification', 'Criminal background check', 'Employment history verification', 'Education verification', 'Reference checks', 'Credit check', 'Social media review', 'No formal checks'], severity: 'medium' },
        { id: '7.1b', clause: 'A.7.1', title: 'Risk-Based Verification', question: 'Are background verification checks risk-proportionate based on the role (e.g., more stringent for privileged access roles)?', type: 'yesno', severity: 'medium' },
        { id: '7.2', clause: 'A.7.2', title: 'Employment Terms', question: 'Are information security roles and responsibilities included in employment contracts and communicated to employees?', type: 'yesno', severity: 'high' },
        { id: '7.2a', clause: 'A.7.2', title: 'Acceptable Use Policy', question: 'Do employees sign or acknowledge acceptance of information security policies (acceptable use, confidentiality, IT security)?', type: 'choice', options: ['Yes, as part of onboarding', 'Yes, annually recertify', 'Informal acknowledgment', 'No formal acknowledgment'], severity: 'high' },
        { id: '7.2b', clause: 'A.7.2', title: 'Confidentiality Agreements', question: 'Are confidentiality or non-disclosure agreements (NDAs) in place for employees with access to sensitive information?', type: 'yesno', severity: 'high' },
        { id: '7.3', clause: 'A.7.3', title: 'Performance Monitoring', question: 'Are employees made aware of how their information security performance is monitored during employment?', type: 'yesno', severity: 'medium' },
        { id: '7.4', clause: 'A.7.4', title: 'Termination Process', question: 'Is there a formal process for managing employee termination or resignation that includes information security requirements?', type: 'yesno', severity: 'critical', guidance: 'Include: access revocation, asset return, access rights review, exit interview.' },
        { id: '7.4a', clause: 'A.7.4', title: 'Access Revocation Timeliness', question: 'What is the typical timeframe for revoking access rights upon employee termination?', type: 'choice', options: ['Same day', 'Within 24 hours', 'Within 48 hours', 'Within 1 week', 'Manual/unpredictable', 'No defined process'], severity: 'critical' },
        { id: '7.4b', clause: 'A.7.4', title: 'Asset Return Process', question: 'Is there a documented process for retrieving organizational assets (laptops, badges, access cards, documents) from departing employees?', type: 'yesno', severity: 'high' },
        { id: '7.4c', clause: 'A.7.4', title: 'Remote Worker Termination', question: 'Are there specific procedures for revoking remote access and recovering assets from remote workers upon termination?', type: 'yesno', severity: 'high' },
        { id: '7.5', clause: 'A.7.5', title: 'Contractor Management', question: 'Are there security requirements for contractors and temporary staff, including background checks and access limitations?', type: 'yesno', severity: 'high' }
      ]
    },
    '8': {
      title: 'Asset Management',
      controls: [
        { id: '8.1', clause: 'A.8.1', title: 'Asset Inventory', question: 'Is there a maintained inventory of information assets with identified owners?', type: 'yesno', severity: 'critical', guidance: 'Inventory should include: hardware, software, data, intangibles, and intellectual property.' },
        { id: '8.1a', clause: 'A.8.1', title: 'Inventory Coverage', question: 'What asset categories are covered in your information asset inventory?', type: 'multiselect', options: ['Servers and infrastructure', 'End-user devices', 'Software applications', 'Data assets', 'Cloud services', 'Network devices', 'Mobile devices', 'IoT devices'], severity: 'high' },
        { id: '8.1b', clause: 'A.8.1', title: 'Inventory Accuracy', question: 'How frequently is the asset inventory reviewed and updated?', type: 'choice', options: ['Monthly', 'Quarterly', 'Bi-annually', 'Annually', 'Only when changes occur', 'No formal review'], severity: 'high' },
        { id: '8.2', clause: 'A.8.2', title: 'Asset Classification', question: 'Has the organization defined and implemented an information classification scheme?', type: 'yesno', severity: 'critical' },
        { id: '8.2a', clause: 'A.8.2', title: 'Classification Levels', question: 'What classification levels are used for information assets?', type: 'multiselect', options: ['Public', 'Internal', 'Confidential', 'Restricted', 'Top Secret', 'Personal Data (PII)', 'Sensitive Business Data'], severity: 'high' },
        { id: '8.2b', clause: 'A.8.2', title: 'Classification Handling', question: 'Are there documented handling procedures for each classification level (storage, transmission, disposal)?', type: 'yesno', severity: 'high' },
        { id: '8.3', clause: 'A.8.3', title: 'Media Handling', question: 'Are there procedures for handling removable media (USB drives, CDs, external hard drives) in accordance with the classification scheme?', type: 'yesno', severity: 'high' },
        { id: '8.3a', clause: 'A.8.3', title: 'USB Device Controls', question: 'Are there controls to prevent unauthorized use of USB/removable media devices?', type: 'multiselect', options: ['Port blocking software', 'Endpoint DLP', 'Encrypted USB only', 'Whitelist approach', 'Inventory tracking', 'No controls'], severity: 'high' },
        { id: '8.3b', clause: 'A.8.3', title: 'Data Transfer Controls', question: 'Are there controls for transferring data to/from removable media or portable devices?', type: 'choice', options: ['DLP tools enforce policy', 'Manual approval required', 'Encrypted transfers only', 'No formal controls'], severity: 'medium' },
        { id: '8.4', clause: 'A.8.4', title: 'Information Retention', question: 'Does your organization have documented policies and procedures for information retention and disposal?', type: 'yesno', severity: 'high' },
        { id: '8.4a', clause: 'A.8.4', title: 'Retention Schedule', question: 'Is there a defined data retention schedule that specifies how long different types of information are retained?', type: 'yesno', severity: 'high' },
        { id: '8.4b', clause: 'A.8.4', title: 'Secure Disposal', question: 'Are there procedures for secure disposal of information assets (hard drives, documents, media) at the end of their lifecycle?', type: 'yesno', severity: 'high' },
        { id: '8.5', clause: 'A.8.5', title: 'Asset Return', question: 'Are users required to return all organizational assets in their possession upon termination or change of role?', type: 'yesno', severity: 'medium' }
      ]
    },
    '9': {
      title: 'Access Control',
      controls: [
        { id: '9.1', clause: 'A.9.1', title: 'Access Control Policy', question: 'Does your organization have a documented access control policy that defines access requirements and restrictions?', type: 'yesno', severity: 'critical', guidance: 'Policy should include: access rights, role-based access, least privilege, need-to-know principles.' },
        { id: '9.1a', clause: 'A.9.1', title: 'Principle of Least Privilege', question: 'Is the principle of least privilege implemented, ensuring users have only the access necessary for their job functions?', type: 'choice', options: ['Fully implemented', 'Partially implemented', 'Documented but not enforced', 'Not formally implemented'], severity: 'critical' },
        { id: '9.1b', clause: 'A.9.1', title: 'Need-to-Know Basis', question: 'Is access to information granted on a need-to-know basis, aligned with business requirements?', type: 'yesno', severity: 'high' },
        { id: '9.2', clause: 'A.9.2', title: 'User Registration', question: 'Is there a formal user registration and de-registration process for granting, modifying, and revoking access rights?', type: 'yesno', severity: 'critical' },
        { id: '9.2a', clause: 'A.9.2', title: 'Access Request Process', question: 'How are access requests typically initiated and approved?', type: 'multiselect', options: ['Formal ticketing system', 'Email request with approval', 'Manager approval only', 'Self-service portal', 'HR-driven process', 'No formal process'], severity: 'high' },
        { id: '9.2b', clause: 'A.9.2', title: 'Access Review Frequency', question: 'How frequently are user access rights reviewed to ensure they remain appropriate?', type: 'choice', options: ['Monthly', 'Quarterly', 'Bi-annually', 'Annually', 'Only upon role change', 'No periodic review'], severity: 'high' },
        { id: '9.2c', clause: 'A.9.2', title: 'Privileged Access Review', question: 'Are privileged/administrator accounts reviewed more frequently than regular user accounts?', type: 'yesno', severity: 'critical' },
        { id: '9.3', clause: 'A.9.3', title: 'Strong Authentication', question: 'Are strong authentication mechanisms (multi-factor authentication) required for access to sensitive systems or privileged operations?', type: 'yesno', severity: 'critical' },
        { id: '9.3a', clause: 'A.9.3', title: 'MFA Coverage', question: 'Where is multi-factor authentication (MFA) implemented?', type: 'multiselect', options: ['VPN remote access', 'Cloud applications', 'Admin accounts', 'Financial systems', 'Email/collaboration tools', 'Customer portals', 'Not comprehensively implemented'], severity: 'critical' },
        { id: '9.4', clause: 'A.9.4', title: 'Password Policy', question: 'Does your organization have a strong password policy that meets current security best practices?', type: 'yesno', severity: 'critical' },
        { id: '9.4a', clause: 'A.9.4', title: 'Password Requirements', question: 'What password requirements are enforced?', type: 'multiselect', options: ['Minimum 12 characters', 'Complexity (upper, lower, numbers, symbols)', 'Password history', 'Maximum password age', 'Account lockout policy', 'Breached password check'], severity: 'high' },
        { id: '9.4b', clause: 'A.9.4', title: 'Password Manager', question: 'Does your organization encourage or provide password management tools for employees?', type: 'yesno', severity: 'medium' },
        { id: '9.5', clause: 'A.9.5', title: 'Account Lockout', question: 'Are accounts locked after a defined number of failed authentication attempts?', type: 'yesno', severity: 'high' },
        { id: '9.6', clause: 'A.9.6', title: 'Session Management', question: 'Are sessions automatically terminated after a period of inactivity for critical applications?', type: 'yesno', severity: 'high' },
        { id: '9.7', clause: 'A.9.7', title: 'Network Access Control', question: 'Is there network access control (NAC) or similar technology to restrict unauthorized device access to the network?', type: 'yesno', severity: 'high' },
        { id: '9.8', clause: 'A.9.8', title: 'Logical Access Reviews', question: 'Are there periodic reviews of logical access rights to identify and remove unnecessary access?', type: 'yesno', severity: 'critical' },
        { id: '9.9', clause: 'A.9.9', title: 'Shared Account Prohibition', question: 'Are shared or generic accounts prohibited? Is the use of personal, named accounts enforced?', type: 'yesno', severity: 'high' }
      ]
    }
  }
}

export const clauseOrder = ['4', '5', '6', '7', '8', '9']

export const severityWeights = {
  critical: 10,
  high: 7,
  medium: 4,
  low: 1
}

export function calculateComplianceScore(answers) {
  let yesCount = 0
  let total = 0
  
  Object.entries(answers).forEach(([qId, ans]) => {
    if (!qId.startsWith('assessor') && !qId.startsWith('org') && !qId.startsWith('industry') && !qId.startsWith('certification')) {
      total++
      if (ans === 'Yes') yesCount++
      if (ans === 'Fully documented' || ans === 'Fully implemented') yesCount++
      if (ans === 'Quarterly' || ans === 'Monthly') yesCount++
    }
  })
  
  return total > 0 ? Math.round((yesCount / total) * 100) : 0
}

export function getTotalQuestions() {
  let total = questionBank.preassessment.steps.length
  Object.values(questionBank.clauses).forEach(clause => {
    total += clause.controls.length
  })
  return total
}

export default questionBank