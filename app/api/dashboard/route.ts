// API route for dashboard analytics and statistics
import { NextRequest, NextResponse } from 'next/server'

// Dummy data for dashboard statistics
const dashboardStats = {
  overview: {
    totalWeapons: 2847,
    activePersonnel: 156,
    securityIncidents: 3,
    complianceRate: 98.7,
    trendsData: {
      weaponRegistrations: [
        { month: 'Jan', count: 245 },
        { month: 'Feb', count: 278 },
        { month: 'Mar', count: 312 },
        { month: 'Apr', count: 289 },
        { month: 'May', count: 356 },
        { month: 'Jun', count: 401 },
        { month: 'Jul', count: 387 },
        { month: 'Aug', count: 423 }
      ],
      securityIncidents: [
        { month: 'Jan', count: 8 },
        { month: 'Feb', count: 5 },
        { month: 'Mar', count: 12 },
        { month: 'Apr', count: 6 },
        { month: 'May', count: 4 },
        { month: 'Jun', count: 7 },
        { month: 'Jul', count: 3 },
        { month: 'Aug', count: 2 }
      ]
    }
  },
  recentActivities: [
    {
      id: 1,
      type: "weapon_registration",
      description: "New weapon registered: Glock 17",
      timestamp: "2024-08-22T09:30:00Z",
      user: "Sarah Johnson",
      status: "completed"
    },
    {
      id: 2,
      type: "maintenance_completed",
      description: "Maintenance completed for weapon WPN-003-2024",
      timestamp: "2024-08-22T08:15:00Z",
      user: "Technical Support",
      status: "completed"
    },
    {
      id: 3,
      type: "personnel_update",
      description: "Security clearance updated for John Smith",
      timestamp: "2024-08-21T16:45:00Z",
      user: "HR Department",
      status: "completed"
    },
    {
      id: 4,
      type: "compliance_report",
      description: "Monthly compliance report generated",
      timestamp: "2024-08-21T14:20:00Z",
      user: "System Administrator",
      status: "completed"
    }
  ],
  alerts: [
    {
      id: 1,
      type: "warning",
      title: "Maintenance Due",
      message: "3 weapons require scheduled maintenance within 7 days",
      priority: "medium",
      timestamp: "2024-08-22T07:00:00Z"
    },
    {
      id: 2,
      type: "info",
      title: "Training Reminder",
      message: "5 personnel due for certification renewal this month",
      priority: "low",
      timestamp: "2024-08-21T09:00:00Z"
    }
  ],
  systemHealth: {
    overall: "healthy",
    components: {
      database: "healthy",
      authentication: "healthy",
      backup: "healthy",
      monitoring: "warning"
    },
    uptime: "99.8%",
    lastBackup: "2024-08-22T02:00:00Z"
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const section = searchParams.get('section') // 'overview', 'activities', 'alerts', 'health'
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300))
  
  switch (section) {
    case 'overview':
      return NextResponse.json({ 
        success: true, 
        data: dashboardStats.overview 
      })
    
    case 'activities':
      return NextResponse.json({ 
        success: true, 
        data: dashboardStats.recentActivities 
      })
    
    case 'alerts':
      return NextResponse.json({ 
        success: true, 
        data: dashboardStats.alerts 
      })
    
    case 'health':
      return NextResponse.json({ 
        success: true, 
        data: dashboardStats.systemHealth 
      })
    
    default:
      return NextResponse.json({ 
        success: true, 
        data: dashboardStats 
      })
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { type, action } = body
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 200))
  
  if (type === 'alert' && action === 'dismiss') {
    const alertId = body.alertId
    const alertIndex = dashboardStats.alerts.findIndex(a => a.id === alertId)
    
    if (alertIndex !== -1) {
      dashboardStats.alerts.splice(alertIndex, 1)
      return NextResponse.json({ 
        success: true, 
        message: 'Alert dismissed successfully' 
      })
    }
    
    return NextResponse.json({ 
      success: false, 
      message: 'Alert not found' 
    }, { status: 404 })
  }
  
  if (type === 'refresh') {
    // Simulate data refresh with slight variations
    dashboardStats.overview.totalWeapons += Math.floor(Math.random() * 3)
    dashboardStats.overview.securityIncidents = Math.max(0, dashboardStats.overview.securityIncidents + Math.floor(Math.random() * 2) - 1)
    
    return NextResponse.json({ 
      success: true, 
      data: dashboardStats,
      message: 'Dashboard data refreshed' 
    })
  }
  
  return NextResponse.json({ 
    success: false, 
    message: 'Invalid action' 
  }, { status: 400 })
}
