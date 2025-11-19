import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, UserPlus, DollarSign, Briefcase } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const activityIcons = {
  invoice: { icon: FileText, color: "text-blue-600", bg: "bg-blue-100" },
  client: { icon: UserPlus, color: "text-emerald-600", bg: "bg-emerald-100" },
  payment: { icon: DollarSign, color: "text-green-600", bg: "bg-green-100" },
  project: { icon: Briefcase, color: "text-purple-600", bg: "bg-purple-100" },
};

export default function RecentActivity({ activities }) {
  return (
    <Card className="bg-white border-0 shadow-lg">
      <CardHeader className="border-b border-purple-100">
        <CardTitle className="text-gray-800 text-lg font-bold">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {activities.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-4">No recent activity</p>
          ) : (
            activities.map((activity, index) => {
              const config = activityIcons[activity.type] || activityIcons.project;
              const Icon = config.icon;
              
              return (
                <div key={index} className="flex items-start gap-3 pb-4 border-b border-purple-100 last:border-0 last:pb-0">
                  <div className={cn("p-2 rounded-lg", config.bg)}>
                    <Icon className={cn("w-4 h-4", config.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-700 text-sm font-medium">{activity.description}</p>
                    <p className="text-gray-400 text-xs mt-1">
                      {format(new Date(activity.date), "MMM d, h:mm a")}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}