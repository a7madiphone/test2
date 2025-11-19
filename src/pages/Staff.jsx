
import React, { useState } from "react";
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
  UserSquare,
  Mail,
  Phone,
  Briefcase,
  Pencil,
  DollarSign,
  Eye,
  Building2,
  Trash2,
  Calendar,
  LayoutGrid,
  List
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
import AllocationManager from "../components/staff/AllocationManager";
import { format } from "date-fns";

const statusColors = {
  active: "bg-emerald-100 text-emerald-700 border-emerald-200",
  on_leave: "bg-amber-100 text-amber-700 border-amber-200",
  inactive: "bg-gray-100 text-gray-700 border-gray-200",
};

const contractColors = {
  permanent: "bg-blue-100 text-blue-700",
  outsourced: "bg-purple-100 text-purple-700",
  temp: "bg-amber-100 text-amber-700",
};

export default function Staff() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [viewingStaff, setViewingStaff] = useState(null);
  const [allocations, setAllocations] = useState([]);
  const [currentSalary, setCurrentSalary] = useState(0);
  const [photoFile, setPhotoFile] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [viewMode, setViewMode] = useState("cards");
  const queryClient = useQueryClient();

  const { data: staffMembers = [] } = useQuery({
    queryKey: ['staff'],
    queryFn: () => base44.entities.Staff.list('-created_date'),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list(),
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Staff.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['staff']);
      setShowDialog(false);
      setEditingStaff(null);
      setAllocations([]);
      setPhotoFile(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Staff.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['staff']);
      setShowDialog(false);
      setEditingStaff(null);
      setAllocations([]);
      setPhotoFile(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Staff.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['staff']);
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    data.monthly_salary = parseFloat(data.monthly_salary) || 0;
    data.project_allocations = allocations;

    if (photoFile) {
      setUploadingPhoto(true);
      const { file_url } = await base44.integrations.Core.UploadFile({ file: photoFile });
      data.photo_url = file_url;
      setUploadingPhoto(false);
    }

    if (editingStaff) {
      updateMutation.mutate({ id: editingStaff.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = async (staff) => {
    if (window.confirm(`Are you sure you want to delete staff member "${staff.full_name}"?`)) {
      deleteMutation.mutate(staff.id);
    }
  };

  const openDialog = (staff = null) => {
    setEditingStaff(staff);
    setAllocations(staff?.project_allocations || []);
    setCurrentSalary(staff?.monthly_salary || 0);
    setPhotoFile(null);
    setShowDialog(true);
  };

  const openViewDialog = (staff) => {
    setViewingStaff(staff);
    setShowViewDialog(true);
  };

  const filteredStaff = staffMembers.filter(staff =>
    staff.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    staff.position?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getTotalAllocation = (staff) => {
    return staff.project_allocations?.reduce((sum, alloc) => sum + (alloc.allocation_percentage || 0), 0) || 0;
  };

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  };

  const getProject = (projectId) => {
    return projects.find(p => p.id === projectId);
  };

  const getProjectName = (projectId) => {
    const project = getProject(projectId);
    return project?.project_name || 'Unknown';
  };

  const getClient = (clientId) => {
    return clients.find(c => c.id === clientId);
  };

  const getClientName = (clientId) => {
    const client = getClient(clientId);
    return client?.company_name || 'Unknown';
  };

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Staff Management
            </h1>
            <p className="text-gray-600">Manage your team members and allocations</p>
          </div>
          <Button
            onClick={() => openDialog()}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Staff Member
          </Button>
        </div>

        {/* Search & View Toggle */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
            <Input
              placeholder="Search staff..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white border-purple-200 shadow-sm"
            />
          </div>
          <div className="flex gap-2 bg-white rounded-lg border border-purple-200 p-1">
            <Button
              variant={viewMode === "cards" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("cards")}
              className={viewMode === "cards" ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white" : "text-gray-600"}
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
              className={viewMode === "list" ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white" : "text-gray-600"}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Staff Grid */}
        {viewMode === "cards" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStaff.map((staff) => {
              const totalAllocation = getTotalAllocation(staff);

              return (
                <Card key={staff.id} className="bg-white border-0 shadow-lg hover:shadow-xl transition-all group">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3 flex-1">
                        {staff.photo_url ? (
                          <img src={staff.photo_url} alt={staff.full_name} className="w-14 h-14 rounded-full object-cover shadow" />
                        ) : (
                          <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold shadow text-lg">
                            {getInitials(staff.full_name)}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-gray-900 font-bold truncate">{staff.full_name}</h3>
                          <p className="text-gray-500 text-sm truncate">{staff.position}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openViewDialog(staff)}
                          className="text-gray-400 hover:text-blue-700 hover:bg-blue-50"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDialog(staff)}
                          className="text-gray-400 hover:text-purple-700 hover:bg-purple-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(staff)}
                          className="text-gray-400 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      {/* Email field removed */}
                      {staff.phone && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Phone className="w-4 h-4 flex-shrink-0 text-purple-500" />
                          <span>{staff.phone}</span>
                        </div>
                      )}
                      {staff.contract_type && (
                        <div className="flex items-center gap-2">
                          <Badge className={contractColors[staff.contract_type]}>
                            {staff.contract_type}
                          </Badge>
                        </div>
                      )}
                      {staff.monthly_salary && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <DollarSign className="w-4 h-4 flex-shrink-0 text-purple-500" />
                          <span>${staff.monthly_salary.toLocaleString()}/month</span>
                        </div>
                      )}
                    </div>

                    {/* Allocation */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-600 text-sm font-medium">Total Allocation</span>
                        <span className="text-gray-900 font-bold">{totalAllocation.toFixed(0)}%</span>
                      </div>
                      <Progress value={totalAllocation} className="h-2 bg-purple-100" indicatorClassName="bg-gradient-to-r from-purple-500 to-pink-500" />
                    </div>

                    {/* Project Allocations List */}
                    {staff.project_allocations && staff.project_allocations.length > 0 && (
                      <div className="space-y-1 mb-4 p-3 bg-purple-50 rounded-lg">
                        <p className="text-xs font-semibold text-purple-700 mb-2">Current Projects:</p>
                        {staff.project_allocations.slice(0, 2).map((alloc, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs text-gray-600">
                            <span className="truncate flex-1">{getProjectName(alloc.project_id)}</span>
                            <Badge variant="outline" className="bg-white text-purple-600 border-purple-200">
                              {alloc.allocation_percentage}%
                            </Badge>
                          </div>
                        ))}
                        {staff.project_allocations.length > 2 && (
                          <p className="text-xs text-purple-600">+{staff.project_allocations.length - 2} more</p>
                        )}
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-purple-100">
                      <Badge variant="outline" className={statusColors[staff.status]}>
                        {staff.status.replace('_', ' ')}
                      </Badge>
                      <div className="flex items-center gap-1 text-gray-600 text-sm">
                        <Briefcase className="w-4 h-4" />
                        <span>{staff.project_allocations?.length || 0} projects</span>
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
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Photo</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Name</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Position</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Contract Type</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Phone</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Status</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Allocation</th>
                    <th className="text-right text-gray-700 font-semibold p-4 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStaff.map((staff) => {
                    const totalAllocation = getTotalAllocation(staff);

                    return (
                      <tr key={staff.id} className="border-b border-purple-50 last:border-0 hover:bg-purple-50 transition-colors">
                        <td className="p-4">
                          {staff.photo_url ? (
                            <img src={staff.photo_url} alt={staff.full_name} className="w-10 h-10 rounded-full object-cover shadow" />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold">
                              {getInitials(staff.full_name)}
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="text-gray-900 font-semibold">{staff.full_name}</span>
                        </td>
                        <td className="p-4">
                          <span className="text-gray-700">{staff.position}</span>
                        </td>
                        <td className="p-4">
                          {staff.contract_type && (
                            <Badge className={contractColors[staff.contract_type]}>
                              {staff.contract_type}
                            </Badge>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="text-gray-600 text-sm">{staff.phone || '-'}</span>
                        </td>
                        <td className="p-4">
                          <Badge variant="outline" className={statusColors[staff.status]}>
                            {staff.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <span className="text-gray-900 font-semibold">{totalAllocation.toFixed(0)}%</span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center gap-1 justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openViewDialog(staff)}
                              className="text-gray-400 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openDialog(staff)}
                              className="text-gray-400 hover:text-purple-700 hover:bg-purple-50"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(staff)}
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


        {filteredStaff.length === 0 && (
          <div className="text-center py-12">
            <UserSquare className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-400">No staff members found</p>
          </div>
        )}
      </div>

      {/* View Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="bg-white border-0 shadow-2xl max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
              Staff Details
            </DialogTitle>
          </DialogHeader>
          {viewingStaff && (
            <div className="space-y-6 py-4">
              {/* Header with Avatar */}
              <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg">
                {viewingStaff.photo_url ? (
                  <img src={viewingStaff.photo_url} alt={viewingStaff.full_name} className="w-20 h-20 rounded-full object-cover shadow-lg" />
                ) : (
                  <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                    {getInitials(viewingStaff.full_name)}
                  </div>
                )}
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-900">{viewingStaff.full_name}</h3>
                  <p className="text-gray-600">{viewingStaff.position}</p>
                  <Badge variant="outline" className={`mt-2 ${statusColors[viewingStaff.status]}`}>
                    {viewingStaff.status.replace('_', ' ')}
                  </Badge>
                </div>
              </div>

              {/* Contact Information */}
              <div className="grid grid-cols-2 gap-4">
                {/* Email field removed from view dialog */}
                {viewingStaff.phone && (
                  <div className="space-y-2">
                    <Label className="text-gray-500 text-sm">Phone</Label>
                    <div className="flex items-center gap-2 text-gray-900">
                      <Phone className="w-4 h-4 text-purple-500" />
                      <span>{viewingStaff.phone}</span>
                    </div>
                  </div>
                )}
                {viewingStaff.contract_type && (
                  <div className="space-y-2">
                    <Label className="text-gray-500 text-sm">Contract Type</Label>
                    <Badge className={contractColors[viewingStaff.contract_type]}>
                      {viewingStaff.contract_type}
                    </Badge>
                  </div>
                )}
                {viewingStaff.date_of_joining && (
                  <div className="space-y-2">
                    <Label className="text-gray-500 text-sm">Date of Joining</Label>
                    <div className="flex items-center gap-2 text-gray-900">
                      <Calendar className="w-4 h-4 text-purple-500" />
                      <span>{format(new Date(viewingStaff.date_of_joining), "MMM d, yyyy")}</span>
                    </div>
                  </div>
                )}
                {viewingStaff.monthly_salary && (
                  <div className="space-y-2">
                    <Label className="text-gray-500 text-sm">Monthly Salary</Label>
                    <div className="flex items-center gap-2 text-gray-900 font-semibold">
                      <DollarSign className="w-4 h-4 text-purple-500" />
                      <span>${viewingStaff.monthly_salary.toLocaleString()}</span>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Label className="text-gray-500 text-sm">Total Allocation</Label>
                  <div className="text-gray-900 font-semibold text-lg">
                    {getTotalAllocation(viewingStaff).toFixed(0)}%
                  </div>
                </div>
              </div>

              {/* Project Allocations */}
              {viewingStaff.project_allocations && viewingStaff.project_allocations.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-lg font-bold text-gray-800">Project Allocations</Label>
                  <div className="space-y-3">
                    {viewingStaff.project_allocations.map((alloc, idx) => {
                      const project = getProject(alloc.project_id);
                      const client = project ? getClient(project.client_id) : null;
                      const monthlyCost = viewingStaff.monthly_salary
                        ? (viewingStaff.monthly_salary * alloc.allocation_percentage / 100).toFixed(2)
                        : 0;

                      return (
                        <Card key={idx} className="bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200 p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3 flex-1">
                              {/* Client Logo */}
                              {client?.logo_url ? (
                                <img
                                  src={client.logo_url}
                                  alt={client.company_name}
                                  className="w-12 h-12 rounded-lg object-cover shadow"
                                />
                              ) : (
                                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg flex items-center justify-center shadow">
                                  <Building2 className="w-6 h-6 text-white" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-gray-900 truncate">{project?.project_name || 'Unknown Project'}</h4>
                                <p className="text-sm text-gray-600 truncate">{client?.company_name || 'Unknown Client'}</p>
                              </div>
                            </div>
                            <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                              {alloc.allocation_percentage}%
                            </Badge>
                          </div>
                          <div className="flex items-center justify-between pt-3 border-t border-blue-200">
                            <span className="text-sm text-gray-600">Monthly Cost</span>
                            <span className="font-bold text-blue-600">${monthlyCost}</span>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {(!viewingStaff.project_allocations || viewingStaff.project_allocations.length === 0) && (
                <div className="text-center py-8 text-gray-400">
                  <Briefcase className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No project allocations</p>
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

      {/* Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-white border-0 shadow-2xl max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              {editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-6 py-4">
              {/* Photo Upload */}
              <div className="space-y-2">
                <Label>Staff Photo</Label>
                <div className="flex items-center gap-4">
                  {(editingStaff?.photo_url || photoFile) && (
                    <img
                      src={photoFile ? URL.createObjectURL(photoFile) : editingStaff.photo_url}
                      alt="Photo"
                      className="w-20 h-20 rounded-full object-cover shadow"
                    />
                  )}
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPhotoFile(e.target.files[0])}
                    className="border-purple-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input
                    id="full_name"
                    name="full_name"
                    defaultValue={editingStaff?.full_name}
                    required
                    className="border-purple-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="position">Position *</Label>
                  <Input
                    id="position"
                    name="position"
                    defaultValue={editingStaff?.position}
                    required
                    className="border-purple-200"
                  />
                </div>
                {/* Email field removed from edit dialog */}
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    name="phone"
                    defaultValue={editingStaff?.phone}
                    className="border-purple-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contract_type">Contract Type</Label>
                  <Select name="contract_type" defaultValue={editingStaff?.contract_type || 'permanent'}>
                    <SelectTrigger className="border-purple-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="permanent">Permanent</SelectItem>
                      <SelectItem value="outsourced">Outsourced</SelectItem>
                      <SelectItem value="temp">Temp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date_of_joining">Date of Joining</Label>
                  <Input
                    id="date_of_joining"
                    name="date_of_joining"
                    type="date"
                    defaultValue={editingStaff?.date_of_joining}
                    className="border-purple-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select name="status" defaultValue={editingStaff?.status || 'active'}>
                    <SelectTrigger className="border-purple-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="on_leave">On Leave</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="monthly_salary">Monthly Salary ($)</Label>
                  <Input
                    id="monthly_salary"
                    name="monthly_salary"
                    type="number"
                    step="0.01"
                    defaultValue={editingStaff?.monthly_salary}
                    onChange={(e) => setCurrentSalary(parseFloat(e.target.value) || 0)}
                    className="border-purple-200"
                  />
                </div>
              </div>

              {/* Allocations Section */}
              <div className="pt-4 border-t border-purple-100">
                <AllocationManager
                  allocations={allocations}
                  onChange={setAllocations}
                  projects={projects}
                  monthlySalary={currentSalary}
                  clients={clients}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={uploadingPhoto}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {uploadingPhoto ? 'Uploading...' : editingStaff ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
