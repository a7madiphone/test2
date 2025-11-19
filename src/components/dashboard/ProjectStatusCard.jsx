import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Clock, AlertCircle, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

const statusConfig = {
  completed: { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100", progress: "bg-emerald-500" },
  in_progress: { icon: Clock, color: "text-blue-600", bg: "bg-blue-100", progress: "bg-blue-500" },
  on_hold: { icon: AlertCircle, color: "text-amber-600", bg: "bg-amber-100", progress: "bg-amber-500" },
  planning: { icon: Circle, color: "text-purple-600", bg: "bg-purple-100", progress: "bg-purple-500" }
};

export default function ProjectStatusCard({ projects }) {
  const statusCounts = {
    completed: projects.filter(p => p.status === 'completed').length,
    in_progress: projects.filter(p => p.status === 'in_progress').length,
    on_hold: projects.filter(p => p.status === 'on_hold').length,
    planning: projects.filter(p => p.status === 'planning').length,
  };

  return (
    <Card className="bg-white border-0 shadow-lg">
      <CardHeader className="border-b border-purple-100">
        <CardTitle className="text-gray-800 text-lg font-bold">Project Status</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {Object.entries(statusCounts).map(([status, count]) => {
            const config = statusConfig[status];
            const Icon = config.icon;
            const percentage = projects.length > 0 ? (count / projects.length) * 100 : 0;
            
            return (
              <div key={status}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={cn("p-1.5 rounded-lg", config.bg)}>
                      <Icon className={cn("w-4 h-4", config.color)} />
                    </div>
                    <span className="text-gray-700 text-sm font-medium capitalize">
                      {status.replace('_', ' ')}
                    </span>
                  </div>
                  <span className="text-gray-900 font-bold">{count}</span>
                </div>
                <Progress value={percentage} className="h-2 bg-gray-100" indicatorClassName={config.progress} />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}