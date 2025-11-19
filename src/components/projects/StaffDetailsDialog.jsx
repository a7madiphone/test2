import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Phone, DollarSign, Calendar, Building2, Briefcase } from "lucide-react";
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

export default function StaffDetailsDialog({ staff, open, onClose, projects, clients }) {
  if (!staff) return null;

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  };

  const getProject = (projectId) => {
    return projects.find(p => p.id === projectId);
  };

  const getClient = (clientId) => {
    return clients.find(c => c.id === clientId);
  };

  const getTotalAllocation = () => {
    return staff.project_allocations?.reduce((sum, alloc) => sum + (alloc.allocation_percentage || 0), 0) || 0;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-white border-0 shadow-2xl max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
            Staff Details
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-4">
          {/* Header with Avatar */}
          <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg">
            {staff.photo_url ? (
              <img src={staff.photo_url} alt={staff.full_name} className="w-20 h-20 rounded-full object-cover shadow-lg" />
            ) : (
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                {getInitials(staff.full_name)}
              </div>
            )}
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-gray-900">{staff.full_name}</h3>
              <p className="text-gray-600">{staff.position}</p>
              <Badge variant="outline" className={`mt-2 ${statusColors[staff.status]}`}>
                {staff.status.replace('_', ' ')}
              </Badge>
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-2 gap-4">
            {staff.phone && (
              <div className="space-y-2">
                <Label className="text-gray-500 text-sm">Phone</Label>
                <div className="flex items-center gap-2 text-gray-900">
                  <Phone className="w-4 h-4 text-purple-500" />
                  <span>{staff.phone}</span>
                </div>
              </div>
            )}
            {staff.contract_type && (
              <div className="space-y-2">
                <Label className="text-gray-500 text-sm">Contract Type</Label>
                <Badge className={contractColors[staff.contract_type]}>
                  {staff.contract_type}
                </Badge>
              </div>
            )}
            {staff.date_of_joining && (
              <div className="space-y-2">
                <Label className="text-gray-500 text-sm">Date of Joining</Label>
                <div className="flex items-center gap-2 text-gray-900">
                  <Calendar className="w-4 h-4 text-purple-500" />
                  <span>{format(new Date(staff.date_of_joining), "MMM d, yyyy")}</span>
                </div>
              </div>
            )}
            {staff.monthly_salary && (
              <div className="space-y-2">
                <Label className="text-gray-500 text-sm">Monthly Salary</Label>
                <div className="flex items-center gap-2 text-gray-900 font-semibold">
                  <DollarSign className="w-4 h-4 text-purple-500" />
                  <span>${staff.monthly_salary.toLocaleString()}</span>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label className="text-gray-500 text-sm">Total Allocation</Label>
              <div className="text-gray-900 font-semibold text-lg">
                {getTotalAllocation().toFixed(0)}%
              </div>
            </div>
          </div>

          {/* Project Allocations */}
          {staff.project_allocations && staff.project_allocations.length > 0 && (
            <div className="space-y-3">
              <Label className="text-lg font-bold text-gray-800">Project Allocations</Label>
              <div className="space-y-3">
                {staff.project_allocations.map((alloc, idx) => {
                  const project = getProject(alloc.project_id);
                  const client = project ? getClient(project.client_id) : null;
                  const monthlyCost = staff.monthly_salary 
                    ? (staff.monthly_salary * alloc.allocation_percentage / 100).toFixed(2)
                    : 0;

                  return (
                    <Card key={idx} className="bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200 p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3 flex-1">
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

          {(!staff.project_allocations || staff.project_allocations.length === 0) && (
            <div className="text-center py-8 text-gray-400">
              <Briefcase className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No project allocations</p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button 
            onClick={onClose}
            className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}