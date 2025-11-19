import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  FileText, 
  Calendar,
  DollarSign,
  Pencil,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  Building2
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
import { format, isAfter, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

const statusConfig = {
  draft: { icon: FileText, color: "text-gray-600", bg: "bg-gray-100 border-gray-200", label: "Draft" },
  sent: { icon: Clock, color: "text-blue-600", bg: "bg-blue-100 border-blue-200", label: "Sent" },
  paid: { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100 border-emerald-200", label: "Paid" },
  overdue: { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-100 border-red-200", label: "Overdue" },
  cancelled: { icon: XCircle, color: "text-gray-600", bg: "bg-gray-100 border-gray-200", label: "Cancelled" },
};

export default function Financials() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterProject, setFilterProject] = useState("all");
  const [invoiceStatus, setInvoiceStatus] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [selectedClientId, setSelectedClientId] = useState("");
  const queryClient = useQueryClient();

  const { data: invoices = [] } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => base44.entities.Invoice.list('-created_date'),
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list(),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Invoice.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['invoices']);
      setShowDialog(false);
      setEditingInvoice(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Invoice.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['invoices']);
      setShowDialog(false);
      setEditingInvoice(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Invoice.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['invoices']);
    },
  });

  useEffect(() => {
    if (invoiceStatus === 'paid') {
      setPaidAmount(invoiceAmount);
    }
  }, [invoiceStatus, invoiceAmount]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    data.amount = parseFloat(data.amount) || 0;
    data.paid_amount = parseFloat(data.paid_amount) || 0;
    
    if (data.status === 'paid') {
      data.paid_amount = data.amount;
    }

    if (!data.project_id) {
      data.project_id = null;
    }
    
    if (editingInvoice) {
      updateMutation.mutate({ id: editingInvoice.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleMarkAsPaid = async (invoice) => {
    updateMutation.mutate({
      id: invoice.id,
      data: {
        ...invoice,
        status: 'paid',
        paid_amount: invoice.amount,
        payment_date: new Date().toISOString().split('T')[0]
      }
    });
  };

  const openDialog = (invoice = null) => {
    setEditingInvoice(invoice);
    setInvoiceStatus(invoice?.status || 'draft');
    setInvoiceAmount(invoice?.amount || 0);
    setPaidAmount(invoice?.paid_amount || 0);
    setSelectedClientId(invoice?.client_id || "");
    setShowDialog(true);
  };

  const handleDelete = async (invoice) => {
    if (window.confirm(`Are you sure you want to delete invoice "${invoice.invoice_number}"?`)) {
      deleteMutation.mutate(invoice.id);
    }
  };

  const getInvoiceStatus = (invoice) => {
    if (invoice.status === 'sent' && invoice.due_date) {
      const dueDate = parseISO(invoice.due_date);
      if (isAfter(new Date(), dueDate)) {
        return 'overdue';
      }
    }
    return invoice.status;
  };

  const filteredInvoices = invoices.filter(invoice => {
    const actualStatus = getInvoiceStatus(invoice);
    const matchesSearch = 
      invoice.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getClientName(invoice.client_id)?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || actualStatus === filterStatus;
    const matchesProject = filterProject === "all" || invoice.project_id === filterProject;
    return matchesSearch && matchesStatus && matchesProject;
  });

  const getClient = (clientId) => {
    return clients.find(c => c.id === clientId);
  };

  const getClientName = (clientId) => {
    const client = getClient(clientId);
    return client?.company_name || 'Unknown Client';
  };

  const getProjectName = (projectId) => {
    const project = projects.find(p => p.id === projectId);
    return project?.project_name || '';
  };

  const totalInvoiced = filteredInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const totalPaid = filteredInvoices.reduce((sum, inv) => sum + (inv.paid_amount || 0), 0);
  const totalOutstanding = totalInvoiced - totalPaid;
  const overdueInvoices = filteredInvoices.filter(inv => getInvoiceStatus(inv) === 'overdue');

  const availableProjects = selectedClientId 
    ? projects.filter(p => p.client_id === selectedClientId)
    : [];

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Financial Management
            </h1>
            <p className="text-gray-600">Track invoices and payments</p>
          </div>
          <Button
            onClick={() => openDialog()}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Invoice
          </Button>
        </div>

        {/* Financial Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200 border p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-blue-500">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <span className="text-gray-600 text-sm font-medium">Total Invoiced</span>
            </div>
            <p className="text-gray-900 text-2xl font-bold">${totalInvoiced.toLocaleString()}</p>
          </Card>
          
          <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200 border p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-emerald-500">
                <CheckCircle2 className="w-5 h-5 text-white" />
              </div>
              <span className="text-gray-600 text-sm font-medium">Total Paid</span>
            </div>
            <p className="text-gray-900 text-2xl font-bold">${totalPaid.toLocaleString()}</p>
          </Card>
          
          <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200 border p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-amber-500">
                <Clock className="w-5 h-5 text-white" />
              </div>
              <span className="text-gray-600 text-sm font-medium">Outstanding</span>
            </div>
            <p className="text-gray-900 text-2xl font-bold">${totalOutstanding.toLocaleString()}</p>
          </Card>
          
          <Card className="bg-gradient-to-br from-red-50 to-orange-50 border-red-200 border p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-lg bg-red-500">
                <AlertTriangle className="w-5 h-5 text-white" />
              </div>
              <span className="text-gray-600 text-sm font-medium">Overdue</span>
            </div>
            <p className="text-gray-900 text-2xl font-bold">{overdueInvoices.length}</p>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
            <Input
              placeholder="Search invoices..."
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
              <SelectItem value="all">All Invoices</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterProject} onValueChange={setFilterProject}>
            <SelectTrigger className="w-full md:w-48 bg-white border-purple-200 shadow-sm">
              <SelectValue placeholder="Filter by project" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projects.map(project => (
                <SelectItem key={project.id} value={project.id}>
                  {getClientName(project.client_id)}, {project.project_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Invoice List */}
        <Card className="bg-white border-0 shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-purple-100 bg-gradient-to-r from-purple-50 to-pink-50">
                <tr>
                  <th className="text-left text-gray-700 font-semibold p-4 text-sm">Logo</th>
                  <th className="text-left text-gray-700 font-semibold p-4 text-sm">Invoice #</th>
                  <th className="text-left text-gray-700 font-semibold p-4 text-sm">Client</th>
                  <th className="text-left text-gray-700 font-semibold p-4 text-sm">Project</th>
                  <th className="text-left text-gray-700 font-semibold p-4 text-sm">Date</th>
                  <th className="text-left text-gray-700 font-semibold p-4 text-sm">Due Date</th>
                  <th className="text-right text-gray-700 font-semibold p-4 text-sm">Amount</th>
                  <th className="text-left text-gray-700 font-semibold p-4 text-sm">Status</th>
                  <th className="text-right text-gray-700 font-semibold p-4 text-sm">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((invoice) => {
                  const actualStatus = getInvoiceStatus(invoice);
                  const config = statusConfig[actualStatus];
                  const Icon = config.icon;
                  const client = getClient(invoice.client_id);
                  
                  return (
                    <tr key={invoice.id} className="border-b border-purple-50 last:border-0 hover:bg-purple-50 transition-colors">
                      <td className="p-4">
                        {client?.logo_url ? (
                          <img 
                            src={client.logo_url} 
                            alt={client.company_name} 
                            className="w-10 h-10 rounded-lg object-cover shadow"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow">
                            <Building2 className="w-5 h-5 text-white" />
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <span className="text-gray-900 font-semibold">{invoice.invoice_number}</span>
                      </td>
                      <td className="p-4">
                        <span className="text-gray-700">{getClientName(invoice.client_id)}</span>
                      </td>
                      <td className="p-4">
                        <span className="text-gray-500 text-sm">{getProjectName(invoice.project_id) || '-'}</span>
                      </td>
                      <td className="p-4">
                        <span className="text-gray-500 text-sm">
                          {format(new Date(invoice.invoice_date), "MMM d, yyyy")}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={cn(
                          "text-sm",
                          actualStatus === 'overdue' ? "text-red-600 font-semibold" : "text-gray-500"
                        )}>
                          {invoice.due_date ? format(new Date(invoice.due_date), "MMM d, yyyy") : '-'}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <span className="text-gray-900 font-bold">${invoice.amount.toLocaleString()}</span>
                      </td>
                      <td className="p-4">
                        <Select
                          value={actualStatus}
                          onValueChange={(newStatus) => {
                            const updateData = {
                              ...invoice,
                              status: newStatus
                            };
                            if (newStatus === 'paid') {
                              updateData.paid_amount = invoice.amount;
                              updateData.payment_date = new Date().toISOString().split('T')[0];
                            }
                            updateMutation.mutate({ id: invoice.id, data: updateData });
                          }}
                        >
                          <SelectTrigger className={cn("w-32 h-8", config.bg)}>
                            <SelectValue>
                              <div className="flex items-center">
                                <Icon className={cn("w-3 h-3 mr-1", config.color)} />
                                <span className={config.color}>{config.label}</span>
                              </div>
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="sent">Sent</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center gap-1 justify-end">
                          {invoice.status !== 'paid' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleMarkAsPaid(invoice)}
                              className="text-gray-400 hover:text-emerald-700 hover:bg-emerald-50"
                              title="Mark as Paid"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openDialog(invoice)}
                            className="text-gray-400 hover:text-purple-700 hover:bg-purple-50"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(invoice)}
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
            
            {filteredInvoices.length === 0 && (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-400">No invoices found</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Invoice Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-white border-0 shadow-2xl max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              {editingInvoice ? 'Edit Invoice' : 'Create New Invoice'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="invoice_number">Invoice Number *</Label>
                <Input
                  id="invoice_number"
                  name="invoice_number"
                  defaultValue={editingInvoice?.invoice_number}
                  required
                  className="border-purple-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="client_id">Client *</Label>
                <Select 
                  name="client_id" 
                  value={selectedClientId}
                  onValueChange={setSelectedClientId}
                  required
                >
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
                <Label htmlFor="project_id">Project</Label>
                <Select 
                  name="project_id" 
                  defaultValue={editingInvoice?.project_id} 
                  disabled={!selectedClientId}
                >
                  <SelectTrigger className="border-purple-200">
                    <SelectValue placeholder={selectedClientId ? "Select project (optional)" : "Select client first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {availableProjects.length > 0 ? (
                      availableProjects.map(project => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.project_name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value={null} disabled>
                        No projects available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {selectedClientId && availableProjects.length === 0 && (
                  <p className="text-xs text-gray-500">No projects found for this client</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select 
                  name="status" 
                  value={invoiceStatus}
                  onValueChange={setInvoiceStatus}
                >
                  <SelectTrigger className="border-purple-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="invoice_date">Invoice Date *</Label>
                <Input
                  id="invoice_date"
                  name="invoice_date"
                  type="date"
                  defaultValue={editingInvoice?.invoice_date}
                  required
                  className="border-purple-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="due_date">Due Date</Label>
                <Input
                  id="due_date"
                  name="due_date"
                  type="date"
                  defaultValue={editingInvoice?.due_date}
                  className="border-purple-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(parseFloat(e.target.value) || 0)}
                  required
                  className="border-purple-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paid_amount">Paid Amount</Label>
                <Input
                  id="paid_amount"
                  name="paid_amount"
                  type="number"
                  step="0.01"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
                  disabled={invoiceStatus === 'paid'}
                  className="border-purple-200"
                />
                {invoiceStatus === 'paid' && (
                  <p className="text-xs text-emerald-600">Auto-filled to match invoice amount</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="payment_date">Payment Date</Label>
                <Input
                  id="payment_date"
                  name="payment_date"
                  type="date"
                  defaultValue={editingInvoice?.payment_date}
                  className="border-purple-200"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
                {editingInvoice ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}