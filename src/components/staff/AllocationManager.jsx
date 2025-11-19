import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

export default function AllocationManager({ allocations, onChange, projects, monthlySalary, clients }) {
  const [allocationList, setAllocationList] = useState(allocations || []);
  
  const totalAllocation = allocationList.reduce((sum, alloc) => sum + (parseFloat(alloc.allocation_percentage) || 0), 0);
  const isValid = totalAllocation <= 100;

  const addAllocation = () => {
    const updated = [...allocationList, { project_id: '', allocation_percentage: 0 }];
    setAllocationList(updated);
    onChange(updated);
  };

  const removeAllocation = (index) => {
    const updated = allocationList.filter((_, i) => i !== index);
    setAllocationList(updated);
    onChange(updated);
  };

  const updateAllocation = (index, field, value) => {
    const updated = [...allocationList];
    updated[index] = { ...updated[index], [field]: value };
    setAllocationList(updated);
    onChange(updated);
  };

  const getProject = (projectId) => {
    return projects.find(p => p.id === projectId);
  };

  const getClientName = (project) => {
    if (!project) return '';
    const client = clients?.find(c => c.id === project.client_id);
    return client?.company_name || '';
  };

  const calculateCost = (percentage) => {
    if (!monthlySalary || !percentage) return 0;
    return (monthlySalary * percentage / 100).toFixed(2);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-base font-semibold">Project Allocations</Label>
          <p className="text-xs text-gray-500 mt-1">Total allocation must equal 100%</p>
        </div>
        <Button
          type="button"
          onClick={addAllocation}
          size="sm"
          disabled={totalAllocation >= 100}
          className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Allocation
        </Button>
      </div>

      {/* Total Progress */}
      <Card className={`p-4 ${isValid ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200' : 'bg-gradient-to-br from-red-50 to-orange-50 border-red-200'}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            {isValid ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600" />
            )}
            <span className="font-semibold text-gray-700">Total Allocation</span>
          </div>
          <span className={`text-2xl font-bold ${isValid ? 'text-emerald-600' : 'text-red-600'}`}>
            {totalAllocation.toFixed(1)}%
          </span>
        </div>
        <Progress 
          value={totalAllocation} 
          className="h-3" 
          indicatorClassName={isValid ? 'bg-emerald-500' : 'bg-red-500'}
        />
      </Card>
      
      <div className="space-y-3">
        {allocationList.map((allocation, index) => {
          const project = getProject(allocation.project_id);
          const clientName = getClientName(project);
          
          return (
            <Card key={index} className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-gray-700">Allocation {index + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeAllocation(index)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-xs">Project</Label>
                    <Select
                      value={allocation.project_id}
                      onValueChange={(value) => updateAllocation(index, 'project_id', value)}
                    >
                      <SelectTrigger className="bg-white border-blue-200">
                        <SelectValue placeholder="Select project" />
                      </SelectTrigger>
                      <SelectContent>
                        {projects.map(project => {
                          const client = clients?.find(c => c.id === project.client_id);
                          return (
                            <SelectItem key={project.id} value={project.id}>
                              {project.project_name} {client ? `(${client.company_name})` : ''}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {clientName && (
                      <p className="text-xs text-gray-600">Client: {clientName}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Allocation %</Label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={allocation.allocation_percentage}
                      onChange={(e) => updateAllocation(index, 'allocation_percentage', parseFloat(e.target.value) || 0)}
                      className="bg-white border-blue-200"
                    />
                  </div>
                </div>

                {monthlySalary && allocation.allocation_percentage > 0 && (
                  <div className="pt-2 border-t border-blue-200">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Monthly Cost:</span>
                      <Badge className="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                        ${calculateCost(allocation.allocation_percentage)}
                      </Badge>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
        
        {allocationList.length === 0 && (
          <div className="text-center py-8 text-gray-400">
            <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No project allocations yet</p>
          </div>
        )}
      </div>
    </div>
  );
}