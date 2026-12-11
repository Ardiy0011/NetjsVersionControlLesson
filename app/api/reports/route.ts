// API route for reports generation and management
import { NextRequest, NextResponse } from 'next/server'

// Dummy reports data (using loose typing for simplicity)
const reports: Record<string, unknown>[] = [
  {
    id: 1,
    title: "Monthly Weapon Inventory Report",
    type: "inventory",
    status: "completed",
    generatedBy: "System Administrator",
    generatedAt: "2024-08-22T08:00:00Z",
    reportPeriod: {
      start: "2024-07-01",
      end: "2024-07-31"
    },
    size: "1.2MB",
    format: "PDF",
    downloadUrl: "/api/reports/1/download",
    summary: {
      totalWeapons: 2834,
      newRegistrations: 45,
      decommissioned: 8,
      maintenanceCompleted: 67
    }
  },
  {
    id: 2,
    title: "Security Incident Analysis - Q2 2024",
    type: "security",
    status: "completed",
    generatedBy: "Security Manager",
    generatedAt: "2024-08-20T14:30:00Z",
    reportPeriod: {
      start: "2024-04-01",
      end: "2024-06-30"
    },
    size: "3.8MB",
    format: "PDF",
    downloadUrl: "/api/reports/2/download",
    summary: {
      totalIncidents: 23,
      criticalIncidents: 2,
      resolvedIncidents: 21,
      averageResolutionTime: "4.2 hours"
    }
  },
  {
    id: 3,
    title: "Personnel Certification Status",
    type: "personnel",
    status: "processing",
    generatedBy: "HR Department",
    generatedAt: "2024-08-22T10:00:00Z",
    reportPeriod: {
      start: "2024-08-01",
      end: "2024-08-22"
    },
    progress: 75,
    estimatedCompletion: "2024-08-22T11:00:00Z"
  },
  {
    id: 4,
    title: "Compliance Audit Report",
    type: "compliance",
    status: "completed",
    generatedBy: "Compliance Officer",
    generatedAt: "2024-08-15T16:45:00Z",
    reportPeriod: {
      start: "2024-07-01",
      end: "2024-07-31"
    },
    size: "2.1MB",
    format: "PDF",
    downloadUrl: "/api/reports/4/download",
    summary: {
      complianceScore: 98.7,
      violations: 3,
      recommendations: 12,
      criticalFindings: 0
    }
  },
  {
    id: 5,
    title: "Weekly Maintenance Summary",
    type: "maintenance",
    status: "failed",
    generatedBy: "Technical Support",
    generatedAt: "2024-08-19T09:00:00Z",
    reportPeriod: {
      start: "2024-08-12",
      end: "2024-08-18"
    },
    error: "Database connection timeout during report generation"
  }
]

// Report templates
const reportTemplates = [
  {
    id: "inventory_monthly",
    name: "Monthly Inventory Report",
    description: "Comprehensive weapon inventory status and changes",
    type: "inventory",
    frequency: "monthly",
    parameters: [
      { name: "includeDecommissioned", type: "boolean", default: true },
      { name: "groupByType", type: "boolean", default: false },
      { name: "includePhotos", type: "boolean", default: false }
    ]
  },
  {
    id: "security_incidents",
    name: "Security Incident Analysis",
    description: "Analysis of security incidents and response metrics",
    type: "security",
    frequency: "on-demand",
    parameters: [
      { name: "severityFilter", type: "select", options: ["all", "critical", "high", "medium", "low"] },
      { name: "includeResolution", type: "boolean", default: true },
      { name: "groupByLocation", type: "boolean", default: false }
    ]
  },
  {
    id: "personnel_certification",
    name: "Personnel Certification Status",
    description: "Current certification status for all personnel",
    type: "personnel",
    frequency: "quarterly",
    parameters: [
      { name: "includeExpired", type: "boolean", default: true },
      { name: "expiringWithinDays", type: "number", default: 30 },
      { name: "groupByDepartment", type: "boolean", default: true }
    ]
  },
  {
    id: "compliance_audit",
    name: "Compliance Audit Report",
    description: "Detailed compliance assessment and recommendations",
    type: "compliance",
    frequency: "monthly",
    parameters: [
      { name: "includeRecommendations", type: "boolean", default: true },
      { name: "detailLevel", type: "select", options: ["summary", "detailed", "comprehensive"] },
      { name: "includeHistoricalTrends", type: "boolean", default: false }
    ]
  }
]

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const status = searchParams.get('status')
  const templates = searchParams.get('templates') === 'true'
  const reportId = searchParams.get('id')
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300))
  
  // Return report templates
  if (templates) {
    return NextResponse.json({
      success: true,
      data: reportTemplates
    })
  }
  
  // Return specific report
  if (reportId) {
    const report = reports.find(r => r.id === parseInt(reportId))
    if (!report) {
      return NextResponse.json({
        success: false,
        message: 'Report not found'
      }, { status: 404 })
    }
    
    return NextResponse.json({
      success: true,
      data: report
    })
  }
  
  // Filter reports
  let filteredReports = [...reports]
  
  if (type) {
    filteredReports = filteredReports.filter(report => report.type === type)
  }
  
  if (status) {
    filteredReports = filteredReports.filter(report => report.status === status)
  }
  
  return NextResponse.json({
    success: true,
    data: filteredReports
  })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { templateId, title, reportPeriod, parameters = {}, format = 'PDF' } = body
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500))
  
  const template = reportTemplates.find(t => t.id === templateId)
  if (!template) {
    return NextResponse.json({
      success: false,
      message: 'Invalid template ID'
    }, { status: 400 })
  }
  
  if (!title || !reportPeriod || !reportPeriod.start || !reportPeriod.end) {
    return NextResponse.json({
      success: false,
      message: 'Missing required fields: title, reportPeriod (start, end)'
    }, { status: 400 })
  }
  
  const newReport = {
    id: reports.length + 1,
    title,
    type: template.type,
    status: "processing",
    generatedBy: "Current User",
    generatedAt: new Date().toISOString(),
    reportPeriod,
    parameters,
    format,
    progress: 0,
    estimatedCompletion: new Date(Date.now() + 5 * 60 * 1000).toISOString()
  }
  
  reports.unshift(newReport)
  
  // Simulate report processing - update status after a delay
  setTimeout(() => {
    const reportIndex = reports.findIndex(r => r.id === newReport.id)
    if (reportIndex !== -1) {
      const completedReport: Record<string, unknown> = {
        ...reports[reportIndex],
        status: "completed",
        size: `${(Math.random() * 3 + 0.5).toFixed(1)}MB`,
        downloadUrl: `/api/reports/${newReport.id}/download`,
        summary: generateReportSummary(template.type)
      }
      delete completedReport.progress
      delete completedReport.estimatedCompletion
      reports[reportIndex] = completedReport
    }
  }, 3000)
  
  return NextResponse.json({
    success: true,
    data: newReport,
    message: 'Report generation started successfully'
  })
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const reportId = parseInt(searchParams.get('id') || '0')
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 200))
  
  const reportIndex = reports.findIndex(r => r.id === reportId)
  if (reportIndex === -1) {
    return NextResponse.json({
      success: false,
      message: 'Report not found'
    }, { status: 404 })
  }
  
  const deletedReport = reports.splice(reportIndex, 1)[0]
  
  return NextResponse.json({
    success: true,
    message: 'Report deleted successfully',
    data: deletedReport
  })
}

function generateReportSummary(type: string) {
  switch (type) {
    case 'inventory':
      return {
        totalWeapons: Math.floor(Math.random() * 100) + 2800,
        newRegistrations: Math.floor(Math.random() * 50) + 20,
        decommissioned: Math.floor(Math.random() * 10) + 2,
        maintenanceCompleted: Math.floor(Math.random() * 80) + 40
      }
    case 'security':
      return {
        totalIncidents: Math.floor(Math.random() * 20) + 10,
        criticalIncidents: Math.floor(Math.random() * 3),
        resolvedIncidents: Math.floor(Math.random() * 25) + 15,
        averageResolutionTime: `${(Math.random() * 8 + 2).toFixed(1)} hours`
      }
    case 'personnel':
      return {
        totalPersonnel: Math.floor(Math.random() * 50) + 150,
        activeCertifications: Math.floor(Math.random() * 200) + 300,
        expiringSoon: Math.floor(Math.random() * 15) + 5,
        trainingCompleted: Math.floor(Math.random() * 30) + 20
      }
    case 'compliance':
      return {
        complianceScore: parseFloat((Math.random() * 5 + 95).toFixed(1)),
        violations: Math.floor(Math.random() * 5),
        recommendations: Math.floor(Math.random() * 15) + 5,
        criticalFindings: Math.floor(Math.random() * 2)
      }
    default:
      return {}
  }
}
