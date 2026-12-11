"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function ReportsPage() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Reports Dashboard</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline">Export</Button>
          <Button>Create New Report</Button>
        </div>
      </div>
      
      <Tabs defaultValue="standard" className="mt-6">
        <TabsList>
          <TabsTrigger value="standard">Standard Reports</TabsTrigger>
          <TabsTrigger value="custom">Custom Reports</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled Reports</TabsTrigger>
        </TabsList>
        
        <TabsContent value="standard">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
              <CardHeader>
                <CardTitle>Inventory Summary</CardTitle>
                <CardDescription>Current weapon inventory status</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Last generated: 08/20/2025</p>
                <Button variant="ghost" size="sm" className="mt-4">View Report</Button>
              </CardContent>
            </Card>
            
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
              <CardHeader>
                <CardTitle>Personnel Activity</CardTitle>
                <CardDescription>Staff assignments and activity logs</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Last generated: 08/22/2025</p>
                <Button variant="ghost" size="sm" className="mt-4">View Report</Button>
              </CardContent>
            </Card>
            
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
              <CardHeader>
                <CardTitle>Compliance Status</CardTitle>
                <CardDescription>Regulatory compliance summary</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Last generated: 08/15/2025</p>
                <Button variant="ghost" size="sm" className="mt-4">View Report</Button>
              </CardContent>
            </Card>
            
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
              <CardHeader>
                <CardTitle>Maintenance Log</CardTitle>
                <CardDescription>Weapon maintenance history</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Last generated: 08/18/2025</p>
                <Button variant="ghost" size="sm" className="mt-4">View Report</Button>
              </CardContent>
            </Card>
            
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
              <CardHeader>
                <CardTitle>Usage Statistics</CardTitle>
                <CardDescription>Weapon usage patterns and trends</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Last generated: 08/10/2025</p>
                <Button variant="ghost" size="sm" className="mt-4">View Report</Button>
              </CardContent>
            </Card>
            
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
              <CardHeader>
                <CardTitle>Incident Reports</CardTitle>
                <CardDescription>Security incidents and resolutions</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Last generated: 08/05/2025</p>
                <Button variant="ghost" size="sm" className="mt-4">View Report</Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="custom">
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Custom Reports</CardTitle>
              <CardDescription>Create and view custom report templates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <p>No custom reports created yet</p>
                  <Button className="mt-4">Create Custom Report</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="scheduled">
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Scheduled Reports</CardTitle>
              <CardDescription>Automated report generation schedule</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <p>No scheduled reports configured</p>
                  <Button className="mt-4">Schedule New Report</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  )
}
