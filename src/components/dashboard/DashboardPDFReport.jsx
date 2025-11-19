import React from "react";
import { Button } from "@/components/ui/button";
import { FileDown } from "lucide-react";
import jsPDF from "jspdf";

export default function DashboardPDFReport({ 
  totalRevenue, 
  totalProfit, 
  activeProjects, 
  activeClients,
  totalInvoiced,
  totalPaid,
  totalActualCost,
  totalEstimatedCost,
  profitability,
  overdueInvoices,
  avgProjectProgress,
  staffCount,
  completionRate,
  topProjects,
  contractData,
  selectedYear,
  selectedQuarter
}) {
  const logoUrl = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6916ec3784736cd1e0aafb37/1c7b13c9d_ethos.png";

  const drawProgressBar = (pdf, x, y, width, height, percentage, color) => {
    pdf.setFillColor(240, 240, 245);
    pdf.roundedRect(x, y, width, height, 2, 2, 'F');
    
    const fillWidth = (width * percentage) / 100;
    pdf.setFillColor(...color);
    if (fillWidth > 0) {
      pdf.roundedRect(x, y, fillWidth, height, 2, 2, 'F');
    }
  };

  const generatePDF = async () => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Load logo
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = logoUrl;
    
    await new Promise((resolve) => {
      img.onload = resolve;
    });

    // ============ PAGE 1 ============
    // Header background
    pdf.setFillColor(249, 245, 255);
    pdf.rect(0, 0, pageWidth, 60, 'F');
    
    // Decorative shapes
    pdf.setFillColor(196, 181, 253, 0.3);
    pdf.circle(170, 20, 25, 'F');
    pdf.setFillColor(251, 207, 232, 0.3);
    pdf.circle(155, 45, 18, 'F');
    
    // Add logo
    pdf.addImage(img, 'PNG', 15, 15, 50, 15);
    
    // Title
    pdf.setFillColor(147, 51, 234);
    pdf.roundedRect(70, 18, 90, 20, 3, 3, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Dashboard Report', 115, 25, { align: 'center' });
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Business Intelligence Overview', 115, 32, { align: 'center' });
    
    // Period & Date badge
    const periodText = selectedYear === "all" && selectedQuarter === "all" 
      ? "All Periods" 
      : `${selectedYear === "all" ? "All Years" : selectedYear} ${selectedQuarter === "all" ? "" : `Q${selectedQuarter}`}`;
    
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(pageWidth - 55, 15, 45, 10, 2, 2, 'F');
    pdf.setTextColor(147, 51, 234);
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.text(periodText, pageWidth - 32.5, 21, { align: 'center' });
    
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(pageWidth - 55, 28, 45, 10, 2, 2, 'F');
    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(7);
    pdf.text(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), pageWidth - 32.5, 34, { align: 'center' });

    let yPos = 70;

    // KPI Cards
    const kpis = [
      { label: 'Total Revenue', value: `$${totalRevenue.toLocaleString()}`, color: [147, 51, 234], bg: [237, 233, 254], icon: '💰' },
      { label: 'Total Profit', value: `$${totalProfit.toLocaleString()}`, color: [16, 185, 129], bg: [209, 250, 229], icon: '📈' },
      { label: 'Active Projects', value: activeProjects.toString(), color: [59, 130, 246], bg: [219, 234, 254], icon: '📊' },
      { label: 'Active Clients', value: activeClients.toString(), color: [249, 115, 22], bg: [254, 243, 199], icon: '👥' }
    ];

    kpis.forEach((kpi, idx) => {
      const xPos = 15 + (idx % 2) * 95;
      const yPosCard = yPos + Math.floor(idx / 2) * 32;
      
      pdf.setFillColor(...kpi.bg);
      pdf.roundedRect(xPos, yPosCard, 85, 28, 4, 4, 'F');
      
      pdf.setFillColor(...kpi.color);
      pdf.roundedRect(xPos, yPosCard, 4, 28, 2, 2, 'F');
      
      pdf.setFillColor(255, 255, 255);
      pdf.circle(xPos + 15, yPosCard + 9, 5, 'F');
      pdf.setFontSize(12);
      pdf.text(kpi.icon, xPos + 12, yPosCard + 11);
      
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text(kpi.label, xPos + 23, yPosCard + 9);
      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(...kpi.color);
      pdf.text(kpi.value, xPos + 23, yPosCard + 22);
    });

    yPos += 75;

    // Financial Overview
    pdf.setFillColor(245, 247, 250);
    pdf.roundedRect(12, yPos, pageWidth - 24, 55, 3, 3, 'F');
    
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(30, 41, 59);
    pdf.text('💼 Financial Overview', 18, yPos + 10);

    yPos += 18;

    const financials = [
      { label: 'Total Invoiced', value: totalInvoiced, max: totalInvoiced, color: [147, 51, 234] },
      { label: 'Total Paid', value: totalPaid, max: totalInvoiced, color: [16, 185, 129] },
      { label: 'Outstanding', value: totalInvoiced - totalPaid, max: totalInvoiced, color: [245, 158, 11] }
    ];

    financials.forEach((item, idx) => {
      const yPosItem = yPos + idx * 12;
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 116, 139);
      pdf.text(item.label, 18, yPosItem);
      
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(30, 41, 59);
      pdf.text(`$${item.value.toLocaleString()}`, 55, yPosItem);
      
      const percentage = item.max > 0 ? (item.value / item.max) * 100 : 0;
      drawProgressBar(pdf, 95, yPosItem - 3, 90, 4, percentage, item.color);
    });

    yPos += 50;

    // Stats Grid
    pdf.setFillColor(254, 249, 195);
    pdf.roundedRect(12, yPos, 90, 45, 3, 3, 'F');
    pdf.setFillColor(254, 226, 226);
    pdf.roundedRect(107, yPos, 90, 45, 3, 3, 'F');

    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(161, 98, 7);
    pdf.text('🎯 Project Metrics', 18, yPos + 10);
    
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(120, 113, 108);
    pdf.text('Average Progress', 18, yPos + 20);
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(161, 98, 7);
    pdf.text(`${avgProjectProgress.toFixed(0)}%`, 18, yPos + 32);
    
    drawProgressBar(pdf, 18, yPos + 36, 70, 5, avgProjectProgress, [234, 179, 8]);
    
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(120, 113, 108);
    pdf.text(`Completion: ${completionRate}%`, 50, yPos + 20);

    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(185, 28, 28);
    pdf.text('👥 Team & Alerts', 113, yPos + 10);
    
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(120, 113, 108);
    pdf.text('Team Members', 113, yPos + 20);
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(185, 28, 28);
    pdf.text(staffCount.toString(), 113, yPos + 32);
    
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(120, 113, 108);
    pdf.text(`⚠️ Overdue: ${overdueInvoices}`, 145, yPos + 32);

    // Footer Page 1
    pdf.setFillColor(249, 245, 255);
    pdf.rect(0, pageHeight - 15, pageWidth, 15, 'F');
    pdf.setFontSize(7);
    pdf.setTextColor(147, 51, 234);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Page 1 of 2', pageWidth / 2, pageHeight - 8, { align: 'center' });
    pdf.text('Generated by Ethos Integrated Solutions 💼', pageWidth - 15, pageHeight - 8, { align: 'right' });
    pdf.text(`© ${new Date().getFullYear()}`, 15, pageHeight - 8);

    // ============ PAGE 2 ============
    pdf.addPage();
    
    // Header Page 2
    pdf.setFillColor(249, 245, 255);
    pdf.rect(0, 0, pageWidth, 40, 'F');
    
    pdf.addImage(img, 'PNG', 15, 12, 40, 12);
    
    pdf.setTextColor(147, 51, 234);
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Performance Analysis', 60, 22);

    yPos = 50;

    // Contract Distribution
    if (contractData && Object.keys(contractData).length > 0) {
      pdf.setFillColor(240, 249, 255);
      pdf.roundedRect(12, yPos, pageWidth - 24, 50, 3, 3, 'F');
      
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(30, 41, 59);
      pdf.text('👔 Staff Distribution', 18, yPos + 10);

      const total = Object.values(contractData).reduce((sum, val) => sum + val, 0);
      const colors = {
        permanent: [59, 130, 246],
        outsourced: [168, 85, 247],
        temp: [245, 158, 11]
      };

      const chartX = 35;
      const chartY = yPos + 30;
      const radius = 15;
      let startAngle = 0;

      Object.entries(contractData).forEach(([type, count]) => {
        const percentage = (count / total) * 100;
        const angle = (percentage / 100) * 360;
        const startRad = (startAngle * Math.PI) / 180;
        const endRad = ((startAngle + angle) * Math.PI) / 180;
        
        pdf.setFillColor(...colors[type]);
        const steps = Math.max(10, Math.ceil(angle / 10));
        
        for (let i = 0; i < steps; i++) {
          const a1 = startRad + (endRad - startRad) * (i / steps);
          const a2 = startRad + (endRad - startRad) * ((i + 1) / steps);
          
          pdf.triangle(
            chartX, chartY,
            chartX + radius * Math.cos(a1), chartY + radius * Math.sin(a1),
            chartX + radius * Math.cos(a2), chartY + radius * Math.sin(a2),
            'FD'
          );
        }
        
        startAngle += angle;
      });

      let legendY = yPos + 20;
      Object.entries(contractData).forEach(([type, count]) => {
        const legendX = 70;
        pdf.setFillColor(...colors[type]);
        pdf.roundedRect(legendX, legendY - 3, 8, 4, 1, 1, 'F');
        
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(71, 85, 105);
        pdf.text(`${type.charAt(0).toUpperCase() + type.slice(1)}: ${count} (${((count/total)*100).toFixed(0)}%)`, legendX + 10, legendY);
        
        legendY += 7;
      });

      yPos += 60;
    }

    // Top Projects
    if (topProjects && topProjects.length > 0) {
      pdf.setFillColor(236, 254, 255);
      pdf.roundedRect(12, yPos, pageWidth - 24, 15, 3, 3, 'F');
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(30, 41, 59);
      pdf.text('🏆 Top Performing Projects', 18, yPos + 10);
      yPos += 20;

      topProjects.slice(0, 5).forEach((project, idx) => {
        const bgColors = [
          [243, 232, 255],
          [224, 242, 254],
          [254, 249, 195],
          [254, 226, 226],
          [209, 250, 229]
        ];
        
        pdf.setFillColor(...bgColors[idx % 5]);
        pdf.roundedRect(15, yPos, pageWidth - 30, 18, 3, 3, 'F');
        
        pdf.setFillColor(147, 51, 234);
        pdf.circle(23, yPos + 9, 5, 'F');
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.text((idx + 1).toString(), 23, yPos + 11, { align: 'center' });
        
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10);
        pdf.setTextColor(30, 41, 59);
        pdf.text(project.project_name.substring(0, 35), 32, yPos + 8);
        
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(100, 116, 139);
        pdf.text(`Profit: $${project.profit.toLocaleString()}`, 32, yPos + 14);
        
        const marginColor = project.profitMargin > 20 ? [16, 185, 129] : project.profitMargin > 10 ? [245, 158, 11] : [239, 68, 68];
        pdf.setFillColor(...marginColor);
        pdf.roundedRect(pageWidth - 35, yPos + 5, 20, 8, 2, 2, 'F');
        pdf.setTextColor(255, 255, 255);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9);
        pdf.text(`${project.profitMargin.toFixed(1)}%`, pageWidth - 25, yPos + 11, { align: 'center' });
        
        yPos += 22;
      });
    }

    // Footer Page 2
    pdf.setFillColor(249, 245, 255);
    pdf.rect(0, pageHeight - 15, pageWidth, 15, 'F');
    pdf.setFontSize(7);
    pdf.setTextColor(147, 51, 234);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Page 2 of 2', pageWidth / 2, pageHeight - 8, { align: 'center' });
    pdf.text('Generated by Ethos Integrated Solutions 💼', pageWidth - 15, pageHeight - 8, { align: 'right' });
    pdf.text(`© ${new Date().getFullYear()}`, 15, pageHeight - 8);

    pdf.save(`Ethos_Dashboard_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <Button
      onClick={generatePDF}
      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg"
    >
      <FileDown className="w-4 h-4 mr-2" />
      Download PDF Report
    </Button>
  );
}