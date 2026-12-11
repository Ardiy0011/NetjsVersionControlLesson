"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  Users,
  ArrowUpRight,
  ArrowDownRight,
  Bell,
  Search,
  Settings,
  Home,
  Wallet,
  FileText,
  PieChart,
  Menu,
  X,
} from "lucide-react"
import { useState } from "react"

export default function FinanceDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-gradient-to-b from-[#051233] to-[#132563] text-white transition-all duration-300 flex flex-col fixed h-full z-40`}
      >
        {/* Logo */}
        <div className="p-6 flex items-center justify-between border-b border-white/10">
          {sidebarOpen ? (
            <>
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-[#10b981] to-[#059669] rounded-lg">
                  <Wallet className="w-4 h-4 text-white" />
                </div>
                <span className="text-lg font-semibold">Siba Finance</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="hover:bg-white/10 p-1 rounded">
                <X className="w-5 h-5" />
              </button>
            </>
          ) : (
            <button onClick={() => setSidebarOpen(true)} className="hover:bg-white/10 p-1 rounded mx-auto">
              <Menu className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          <a
            href="#"
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-[#10b981]/20 text-white border border-[#10b981]/30"
          >
            <Home className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span className="font-medium">Dashboard</span>}
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 text-white/70">
            <Wallet className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Accounts</span>}
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 text-white/70">
            <FileText className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Transactions</span>}
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 text-white/70">
            <PieChart className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Reports</span>}
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 text-white/70">
            <CreditCard className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Invoices</span>}
          </a>
        </nav>

        {/* User Profile */}
        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#10b981] to-[#059669] flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold">JD</span>
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">John Doe</div>
                <div className="text-xs text-white/60 truncate">john@company.com</div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 ${sidebarOpen ? "ml-64" : "ml-20"} transition-all duration-300`}>
        {/* Header */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="px-8 py-4 flex items-center justify-between">
            <div className="flex-1 max-w-xl">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search transactions, invoices..."
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10b981]/20 focus:border-[#10b981]"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button className="relative p-2 hover:bg-slate-100 rounded-lg transition-colors">
                <Bell className="w-5 h-5 text-slate-600" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-[#10b981] rounded-full" />
              </button>
              <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                <Settings className="w-5 h-5 text-slate-600" />
              </button>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="p-8">
          {/* Page Title */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-[#051233] mb-2">Financial Overview</h1>
            <p className="text-slate-600">Track your business performance and financial health</p>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="p-6 bg-white border-slate-200 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#10b981]/10 to-[#10b981]/5 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-[#10b981]" />
                </div>
                <div className="flex items-center gap-1 text-[#10b981] text-sm font-semibold">
                  <ArrowUpRight className="w-4 h-4" />
                  <span>12.5%</span>
                </div>
              </div>
              <div className="text-2xl font-bold text-[#051233] mb-1">$847,392</div>
              <div className="text-sm text-slate-600">Total Revenue</div>
            </Card>

            <Card className="p-6 bg-white border-slate-200 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#3b82f6]/10 to-[#3b82f6]/5 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-[#3b82f6]" />
                </div>
                <div className="flex items-center gap-1 text-[#10b981] text-sm font-semibold">
                  <ArrowUpRight className="w-4 h-4" />
                  <span>8.2%</span>
                </div>
              </div>
              <div className="text-2xl font-bold text-[#051233] mb-1">$124,583</div>
              <div className="text-sm text-slate-600">Net Profit</div>
            </Card>

            <Card className="p-6 bg-white border-slate-200 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#f59e0b]/10 to-[#f59e0b]/5 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-[#f59e0b]" />
                </div>
                <div className="flex items-center gap-1 text-red-500 text-sm font-semibold">
                  <ArrowDownRight className="w-4 h-4" />
                  <span>3.1%</span>
                </div>
              </div>
              <div className="text-2xl font-bold text-[#051233] mb-1">$722,809</div>
              <div className="text-sm text-slate-600">Total Expenses</div>
            </Card>

            <Card className="p-6 bg-white border-slate-200 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#2563eb]/10 to-[#2563eb]/5 flex items-center justify-center">
                  <Users className="w-6 h-6 text-[#2563eb]" />
                </div>
                <div className="flex items-center gap-1 text-[#10b981] text-sm font-semibold">
                  <ArrowUpRight className="w-4 h-4" />
                  <span>24.3%</span>
                </div>
              </div>
              <div className="text-2xl font-bold text-[#051233] mb-1">1,284</div>
              <div className="text-sm text-slate-600">Active Customers</div>
            </Card>
          </div>

          {/* Charts and Tables Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Revenue Chart */}
            <Card className="lg:col-span-2 p-6 bg-white border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-[#051233] mb-1">Revenue Overview</h3>
                  <p className="text-sm text-slate-600">Monthly revenue for the past 6 months</p>
                </div>
                <select className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#10b981]/20">
                  <option>Last 6 months</option>
                  <option>Last 12 months</option>
                  <option>This year</option>
                </select>
              </div>

              {/* Simple Bar Chart Visualization */}
              <div className="space-y-4">
                {[
                  { month: "Jan", value: 85, amount: "$142,500" },
                  { month: "Feb", value: 72, amount: "$120,800" },
                  { month: "Mar", value: 95, amount: "$159,200" },
                  { month: "Apr", value: 88, amount: "$147,600" },
                  { month: "May", value: 78, amount: "$130,900" },
                  { month: "Jun", value: 100, amount: "$167,500" },
                ].map((item) => (
                  <div key={item.month} className="flex items-center gap-4">
                    <div className="w-12 text-sm font-medium text-slate-600">{item.month}</div>
                    <div className="flex-1 h-10 bg-slate-100 rounded-lg overflow-hidden relative">
                      <div
                        className="h-full bg-gradient-to-r from-[#10b981] to-[#059669] rounded-lg transition-all duration-500 flex items-center justify-end pr-3"
                        style={{ width: `${item.value}%` }}
                      >
                        <span className="text-sm font-semibold text-white">{item.amount}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6 bg-gradient-to-br from-[#051233] to-[#132563] text-white border-0">
              <h3 className="text-lg font-semibold mb-6">Quick Actions</h3>
              <div className="space-y-3">
                <Button className="w-full justify-start bg-white/10 hover:bg-white/20 text-white border-0 h-12">
                  <DollarSign className="w-5 h-5 mr-3" />
                  Create Invoice
                </Button>
                <Button className="w-full justify-start bg-white/10 hover:bg-white/20 text-white border-0 h-12">
                  <CreditCard className="w-5 h-5 mr-3" />
                  Record Payment
                </Button>
                <Button className="w-full justify-start bg-white/10 hover:bg-white/20 text-white border-0 h-12">
                  <FileText className="w-5 h-5 mr-3" />
                  Generate Report
                </Button>
                <Button className="w-full justify-start bg-white/10 hover:bg-white/20 text-white border-0 h-12">
                  <Users className="w-5 h-5 mr-3" />
                  Add Customer
                </Button>
              </div>

              <div className="mt-6 pt-6 border-t border-white/10">
                <div className="text-sm text-white/60 mb-2">Cash Flow Status</div>
                <div className="text-2xl font-bold mb-3">$124,583</div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full w-3/4 bg-gradient-to-r from-[#10b981] to-[#059669] rounded-full" />
                </div>
                <div className="flex items-center justify-between mt-2 text-xs text-white/60">
                  <span>Healthy</span>
                  <span>75%</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Recent Transactions */}
          <Card className="p-6 bg-white border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-[#051233] mb-1">Recent Transactions</h3>
                <p className="text-sm text-slate-600">Latest financial activities</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="border-slate-200 text-slate-700 hover:bg-slate-50 bg-transparent"
              >
                View All
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-600">Date</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-600">Description</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-600">Category</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-600">Status</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-600">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      date: "Mar 15, 2024",
                      description: "Payment from Acme Corp",
                      category: "Revenue",
                      status: "Completed",
                      amount: "+$12,500",
                      positive: true,
                    },
                    {
                      date: "Mar 14, 2024",
                      description: "Office Supplies - Staples",
                      category: "Expenses",
                      status: "Completed",
                      amount: "-$342",
                      positive: false,
                    },
                    {
                      date: "Mar 14, 2024",
                      description: "Subscription - Software Inc",
                      category: "Expenses",
                      status: "Completed",
                      amount: "-$299",
                      positive: false,
                    },
                    {
                      date: "Mar 13, 2024",
                      description: "Invoice #1234 - Tech Solutions",
                      category: "Revenue",
                      status: "Pending",
                      amount: "+$8,750",
                      positive: true,
                    },
                    {
                      date: "Mar 12, 2024",
                      description: "Payroll - March 2024",
                      category: "Expenses",
                      status: "Completed",
                      amount: "-$45,000",
                      positive: false,
                    },
                  ].map((transaction, index) => (
                    <tr key={index} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-4 text-sm text-slate-600">{transaction.date}</td>
                      <td className="py-4 px-4 text-sm font-medium text-[#051233]">{transaction.description}</td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                            transaction.positive ? "bg-[#10b981]/10 text-[#10b981]" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {transaction.category}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                            transaction.status === "Completed"
                              ? "bg-[#10b981]/10 text-[#10b981]"
                              : "bg-[#f59e0b]/10 text-[#f59e0b]"
                          }`}
                        >
                          {transaction.status}
                        </span>
                      </td>
                      <td
                        className={`py-4 px-4 text-right text-sm font-semibold ${
                          transaction.positive ? "text-[#10b981]" : "text-slate-900"
                        }`}
                      >
                        {transaction.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </main>
      </div>
    </div>
  )
}
