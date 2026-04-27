import { jsPDF } from 'jspdf';

export function generatePDFReport(data, options = {}) {
  const { 
    title = 'ISO 27001 Assessment Report',
    organizationName = 'Organization',
    includeSoA = true 
  } = options;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFontSize(20);
  doc.setTextColor(30, 58, 138);
  doc.text(title, pageWidth / 2, y, { align: 'center' });
  y += 15;

  doc.setFontSize(12);
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth / 2, y, { align: 'center' });
  y += 20;

  doc.setFontSize(14);
  doc.setTextColor(30, 58, 138);
  doc.text('Executive Summary', 20, y);
  y += 10;

  doc.setFontSize(11);
  doc.setTextColor(50, 50, 50);
  
  if (data.summary) {
    doc.text(`Total Questions: ${data.summary.questionsAsked}`, 25, y);
    y += 7;
    doc.text(`Risk Score: ${data.summary.riskScore}`, 25, y);
    y += 7;
    doc.text(`Risk Level: ${data.summary.riskLevel || 'N/A'}`, 25, y);
    y += 10;
  }

  y += 10;
  doc.setFontSize(14);
  doc.setTextColor(30, 58, 138);
  doc.text('Phase Results', 20, y);
  y += 10;

  doc.setFontSize(11);
  doc.setTextColor(50, 50, 50);

  const phases = {
    policy: 'Policy Phase',
    gap_analysis: 'Gap Assessment',
    risk_assessment: 'Risk Assessment',
    soa: 'Statement of Applicability'
  };

  Object.entries(phases).forEach(([phaseId, phaseName]) => {
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138);
    doc.text(phaseName, 25, y);
    y += 7;
    
    const phaseAnswers = Object.entries(data.answers || {}).filter(([qId]) => qId.startsWith(phaseId.slice(0, 4)));
    
    if (phaseAnswers.length > 0) {
      doc.setFontSize(10);
      doc.setTextColor(80, 80, 80);
      phaseAnswers.slice(0, 5).forEach(([qId, answer]) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        const question = data.results?.find(r => r.id === qId)?.question || qId;
        const truncatedQ = question?.length > 50 ? question.slice(0, 47) + '...' : question;
        doc.text(`• ${truncatedQ}: ${answer}`, 30, y);
        y += 6;
      });
    } else {
      doc.setFontSize(10);
      doc.setTextColor(120, 120, 120);
      doc.text('No questions answered in this phase', 30, y);
      y += 6;
    }
    y += 5;
  });

  if (includeSoA && data.annexControls) {
    doc.addPage();
    y = 20;
    
    doc.setFontSize(14);
    doc.setTextColor(30, 58, 138);
    doc.text('Statement of Applicability', 20, y);
    y += 10;

    doc.setFontSize(10);
    doc.setTextColor(50, 50, 50);
    
    Object.entries(data.annexControls).forEach(([controlId, control]) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      const status = control.applicable === false ? 'N/A' : control.implemented ? 'Implemented' : 'Not Implemented';
      doc.text(`${controlId}: ${control.title} - ${status}`, 25, y);
      y += 6;
    });
  }

  return doc;
}

export function downloadPDF(data, options) {
  const pdf = generatePDFReport(data, options);
  const fileName = `ISO27001_Report_${new Date().toISOString().split('T')[0]}.pdf`;
  pdf.save(fileName);
  return fileName;
}

export default { generatePDFReport, downloadPDF };