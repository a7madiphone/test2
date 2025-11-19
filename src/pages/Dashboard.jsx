import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { DollarSign, Users, Briefcase, FileText, TrendingUp, AlertCircle, Target, Clock, Building2 } from "lucide-react";
import KPICard from "../components/dashboard/KPICard";
import ProjectStatusCard from "../components/dashboard/ProjectStatusCard";
import RecentActivity from "../components/dashboard/RecentActivity";
import ContractTypeChart from "../components/dashboard/ContractTypeChart";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { differenceInMonths, differenceInDays, parseISO, isAfter, getYear, getQuarter } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardPDFReport from "../components/dashboard/DashboardPDFReport";

export default function Dashboard() {
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedQuarter, setSelectedQuarter] = useState("all");

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list(),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list(),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => base44.entities.Invoice.list(),
  });

  const { data: staff = [] } = useQuery({
    queryKey: ['staff'],
    queryFn: () => base44.entities.Staff.list(),
  });

  // Get available years from projects
  const availableYears = useMemo(() => {
    const years = new Set();
    projects.forEach(p => {
      if (p.start_date) years.add(getYear(parseISO(p.start_date)));
      if (p.end_date) years.add(getYear(parseISO(p.end_date)));
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [projects]);

  // Filter data by year and quarter
  const filteredData = useMemo(() => {
    const filterByPeriod = (date) => {
      if (!date) return false;
      const parsedDate = parseISO(date);
      const year = getYear(parsedDate);
      const quarter = getQuarter(parsedDate);

      const yearMatch = selectedYear === "all" || year === parseInt(selectedYear);
      const quarterMatch = selectedQuarter === "all" || quarter === parseInt(selectedQuarter);

      return yearMatch && quarterMatch;
    };

    return {
      projects: projects.filter(p => filterByPeriod(p.start_date) || filterByPeriod(p.end_date)),
      invoices: invoices.filter(inv => filterByPeriod(inv.invoice_date))
    };
  }, [projects, invoices, selectedYear, selectedQuarter]);

  // Calculate project duration in months
  const getProjectDurationMonths = (project) => {
    if (!project.start_date || !project.end_date) return 1;
    const months = differenceInMonths(parseISO(project.end_date), parseISO(project.start_date));
    return Math.max(1, months);
  };

  // Calculate project progress based on dates
  const calculateProjectProgress = (project) => {
    if (!project.start_date || !project.end_date) return 0;
    
    const start = parseISO(project.start_date);
    const end = parseISO(project.end_date);
    const today = new Date();
    
    const totalDays = differenceInDays(end, start);
    const daysPassed = differenceInDays(today, start);
    
    if (daysPassed < 0) return 0;
    if (daysPassed > totalDays) return 100;
    
    return Math.round((daysPassed / totalDays) * 100);
  };

  // Calculate actual costs from staff allocations * project period (prorated by joining date)
  const calculateActualCost = (projectId) => {
    const project = filteredData.projects.find(p => p.id === projectId);
    if (!project || !project.start_date || !project.end_date) return 0;

    const additionalFees = project.additional_fees || 0;
    
    const projectStart = parseISO(project.start_date);
    const projectEnd = parseISO(project.end_date);
    
    return staff.filter(member => member && member.project_allocations).reduce((total, member) => {
      const allocation = member.project_allocations?.find(a => a.project_id === projectId);
      if (!allocation || !member.monthly_salary) return total;
      
      const monthlyCost = member.monthly_salary * allocation.allocation_percentage / 100;
      
      if (!member.date_of_joining) {
        const durationMonths = getProjectDurationMonths(project);
        return total + (monthlyCost * durationMonths);
      }
      
      const joiningDate = parseISO(member.date_of_joining);
      if (joiningDate > projectEnd) return total;
      
      let currentDate = new Date(projectStart);
      let totalCost = 0;
      
      while (currentDate <= projectEnd) {
        const month = currentDate.getMonth();
        const year = currentDate.getFullYear();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month, daysInMonth);
        
        if (joiningDate <= monthEnd) {
          if (joiningDate > monthStart && joiningDate.getMonth() === month && joiningDate.getFullYear() === year) {
            const joiningDay = joiningDate.getDate();
            const workingDays = daysInMonth - joiningDay + 1;
            const proratedCost = (monthlyCost / daysInMonth) * workingDays;
            totalCost += proratedCost;
          } else {
            totalCost += monthlyCost;
          }
        }
        
        currentDate = new Date(year, month + 1, 1);
        }

        return total + totalCost;
        }, 0);

        return staff.reduce((total, member) => {
        const allocation = member.project_allocations?.find(a => a.project_id === projectId);
        if (!allocation || !member.monthly_salary) return total;

        const monthlyCost = member.monthly_salary * allocation.allocation_percentage / 100;

        if (!member.date_of_joining) {
        const durationMonths = getProjectDurationMonths(project);
        return total + (monthlyCost * durationMonths);
        }

        const joiningDate = parseISO(member.date_of_joining);
        if (joiningDate > projectEnd) return total;

        let currentDate = new Date(projectStart);
        let totalCost = 0;

        while (currentDate <= projectEnd) {
        const month = currentDate.getMonth();
        const year = currentDate.getFullYear();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month, daysInMonth);

        if (joiningDate <= monthEnd) {
          if (joiningDate > monthStart && joiningDate.getMonth() === month && joiningDate.getFullYear() === year) {
            const joiningDay = joiningDate.getDate();
            const workingDays = daysInMonth - joiningDay + 1;
            const proratedCost = (monthlyCost / daysInMonth) * workingDays;
            totalCost += proratedCost;
          } else {
            totalCost += monthlyCost;
          }
        }

        currentDate = new Date(year, month + 1, 1);
        }

        return total + totalCost;
        }, additionalFees);
        };

  // Calculate KPIs
  const totalRevenue = filteredData.projects.reduce((sum, p) => sum + (p.revenue || 0), 0);
  const totalActualCost = filteredData.projects.reduce((sum, p) => sum + calculateActualCost(p.id), 0);
  const totalEstimatedCost = filteredData.projects.reduce((sum, p) => sum + (p.estimated_cost || 0), 0);
  const totalProfit = totalRevenue - totalActualCost;
  const profitability = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100) : 0;
  const totalInvoiced = filteredData.invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const totalPaid = filteredData.invoices.reduce((sum, inv) => sum + (inv.paid_amount || 0), 0);
  const activeProjects = filteredData.projects.filter(p => p.status === 'in_progress').length;
  const activeClients = clients.filter(c => c.status === 'active').length;
  
  const overdueInvoices = filteredData.invoices.filter(inv => {
    if (inv.status === 'paid' || inv.status === 'cancelled') return false;
    if (!inv.due_date) return false;
    const dueDate = parseISO(inv.due_date);
    return isAfter(new Date(), dueDate);
  }).length;
  
  const avgProjectProgress = filteredData.projects.length > 0 
    ? filteredData.projects.reduce((sum, p) => sum + calculateProjectProgress(p), 0) / filteredData.projects.length 
    : 0;

  const topProjects = filteredData.projects
    .map(p => ({
      ...p,
      actualCost: calculateActualCost(p.id),
      profit: (p.revenue || 0) - calculateActualCost(p.id),
      profitMargin: p.revenue ? (((p.revenue - calculateActualCost(p.id)) / p.revenue) * 100) : 0
    }))
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 5);

  const recentActivities = [
    ...clients.slice(0, 2).map(c => ({
      type: 'client',
      description: `New client added: ${c.company_name}`,
      date: c.created_date
    })),
    ...filteredData.projects.slice(0, 2).map(p => ({
      type: 'project',
      description: `Project updated: ${p.project_name}`,
      date: p.updated_date
    })),
    ...filteredData.invoices.slice(0, 2).map(inv => ({
      type: 'invoice',
      description: `Invoice ${inv.invoice_number} - $${inv.amount.toLocaleString()}`,
      date: inv.created_date
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  const getClient = (clientId) => {
    return clients.find(c => c.id === clientId);
  };

  const getClientName = (clientId) => {
    const client = getClient(clientId);
    return client?.company_name || 'Unknown';
  };

  const contractData = staff.reduce((acc, member) => {
    const type = member.contract_type || 'permanent';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const completionRate = filteredData.projects.length > 0 ? Math.round((filteredData.projects.filter(p => p.status === 'completed').length / filteredData.projects.length) * 100) : 0;

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Dashboard Overview
            </h1>
            <p className="text-gray-600">Welcome back! Here's what's happening today.</p>
          </div>
          <DashboardPDFReport
            totalRevenue={totalRevenue}
            totalProfit={totalProfit}
            activeProjects={activeProjects}
            activeClients={activeClients}
            totalInvoiced={totalInvoiced}
            totalPaid={totalPaid}
            totalActualCost={totalActualCost}
            totalEstimatedCost={totalEstimatedCost}
            profitability={profitability}
            overdueInvoices={overdueInvoices}
            avgProjectProgress={avgProjectProgress}
            staffCount={staff.length}
            completionRate={completionRate}
            topProjects={topProjects}
            contractData={contractData}
            selectedYear={selectedYear}
            selectedQuarter={selectedQuarter}
          />
        </div>

        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-48 bg-white border-purple-200 shadow-sm">
              <SelectValue placeholder="Filter by year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              {availableYears.map(year => (
                <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedQuarter} onValueChange={setSelectedQuarter}>
            <SelectTrigger className="w-48 bg-white border-purple-200 shadow-sm">
              <SelectValue placeholder="Filter by quarter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Quarters</SelectItem>
              <SelectItem value="1">Q1 (Jan-Mar)</SelectItem>
              <SelectItem value="2">Q2 (Apr-Jun)</SelectItem>
              <SelectItem value="3">Q3 (Jul-Sep)</SelectItem>
              <SelectItem value="4">Q4 (Oct-Dec)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPICard
            title="Total Revenue"
            value={totalRevenue}
            change={12.5}
            icon={DollarSign}
            format="currency"
            color="purple"
          />
          <KPICard
            title="Total Profit"
            value={totalProfit}
            change={8.3}
            icon={TrendingUp}
            format="currency"
            color="green"
          />
          <KPICard
            title="Active Projects"
            value={activeProjects}
            change={-3}
            icon={Briefcase}
            color="blue"
          />
          <KPICard
            title="Active Clients"
            value={activeClients}
            change={15.3}
            icon={Users}
            color="orange"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="bg-white border-0 shadow-lg col-span-2">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-6">Financial Overview</h3>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Total Invoiced</span>
                      <span className="text-2xl font-bold text-gray-900">${totalInvoiced.toLocaleString()}</span>
                    </div>
                    <Progress value={100} className="h-2 bg-purple-100" indicatorClassName="bg-gradient-to-r from-purple-500 to-pink-500" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Total Paid</span>
                      <span className="text-2xl font-bold text-emerald-600">${totalPaid.toLocaleString()}</span>
                    </div>
                    <Progress value={(totalPaid / totalInvoiced) * 100} className="h-2 bg-emerald-100" indicatorClassName="bg-emerald-500" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Outstanding</span>
                      <span className="text-2xl font-bold text-amber-600">${(totalInvoiced - totalPaid).toLocaleString()}</span>
                    </div>
                    <Progress value={((totalInvoiced - totalPaid) / totalInvoiced) * 100} className="h-2 bg-amber-100" indicatorClassName="bg-amber-500" />
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Estimated Costs</span>
                      <span className="text-2xl font-bold text-gray-900">${totalEstimatedCost.toLocaleString()}</span>
                    </div>
                    <Progress value={100} className="h-2 bg-blue-100" indicatorClassName="bg-gradient-to-r from-blue-500 to-cyan-500" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Actual Costs</span>
                      <span className="text-2xl font-bold text-blue-600">${totalActualCost.toLocaleString()}</span>
                    </div>
                    <Progress value={(totalActualCost / totalEstimatedCost) * 100} className="h-2 bg-blue-100" indicatorClassName="bg-blue-500" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Profitability</span>
                      <span className={`text-2xl font-bold ${profitability > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {profitability.toFixed(1)}%
                      </span>
                    </div>
                    <Progress 
                      value={Math.min(Math.abs(profitability), 100)} 
                      className="h-2 bg-gray-100" 
                      indicatorClassName={profitability > 0 ? 'bg-emerald-500' : 'bg-red-500'} 
                    />
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <ProjectStatusCard projects={filteredData.projects} />
        </div>

        {/* Top Projects & Quick Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="bg-white border-0 shadow-lg col-span-2">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Top Performing Projects</h3>
              <div className="space-y-3">
                {topProjects.map((project) => {
                  const client = getClient(project.client_id);
                  
                  return (
                    <div key={project.id} className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {client?.logo_url ? (
                          <img 
                            src={client.logo_url} 
                            alt={client.company_name} 
                            className="w-12 h-12 rounded-lg object-cover shadow flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center flex-shrink-0 shadow">
                            <Building2 className="w-6 h-6 text-white" />
                          </div>
                        )}
                        
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-gray-900 truncate">{project.project_name}</h4>
                          <p className="text-sm text-gray-500 truncate">{getClientName(project.client_id)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 flex-shrink-0">
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Profit</p>
                          <p className="text-lg font-bold text-emerald-600">${project.profit.toLocaleString()}</p>
                        </div>
                        <Badge className={`${project.profitMargin > 20 ? 'bg-emerald-100 text-emerald-700' : project.profitMargin > 10 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                          {project.profitMargin.toFixed(1)}%
                        </Badge>
                      </div>
                    </div>
                  );
                })}
                {topProjects.length === 0 && (
                  <p className="text-center text-gray-400 py-8">No projects yet</p>
                )}
              </div>
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="bg-gradient-to-br from-blue-500 to-cyan-500 border-0 shadow-lg p-6 text-white">
              <div className="flex items-center gap-3 mb-2">
                <Target className="w-6 h-6" />
                <p className="text-blue-100 text-sm font-medium">Avg Progress</p>
              </div>
              <p className="text-4xl font-bold">{avgProjectProgress.toFixed(0)}%</p>
              <p className="text-xs text-blue-100 mt-1">Auto-calculated from dates</p>
            </Card>
            
            <Card className="bg-gradient-to-br from-emerald-500 to-teal-500 border-0 shadow-lg p-6 text-white">
              <div className="flex items-center gap-3 mb-2">
                <Users className="w-6 h-6" />
                <p className="text-emerald-100 text-sm font-medium">Team Members</p>
              </div>
              <p className="text-4xl font-bold">{staff.length}</p>
            </Card>

            <Card className="bg-gradient-to-br from-orange-500 to-amber-500 border-0 shadow-lg p-6 text-white">
              <div className="flex items-center gap-3 mb-2">
                <AlertCircle className="w-6 h-6" />
                <p className="text-orange-100 text-sm font-medium">Overdue Invoices</p>
              </div>
              <p className="text-4xl font-bold">{overdueInvoices}</p>
            </Card>

            <Card className="bg-gradient-to-br from-purple-500 to-pink-500 border-0 shadow-lg p-6 text-white">
              <div className="flex items-center gap-3 mb-2">
                <Clock className="w-6 h-6" />
                <p className="text-purple-100 text-sm font-medium">Completion Rate</p>
              </div>
              <p className="text-4xl font-bold">{completionRate}%</p>
            </Card>
          </div>
        </div>

        {/* Contract Type Chart & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ContractTypeChart staff={staff} />
          <RecentActivity activities={recentActivities} />
        </div>
      </div>
    </div>
  );
}