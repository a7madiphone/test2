import React from 'react';
import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

const colorSchemes = {
  purple: "from-purple-500 to-pink-500",
  blue: "from-blue-500 to-cyan-500",
  green: "from-emerald-500 to-teal-500",
  orange: "from-orange-500 to-amber-500"
};

export default function KPICard({ title, value, change, icon: Icon, format = "number", color = "purple" }) {
  const isPositive = change > 0;
  const isNegative = change < 0;
  const isNeutral = change === 0;

  const formattedValue = format === "currency" 
    ? `$${value.toLocaleString()}`
    : format === "percentage"
    ? `${value}%`
    : value.toLocaleString();

  return (
    <Card className="relative overflow-hidden bg-white border-0 shadow-lg hover:shadow-xl transition-all group">
      <div className={cn("absolute top-0 right-0 w-32 h-32 bg-gradient-to-br opacity-10 rounded-full blur-3xl group-hover:opacity-20 transition-all", colorSchemes[color])} />
      <div className="relative p-6">
        <div className="flex items-start justify-between mb-4">
          <div className={cn("p-3 rounded-xl bg-gradient-to-br shadow-lg", colorSchemes[color])}>
            <Icon className="w-5 h-5 text-white" />
          </div>
          {change !== undefined && (
            <div className={cn(
              "flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold",
              isPositive && "bg-emerald-100 text-emerald-700",
              isNegative && "bg-red-100 text-red-700",
              isNeutral && "bg-gray-100 text-gray-700"
            )}>
              {isPositive && <TrendingUp className="w-3 h-3" />}
              {isNegative && <TrendingDown className="w-3 h-3" />}
              {isNeutral && <Minus className="w-3 h-3" />}
              <span>{Math.abs(change)}%</span>
            </div>
          )}
        </div>
        <div>
          <p className="text-gray-500 text-sm mb-1 font-medium">{title}</p>
          <p className="text-gray-900 text-3xl font-bold">{formattedValue}</p>
        </div>
      </div>
    </Card>
  );
}