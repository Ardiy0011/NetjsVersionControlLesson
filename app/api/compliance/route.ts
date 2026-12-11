// API route for compliance and reporting
import { NextRequest, NextResponse } from 'next/server'

// Dummy data for compliance reports
const complianceData = [
  {
    id: 1,
    reportType: "Monthly Audit",
    title: "Weapon Registration Compliance - August 2024",
    status: "Completed",
    complianceScore: 98.5,
    findings: [
      "2 weapons require maintenance scheduling",
      "All registrations up to date",
      "Security protocols followed"
    ],
    recommendations: [
      "Schedule maintenance for WPN-003-2024",
      "Update training records for 3 personnel"
    ],
    generatedDate: "2024-08-20",
    generatedBy: "System Administrator",
    nextReviewDate: "2024-09-20"
  },
  {
    id: 2,
    reportType: "Security Incident",
    title: "Unauthorized Access Attempt - July 2024",
    status: "Under Review",
    complianceScore: 85.0,
    findings: [
      "Failed login attempts detected",
      "Security protocols activated",
      "No data breach occurred"
    ],
    recommendations: [
      "Enhance access control measures",
      "Conduct additional security training"
    ],
    generatedDate: "2024-07-15",
    generatedBy: "Security Team",
    nextReviewDate: "2024-08-15"
  },
  {
    id: 3,
    reportType: "Training Compliance",
    title: "Personnel Training Status - Q3 2024",
    status: "In Progress",
    complianceScore: 92.3,
    findings: [
      "95% of personnel completed basic training",
      "3 personnel pending advanced certification",
      "All supervisors certified"
    ],
    recommendations: [
      "Schedule advanced training for pending personnel",
      "Update training materials"
    ],
    generatedDate: "2024-08-10",
    generatedBy: "Training Department",
    nextReviewDate: "2024-11-10"
  }
]

// Dummy data for security incidents
const incidentsData = [
  {
    id: 1,
    incidentType: "Unauthorized Access",
    severity: "Medium",
    status: "Resolved",
    description: "Failed login attempts detected on admin portal",
    reportedBy: "System Monitor",
    reportedDate: "2024-08-18",
    resolvedDate: "2024-08-19",
    assignedTo: "Security Team",
    actions: [
      "Reviewed access logs",
      "Enhanced password policies",
      "Conducted security briefing"
    ]
  },
  {
    id: 2,
    incidentType: "Equipment Malfunction",
    severity: "Low",
    status: "In Progress",
    description: "Weapon scanner showing calibration errors",
    reportedBy: "John Smith",
    reportedDate: "2024-08-20",
    resolvedDate: null,
    assignedTo: "Technical Support",
    actions: [
      "Scheduled maintenance check",
      "Temporary alternative scanning procedure implemented"
    ]
  }
]

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type') // 'reports' or 'incidents'
  const id = searchParams.get('id')
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 600))
  
  if (type === 'incidents') {
    if (id) {
      const incident = incidentsData.find(i => i.id === parseInt(id))
      if (incident) {
        return NextResponse.json({ success: true, data: incident })
      }
      return NextResponse.json({ success: false, message: 'Incident not found' }, { status: 404 })
    }
    return NextResponse.json({ 
      success: true, 
      data: incidentsData,
      total: incidentsData.length 
    })
  }
  
  // Default to compliance reports
  if (id) {
    const report = complianceData.find(r => r.id === parseInt(id))
    if (report) {
      return NextResponse.json({ success: true, data: report })
    }
    return NextResponse.json({ success: false, message: 'Report not found' }, { status: 404 })
  }
  
  return NextResponse.json({ 
    success: true, 
    data: complianceData,
    total: complianceData.length 
  })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { type, ...data } = body
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 450))
  
  if (type === 'incident') {
    const newIncident = {
      id: incidentsData.length + 1,
      ...data,
      reportedDate: new Date().toISOString().split('T')[0],
      status: 'Open',
      actions: []
    }
    
    incidentsData.push(newIncident)
    
    return NextResponse.json({ 
      success: true, 
      data: newIncident,
      message: 'Incident reported successfully' 
    })
  }
  
  // Default to compliance report
  const newReport = {
    id: complianceData.length + 1,
    ...data,
    generatedDate: new Date().toISOString().split('T')[0],
    status: 'Generated'
  }
  
  complianceData.push(newReport)
  
  return NextResponse.json({ 
    success: true, 
    data: newReport,
    message: 'Report generated successfully' 
  })
}
