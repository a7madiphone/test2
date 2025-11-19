import React from "react";
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

const COLORS = {
  permanent: "#3b82f6",
  outsourced: "#a855f7",
  temp: "#f59e0b"
};

const CONTRACT_LABELS = {
  permanent: "Permanent",
  outsourced: "Outsourced",
  temp: "Temp"
};

export default function ContractTypeChart({ staff }) {
  const contractData = staff.reduce((acc, member) => {
    const type = member.contract_type || 'permanent';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const chartData = Object.entries(contractData).map(([type, count]) => ({
    name: CONTRACT_LABELS[type],
    value: count,
    color: COLORS[type]
  }));

  return (
    <Card className="bg-white border-0 shadow-lg p-6">
      <h3 className="text-lg font-bold text-gray-800 mb-4">Staff by Contract Type</h3>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </Card>
  );
}