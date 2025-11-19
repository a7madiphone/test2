import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Plus,
  Search,
  Briefcase,
  Calendar,
  DollarSign,
  Pencil,
  TrendingUp,
  Users,
  Target,
  AlertCircle,
  Clock,
  Building2,
  Eye,
  Mail,
  Phone,
  Trash2,
  FileText,
  Upload,
  Calculator,
  LayoutGrid, // New import
  List // New import
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format, differenceInMonths, differenceInDays, parseISO } from "date-fns";
import StaffDetailsDialog from "../components/projects/StaffDetailsDialog";

const statusColors = {
  planning: "bg-purple-100 text-purple-700 border-purple-200",
  in_progress: "bg-blue-100 text-blue-700 border-blue-200",
  on_hold: "bg-amber-100 text-amber-700 border-amber-200",
  completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
  closed: "bg-gray-100 text-gray-700 border-gray-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

const priorityColors = {
  low: "bg-blue-100 text-blue-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

export default function Projects() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [viewingProject, setViewingProject] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [techProposalFile, setTechProposalFile] = useState(null);
  const [finProposalFile, setFinProposalFile] = useState(null);
  const [pccFile, setPccFile] = useState(null);
  const [contractFile, setContractFile] = useState(null); // Added new state for contract file
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [calculatedProgress, setCalculatedProgress] = useState(0);
  const [viewMode, setViewMode] = useState("cards"); // New state for view mode
  const [viewingStaffMember, setViewingStaffMember] = useState(null);
  const [showStaffDialog, setShowStaffDialog] = useState(false);
  const queryClient = useQueryClient();

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list('-created_date'),
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list(),
  });

  const { data: staff = [] } = useQuery({
    queryKey: ['staff'],
    queryFn: () => base44.entities.Staff.list(),
  });

  // Calculate progress based on dates
  useEffect(() => {
    if (startDate && endDate) {
      const start = parseISO(startDate);
      const end = parseISO(endDate);
      const today = new Date();

      const totalDays = differenceInDays(end, start);
      const daysPassed = differenceInDays(today, start);

      if (daysPassed < 0) {
        // Project hasn't started yet
        setCalculatedProgress(0);
      } else if (daysPassed > totalDays) {
        // Project should be complete
        setCalculatedProgress(100);
      } else {
        // Calculate percentage
        const progress = Math.round((daysPassed / totalDays) * 100);
        setCalculatedProgress(Math.min(100, Math.max(0, progress)));
      }
    }
  }, [startDate, endDate]);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Project.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['projects']);
      setShowDialog(false);
      setEditingProject(null);
      resetFileStates();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Project.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['projects']);
      setShowDialog(false);
      setEditingProject(null);
      resetFileStates();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Project.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['projects']);
    },
  });

  const resetFileStates = () => {
    setTechProposalFile(null);
    setFinProposalFile(null);
    setPccFile(null);
    setContractFile(null); // Reset new contract file state
    setStartDate("");
    setEndDate("");
    setCalculatedProgress(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    data.estimated_cost = parseFloat(data.estimated_cost) || 0;
    data.additional_fees = parseFloat(data.additional_fees) || 0;
    data.revenue = parseFloat(data.revenue) || 0;
    data.progress = calculatedProgress; // Use calculated progress

    // Upload files
    setUploadingFiles(true);
    if (techProposalFile) {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: techProposalFile });
      data.technical_proposal_url = file_url;
    }
    if (finProposalFile) {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: finProposalFile });
      data.financial_proposal_url = file_url;
    }
    if (pccFile) {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: pccFile });
      data.pcc_url = file_url;
    }
    // New: Upload Contract file
    if (contractFile) {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: contractFile });
      data.contract_url = file_url;
    }
    setUploadingFiles(false);

    if (editingProject) {
      updateMutation.mutate({ id: editingProject.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = async (project) => {
    if (window.confirm(`Are you sure you want to delete project "${project.project_name}"?`)) {
      deleteMutation.mutate(project.id);
    }
  };

  const getProjectDurationMonths = (project) => {
    if (!project.start_date || !project.end_date) return 1;
    const months = differenceInMonths(parseISO(project.end_date), parseISO(project.start_date));
    return Math.max(1, months);
  };

  const calculateProjectProgress = (project) => {
    if (!project.start_date || !project.end_date) return project.progress || 0;

    const start = parseISO(project.start_date);
    const end = parseISO(project.end_date);
    const today = new Date();

    const totalDays = differenceInDays(end, start);
    const daysPassed = differenceInDays(today, start);

    if (daysPassed < 0) return 0;
    if (daysPassed > totalDays) return 100;

    return Math.round((daysPassed / totalDays) * 100);
  };

  const calculateActualCost = (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !project.start_date || !project.end_date) return 0;

    const projectStart = parseISO(project.start_date);
    const projectEnd = parseISO(project.end_date);
    const additionalFees = project.additional_fees || 0;

    const staffCost = staff.filter(member => member && member.project_allocations).reduce((total, member) => {
      const allocation = member.project_allocations?.find(a => a.project_id === projectId);
      if (!allocation || !member.monthly_salary) return total;

      const monthlyCost = member.monthly_salary * allocation.allocation_percentage / 100;

      // If no joining date, use full duration
      if (!member.date_of_joining) {
        const durationMonths = getProjectDurationMonths(project);
        return total + (monthlyCost * durationMonths);
      }

      const joiningDate = parseISO(member.date_of_joining);

      // Staff joined after project ended - no cost
      if (joiningDate > projectEnd) return total;

      // Calculate cost month by month
      let currentDate = new Date(projectStart);
      let totalCost = 0;

      while (currentDate <= projectEnd) {
        const month = currentDate.getMonth();
        const year = currentDate.getFullYear();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month, daysInMonth);

        // Determine the effective start of the month for cost calculation
        let effectiveMonthStart = new Date(Math.max(monthStart.getTime(), projectStart.getTime(), joiningDate.getTime()));

        // Determine the effective end of the month for cost calculation
        let effectiveMonthEnd = new Date(Math.min(monthEnd.getTime(), projectEnd.getTime()));
        
        // Only count if the effective period is valid and intersects with the month
        if (effectiveMonthStart <= effectiveMonthEnd) {
          if (effectiveMonthStart.getTime() === monthStart.getTime() && effectiveMonthEnd.getTime() === monthEnd.getTime()) {
            // Staff worked the full month within the project scope and after joining
            totalCost += monthlyCost;
          } else {
            // Staff joined/started project/ended project mid-month, prorate
            const daysInEffectivePeriod = differenceInDays(effectiveMonthEnd, effectiveMonthStart) + 1;
            const proratedCost = (monthlyCost / daysInMonth) * daysInEffectivePeriod;
            totalCost += proratedCost;
          }
        }

        // Move to next month (first day of next month)
        currentDate = new Date(year, month + 1, 1);
      }

      return total + totalCost;
    }, 0);

    return staffCost + additionalFees;
  };

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.project_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || project.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getClient = (clientId) => {
    return clients.find(c => c.id === clientId);
  };

  const getClientName = (clientId) => {
    const client = getClient(clientId);
    return client?.company_name || 'Unknown Client';
  };

  const getAssignedStaff = (projectId) => {
    return staff.filter(s => s.project_allocations?.some(a => a.project_id === projectId));
  };

  const getAssignedStaffCount = (projectId) => {
    return getAssignedStaff(projectId).length;
  };

  const calculateProfitability = (project) => {
    const revenue = project.revenue || 0;
    const cost = calculateActualCost(project.id);
    if (revenue === 0) return 0;
    return ((revenue - cost) / revenue * 100);
  };

  const getCostVariance = (project) => {
    const estimated = project.estimated_cost || 0;
    const actual = calculateActualCost(project.id);
    if (estimated === 0) return 0;
    return ((actual - estimated) / estimated * 100);
  };

  const openViewDialog = (project) => {
    setViewingProject(project);
    setShowViewDialog(true);
  };

  const openDialog = (project = null) => {
    setEditingProject(project);
    if (project) {
      setStartDate(project.start_date || "");
      setEndDate(project.end_date || "");
    } else {
      setStartDate("");
      setEndDate("");
    }
    resetFileStates();
    setShowDialog(true);
  };

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Project Management
            </h1>
            <p className="text-gray-600">Track and manage your projects</p>
          </div>
          <Button
            onClick={() => openDialog()}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </div>

        {/* Filters & View Toggle */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
            <Input
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white border-purple-200 shadow-sm"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full md:w-48 bg-white border-purple-200 shadow-sm">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              <SelectItem value="planning">Planning</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex gap-2 bg-white rounded-lg border border-purple-200 p-1">
            <Button
              variant={viewMode === "cards" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("cards")}
              className={viewMode === "cards" ? "bg-gradient-to-r from-purple-500 to-pink-500" : ""}
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
              className={viewMode === "list" ? "bg-gradient-to-r from-purple-500 to-pink-500" : ""}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Cards View */}
        {viewMode === "cards" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredProjects.map((project) => {
              const actualCost = calculateActualCost(project.id);
              const profitability = calculateProfitability(project);
              const costVariance = getCostVariance(project);
              const staffCount = getAssignedStaffCount(project.id);
              const durationMonths = getProjectDurationMonths(project);
              const client = getClient(project.client_id);
              const currentProgress = calculateProjectProgress(project);

              return (
                <Card key={project.id} className="bg-white border-0 shadow-lg hover:shadow-xl transition-all">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <h3 className="text-gray-900 font-bold text-lg">{project.project_name}</h3>
                          {project.po_number && (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                              PO# {project.po_number}
                            </Badge>
                          )}
                          <Badge variant="outline" className={statusColors[project.status]}>
                            {project.status.replace('_', ' ')}
                          </Badge>
                          {project.priority && (
                            <Badge className={priorityColors[project.priority]}>
                              {project.priority}
                            </Badge>
                          )}
                        </div>

                        {/* Client with Logo */}
                        <div className="flex items-center gap-2">
                          {client?.logo_url ? (
                            <img
                              src={client.logo_url}
                              alt={client.company_name}
                              className="w-10 h-10 rounded-lg object-cover shadow"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-lg flex items-center justify-center shadow">
                              <Building2 className="w-5 h-5 text-white" />
                            </div>
                          )}
                          <p className="text-gray-500 text-sm">{getClientName(project.client_id)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openViewDialog(project)}
                          className="text-gray-400 hover:text-blue-700 hover:bg-blue-50"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDialog(project)}
                          className="text-gray-400 hover:text-purple-700 hover:bg-purple-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(project)}
                          className="text-gray-400 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {project.description && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">{project.description}</p>
                    )}

                    {/* Project Duration */}
                    {project.start_date && project.end_date && (
                      <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-medium text-gray-700">Project Duration</span>
                          </div>
                          <span className="text-lg font-bold text-blue-600">{durationMonths} month{durationMonths !== 1 ? 's' : ''}</span>
                        </div>
                      </div>
                    )}

                    {/* Progress - Auto-calculated */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-600 text-sm font-medium flex items-center gap-1">
                          Progress
                          <Calculator className="w-3 h-3 text-purple-500" title="Auto-calculated from dates" />
                        </span>
                        <span className="text-gray-900 font-bold">{currentProgress}%</span>
                      </div>
                      <Progress value={currentProgress} className="h-2 bg-purple-100" indicatorClassName="bg-gradient-to-r from-purple-500 to-pink-500" />
                    </div>

                    {/* Financial Stats */}
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg p-3 border border-emerald-200">
                        <div className="flex items-center gap-2 mb-1">
                          <DollarSign className="w-4 h-4 text-emerald-600" />
                          <span className="text-gray-600 text-xs font-medium">Revenue</span>
                        </div>
                        <p className="text-gray-900 font-bold text-lg">${(project.revenue || 0).toLocaleString()}</p>
                      </div>

                      <div className={`rounded-lg p-3 border ${profitability > 0 ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200' : 'bg-gradient-to-br from-red-50 to-orange-50 border-red-200'}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <TrendingUp className={`w-4 h-4 ${profitability > 0 ? 'text-emerald-600' : 'text-red-600'}`} />
                          <span className="text-gray-600 text-xs font-medium">Profit Margin</span>
                        </div>
                        <p className={`font-bold text-lg ${profitability > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {profitability.toFixed(1)}%
                        </p>
                      </div>

                      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-3 border border-blue-200">
                        <div className="flex items-center gap-2 mb-1">
                          <Target className="w-4 h-4 text-blue-600" />
                          <span className="text-gray-600 text-xs font-medium">Estimated Cost</span>
                        </div>
                        <p className="text-gray-900 font-bold">${(project.estimated_cost || 0).toLocaleString()}</p>
                      </div>

                      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-3 border border-purple-200">
                        <div className="flex items-center gap-2 mb-1">
                          <DollarSign className="w-4 h-4 text-purple-600" />
                          <span className="text-gray-600 text-xs font-medium">Actual Cost</span>
                        </div>
                        <p className="text-gray-900 font-bold">${actualCost.toFixed(2)}</p>
                        <p className="text-xs text-gray-500 mt-1">{staffCount} staff × {durationMonths}mo</p>
                      </div>
                    </div>

                    {/* Cost Variance Alert */}
                    {project.estimated_cost > 0 && (
                      <div className={`p-3 rounded-lg mb-4 ${Math.abs(costVariance) > 10 ? 'bg-red-50 border border-red-200' : 'bg-emerald-50 border border-emerald-200'}`}>
                        <div className="flex items-center gap-2">
                          <AlertCircle className={`w-4 h-4 ${Math.abs(costVariance) > 10 ? 'text-red-600' : 'text-emerald-600'}`} />
                          <span className="text-sm font-medium text-gray-700">
                            Cost Variance:
                            <span className={`ml-1 ${costVariance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                              {costVariance > 0 ? '+' : ''}{costVariance.toFixed(1)}%
                            </span>
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-purple-100">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar className="w-4 h-4 text-purple-500" />
                        {project.start_date && format(new Date(project.start_date), "MMM d, yyyy")}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Users className="w-4 h-4 text-purple-500" />
                        <span>{staffCount} staff</span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* List View */}
        {viewMode === "list" && (
          <Card className="bg-white border-0 shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-purple-100 bg-gradient-to-r from-purple-50 to-pink-50">
                  <tr>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm"></th> {/* For logo */}
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Project</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Client</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Status</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Progress</th>
                    <th className="text-right text-gray-700 font-semibold p-4 text-sm">Revenue</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Staff</th>
                    <th className="text-right text-gray-700 font-semibold p-4 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((project) => {
                    const client = getClient(project.client_id);
                    const currentProgress = calculateProjectProgress(project);
                    const staffCount = getAssignedStaffCount(project.id);

                    return (
                      <tr key={project.id} className="border-b border-purple-50 last:border-0 hover:bg-purple-50 transition-colors">
                        <td className="p-4">
                          {client?.logo_url ? (
                            <img src={client.logo_url} alt={client.company_name} className="w-10 h-10 rounded-lg object-cover shadow" />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow">
                              <Building2 className="w-10 h-10 text-white" />
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="text-gray-900 font-semibold">{project.project_name}</span>
                          {project.po_number && (
                            <Badge variant="outline" className="ml-2 bg-blue-50 text-blue-700 border-blue-200">
                              PO# {project.po_number}
                            </Badge>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="text-gray-700">{getClientName(project.client_id)}</span>
                        </td>
                        <td className="p-4">
                          <Badge variant="outline" className={statusColors[project.status]}>
                            {project.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">{currentProgress}%</span>
                            <Calculator className="w-3 h-3 text-purple-500" title="Auto-calculated from dates" />
                          </div>
                          <Progress value={currentProgress} className="h-1 w-24 mt-1 bg-purple-100" indicatorClassName="bg-gradient-to-r from-purple-500 to-pink-500" />
                        </td>
                        <td className="p-4 text-right">
                          <span className="text-gray-900 font-bold">${(project.revenue || 0).toLocaleString()}</span>
                        </td>
                        <td className="p-4">
                          <span className="text-gray-600 text-sm">{staffCount}</span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center gap-1 justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openViewDialog(project)}
                              className="text-gray-400 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openDialog(project)}
                              className="text-gray-400 hover:text-purple-700 hover:bg-purple-50"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(project)}
                              className="text-gray-400 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {filteredProjects.length === 0 && (
          <div className="text-center py-12">
            <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-400">No projects found</p>
          </div>
        )}
      </div>

      {/* View Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="bg-white border-0 shadow-2xl max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
              Project Details
            </DialogTitle>
          </DialogHeader>
          {viewingProject && (
            <div className="space-y-6 py-4">
              {/* Header */}
              <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-gray-900">{viewingProject.project_name}</h3>
                    {viewingProject.po_number && (
                      <p className="text-gray-600 mt-1">PO Number: {viewingProject.po_number}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="outline" className={statusColors[viewingProject.status]}>
                      {viewingProject.status.replace('_', ' ')}
                    </Badge>
                    {/* Removed priority display from view dialog */}
                  </div>
                </div>

                {/* Client Info */}
                {(() => {
                  const client = getClient(viewingProject.client_id);
                  const primaryContact = client?.contacts?.find(c => c.is_primary) || client?.contacts?.[0];

                  return (
                    <div className="flex items-start gap-4">
                      {client?.logo_url ? (
                        <img src={client.logo_url} alt={client.company_name} className="w-20 h-20 rounded-lg object-cover shadow" />
                      ) : (
                        <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow">
                          <Building2 className="w-10 h-10 text-white" />
                        </div>
                      )}
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-900 text-lg">{client?.company_name || 'Unknown Client'}</h4>
                        {primaryContact && (
                          <div className="mt-2 space-y-1">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Mail className="w-3 h-3" />
                              <span>{primaryContact.email}</span>
                            </div>
                            {primaryContact.phone && (
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Phone className="w-3 h-3" />
                                <span>{primaryContact.phone}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Description */}
              {viewingProject.description && (
                <div className="space-y-2">
                  <Label className="text-lg font-bold text-gray-800">Description</Label>
                  <p className="text-gray-700">{viewingProject.description}</p>
                </div>
              )}

              {/* Documents */}
              {(viewingProject.technical_proposal_url || viewingProject.financial_proposal_url || viewingProject.pcc_url || viewingProject.contract_url) && (
                <div className="space-y-3">
                  <Label className="text-lg font-bold text-gray-800">Documents</Label>
                  <div className="grid grid-cols-4 gap-3"> {/* Updated to grid-cols-4 */}
                    {viewingProject.technical_proposal_url && (
                      <a href={viewingProject.technical_proposal_url} target="_blank" rel="noopener noreferrer" className="p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition-colors">
                        <FileText className="w-6 h-6 text-blue-600 mb-2" />
                        <p className="text-sm font-medium text-gray-900">Technical Proposal</p>
                      </a>
                    )}
                    {viewingProject.financial_proposal_url && (
                      <a href={viewingProject.financial_proposal_url} target="_blank" rel="noopener noreferrer" className="p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-colors">
                        <FileText className="w-6 h-6 text-green-600 mb-2" />
                        <p className="text-sm font-medium text-gray-900">Financial Proposal</p>
                      </a>
                    )}
                    {viewingProject.pcc_url && (
                      <a href={viewingProject.pcc_url} target="_blank" rel="noopener noreferrer" className="p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition-colors">
                        <Calculator className="w-6 h-6 text-purple-600 mb-2" />
                        <p className="text-sm font-medium text-gray-900">Profit Calculator</p>
                      </a>
                    )}
                    {/* New: Contract/LPO document link */}
                    {viewingProject.contract_url && (
                      <a href={viewingProject.contract_url} target="_blank" rel="noopener noreferrer" className="p-4 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition-colors">
                        <FileText className="w-6 h-6 text-amber-600 mb-2" />
                        <p className="text-sm font-medium text-gray-900">Contract/LPO</p>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Timeline & Progress */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-gray-500 text-sm">Duration</Label>
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    <span className="text-lg font-bold text-blue-600">
                      {getProjectDurationMonths(viewingProject)} month{getProjectDurationMonths(viewingProject) !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-gray-500 text-sm flex items-center gap-1">
                    Progress (Auto-calculated)
                    <Calculator className="w-3 h-3 text-purple-500" />
                  </Label>
                  <div className="text-lg font-bold text-gray-900">{calculateProjectProgress(viewingProject)}%</div>
                  <Progress value={calculateProjectProgress(viewingProject)} className="h-2 bg-purple-100" indicatorClassName="bg-gradient-to-r from-purple-500 to-pink-500" />
                </div>
                {viewingProject.start_date && (
                  <div className="space-y-2">
                    <Label className="text-gray-500 text-sm">Start Date</Label>
                    <div className="text-gray-900">{format(new Date(viewingProject.start_date), "MMM d, yyyy")}</div>
                  </div>
                )}
                {viewingProject.end_date && (
                  <div className="space-y-2">
                    <Label className="text-gray-500 text-sm">End Date</Label>
                    <div className="text-gray-900">{format(new Date(viewingProject.end_date), "MMM d, yyyy")}</div>
                  </div>
                )}
              </div>

              {/* Financial Overview */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200 p-4">
                  <Label className="text-sm text-gray-600">Revenue</Label>
                  <p className="text-2xl font-bold text-gray-900 mt-1">${(viewingProject.revenue || 0).toLocaleString()}</p>
                </Card>
                <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200 p-4">
                  <Label className="text-sm text-gray-600">Estimated Cost</Label>
                  <p className="text-2xl font-bold text-gray-900 mt-1">${(viewingProject.estimated_cost || 0).toLocaleString()}</p>
                </Card>
                <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200 p-4">
                  <Label className="text-sm text-gray-600">Actual Cost</Label>
                  <p className="text-2xl font-bold text-gray-900 mt-1">${calculateActualCost(viewingProject.id).toFixed(2)}</p>
                  <p className="text-xs text-gray-500 mt-1">{getAssignedStaffCount(viewingProject.id)} staff × {getProjectDurationMonths(viewingProject)}mo</p>
                </Card>
                <Card className={`p-4 border ${calculateProfitability(viewingProject) > 0 ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200' : 'bg-gradient-to-br from-red-50 to-orange-50 border-red-200'}`}>
                  <Label className="text-sm text-gray-600">Profit Margin</Label>
                  <p className={`text-2xl font-bold mt-1 ${calculateProfitability(viewingProject) > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {calculateProfitability(viewingProject).toFixed(1)}%
                  </p>
                </Card>
              </div>

              {/* Assigned Staff */}
              {getAssignedStaff(viewingProject.id).length > 0 && (
                <div className="space-y-3">
                  <Label className="text-lg font-bold text-gray-800">Assigned Staff</Label>
                  <div className="space-y-2">
                    {getAssignedStaff(viewingProject.id).map((member) => {
                      const allocation = member.project_allocations?.find(a => a.project_id === viewingProject.id);
                      return (
                        <div 
                          key={member.id} 
                          className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200 cursor-pointer hover:bg-blue-100 transition-colors"
                          onClick={() => {
                            setViewingStaffMember(member);
                            setShowStaffDialog(true);
                          }}
                        >
                          <div className="flex items-center gap-3">
                            {member.photo_url ? (
                              <img src={member.photo_url} alt={member.full_name} className="w-10 h-10 rounded-full object-cover" />
                            ) : (
                              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold">
                                {member.full_name?.split(' ').map(n => n[0]).join('').toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-gray-900">{member.full_name}</p>
                              <p className="text-sm text-gray-600">{member.position}</p>
                            </div>
                          </div>
                          <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                            {allocation?.allocation_percentage}%
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button
              onClick={() => setShowViewDialog(false)}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Staff Details Dialog */}
      <StaffDetailsDialog
        staff={viewingStaffMember}
        open={showStaffDialog}
        onClose={() => setShowStaffDialog(false)}
        projects={projects}
        clients={clients}
      />

      {/* Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-white border-0 shadow-2xl max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              {editingProject ? 'Edit Project' : 'Create New Project'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="col-span-2 space-y-2">
                <Label htmlFor="project_name">Project Name *</Label>
                <Input
                  id="project_name"
                  name="project_name"
                  defaultValue={editingProject?.project_name}
                  required
                  className="border-purple-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="client_id">Client *</Label>
                <Select name="client_id" defaultValue={editingProject?.client_id} required>
                  <SelectTrigger className="border-purple-200">
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map(client => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.company_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="po_number">PO Number</Label>
                <Input
                  id="po_number"
                  name="po_number"
                  defaultValue={editingProject?.po_number}
                  className="border-purple-200"
                />
              </div>
              <div className="col-span-2 space-y-2"> {/* Made status span 2 columns */}
                <Label htmlFor="status">Status</Label>
                <Select name="status" defaultValue={editingProject?.status || 'planning'}>
                  <SelectTrigger className="border-purple-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planning">Planning</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="on_hold">On Hold</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {/* Removed Priority field from edit dialog */}
              <div className="col-span-2 space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  defaultValue={editingProject?.description}
                  className="border-purple-200"
                  rows={3}
                />
              </div>

              {/* Document Uploads */}
              <div className="col-span-2 space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-gray-900">Project Documents</h4>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="technical_proposal">Technical Proposal</Label>
                    <Input
                      id="technical_proposal"
                      type="file"
                      onChange={(e) => setTechProposalFile(e.target.files[0])}
                      className="border-purple-200"
                    />
                    {editingProject?.technical_proposal_url && !techProposalFile && (
                      <a href={editingProject.technical_proposal_url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        View current file
                      </a>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="financial_proposal">Financial Proposal</Label>
                    <Input
                      id="financial_proposal"
                      type="file"
                      onChange={(e) => setFinProposalFile(e.target.files[0])}
                      className="border-purple-200"
                    />
                    {editingProject?.financial_proposal_url && !finProposalFile && (
                      <a href={editingProject.financial_proposal_url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        View current file
                      </a>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pcc">Profit Calculator Document</Label>
                    <Input
                      id="pcc"
                      type="file"
                      onChange={(e) => setPccFile(e.target.files[0])}
                      className="border-purple-200"
                    />
                    {editingProject?.pcc_url && !pccFile && (
                      <a href={editingProject.pcc_url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                        <Calculator className="w-3 h-3" />
                        View current file
                      </a>
                    )}
                  </div>
                  {/* New: Contract/LPO file input */}
                  <div className="space-y-2">
                    <Label htmlFor="contract">Contract/LPO</Label>
                    <Input
                      id="contract"
                      type="file"
                      onChange={(e) => setContractFile(e.target.files[0])}
                      className="border-purple-200"
                    />
                    {editingProject?.contract_url && !contractFile && (
                      <a href={editingProject.contract_url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        View current file
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="start_date">Start Date *</Label>
                <Input
                  id="start_date"
                  name="start_date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="border-purple-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_date">End Date *</Label>
                <Input
                  id="end_date"
                  name="end_date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  className="border-purple-200"
                />
              </div>

              {/* Auto-calculated Progress Display */}
              {startDate && endDate && (
                <div className="col-span-2 p-4 bg-purple-50 rounded-lg border border-purple-200">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-gray-700 flex items-center gap-2">
                      <Calculator className="w-4 h-4 text-purple-600" />
                      Progress (Auto-calculated from dates)
                    </Label>
                    <span className="text-2xl font-bold text-purple-600">{calculatedProgress}%</span>
                  </div>
                  <Progress value={calculatedProgress} className="h-2 bg-purple-200" indicatorClassName="bg-gradient-to-r from-purple-500 to-pink-500" />
                  <p className="text-xs text-gray-600 mt-2">
                    Based on time elapsed from start date to today
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="estimated_cost">Estimated Cost ($)</Label>
                <Input
                  id="estimated_cost"
                  name="estimated_cost"
                  type="number"
                  step="0.01"
                  defaultValue={editingProject?.estimated_cost}
                  className="border-purple-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="additional_fees">Additional Fees ($)</Label>
                <Input
                  id="additional_fees"
                  name="additional_fees"
                  type="number"
                  step="0.01"
                  defaultValue={editingProject?.additional_fees || 0}
                  className="border-purple-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="revenue">Revenue ($)</Label>
                <Input
                  id="revenue"
                  name="revenue"
                  type="number"
                  step="0.01"
                  defaultValue={editingProject?.revenue}
                  className="border-purple-200"
                />
              </div>
            </div>
            {editingProject && (
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200 mb-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Project Duration:</span>
                    <span className="text-lg font-bold text-purple-600">
                      {getProjectDurationMonths(editingProject)} month{getProjectDurationMonths(editingProject) !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Actual Cost (staff × period):</span>
                    <span className="text-lg font-bold text-purple-600">
                      ${calculateActualCost(editingProject.id).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={uploadingFiles}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {uploadingFiles ? 'Uploading...' : editingProject ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}