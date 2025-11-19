
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Building2, 
  Mail, 
  Phone,
  Pencil,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Upload,
  Star,
  Eye,
  MapPin,
  FileText,
  Trash2,
  LayoutGrid, // Added LayoutGrid icon
  List // Added List icon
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
import ContactsList from "../components/clients/ContactsList";

const statusConfig = {
  active: { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-100 border-emerald-200" },
  inactive: { icon: XCircle, color: "text-gray-600", bg: "bg-gray-100 border-gray-200" },
  prospect: { icon: AlertCircle, color: "text-amber-600", bg: "bg-amber-100 border-amber-200" },
};

export default function Clients() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [viewingClient, setViewingClient] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [logoFile, setLogoFile] = useState(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [viewMode, setViewMode] = useState("cards"); // Added viewMode state
  const queryClient = useQueryClient();

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list('-created_date'),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => base44.entities.Project.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Client.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
      setShowDialog(false);
      setEditingClient(null);
      setContacts([]);
      setLogoFile(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Client.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
      setShowDialog(false);
      setEditingClient(null);
      setContacts([]);
      setLogoFile(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Client.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['clients']);
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    data.contacts = contacts;

    if (logoFile) {
      setUploadingLogo(true);
      const { file_url } = await base44.integrations.Core.UploadFile({ file: logoFile });
      data.logo_url = file_url;
      setUploadingLogo(false);
    }
    
    if (editingClient) {
      updateMutation.mutate({ id: editingClient.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openDialog = (client = null) => {
    setEditingClient(client);
    setContacts(client?.contacts || []);
    setLogoFile(null);
    setShowDialog(true);
  };

  const openViewDialog = (client) => {
    setViewingClient(client);
    setShowViewDialog(true);
  };

  const handleDelete = async (client) => {
    if (window.confirm(`Are you sure you want to delete client "${client.company_name}"?`)) {
      deleteMutation.mutate(client.id);
    }
  };

  const filteredClients = clients.filter(client =>
    client.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.contacts?.some(c => 
      c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const getClientProjects = (clientId) => {
    return projects.filter(p => p.client_id === clientId);
  };

  const getPrimaryContact = (client) => {
    return client.contacts?.find(c => c.is_primary) || client.contacts?.[0];
  };

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Client Management
            </h1>
            <p className="text-gray-600">Manage your client relationships</p>
          </div>
          <Button
            onClick={() => openDialog()}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Client
          </Button>
        </div>

        {/* Search & View Toggle */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
            <Input
              placeholder="Search clients..."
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
              className={viewMode === "cards" ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white" : "text-gray-700 hover:bg-purple-50"}
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
              className={viewMode === "list" ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white" : "text-gray-700 hover:bg-purple-50"}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Cards View */}
        {viewMode === "cards" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClients.map((client) => {
              const config = statusConfig[client.status];
              const Icon = config.icon;
              const clientProjects = getClientProjects(client.id);
              const primaryContact = getPrimaryContact(client);
              
              return (
                <Card key={client.id} className="bg-white border-0 shadow-lg hover:shadow-xl transition-all group">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3 flex-1">
                        {client.logo_url ? (
                          <img src={client.logo_url} alt={client.company_name} className="w-14 h-14 rounded-lg object-cover shadow" />
                        ) : (
                          <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow">
                            <Building2 className="w-7 h-7 text-white" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-gray-900 font-bold truncate">{client.company_name}</h3>
                          {primaryContact && (
                            <p className="text-gray-500 text-sm truncate flex items-center gap-1">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {primaryContact.name}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openViewDialog(client)}
                          className="text-gray-400 hover:text-blue-700 hover:bg-blue-50"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDialog(client)}
                          className="text-gray-400 hover:text-purple-700 hover:bg-purple-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(client)}
                          className="text-gray-400 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      {primaryContact && (
                        <>
                          {primaryContact.email && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Mail className="w-4 h-4 text-purple-500" />
                              <span className="truncate">{primaryContact.email}</span>
                            </div>
                          )}
                          {primaryContact.phone && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                  <Phone className="w-4 h-4 text-purple-500" />
                                  <span>{primaryContact.phone}</span>
                            </div>
                          )}
                        </>
                      )}
                      {client.industry && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <span className="font-medium">Industry:</span>
                          <span>{client.industry}</span>
                        </div>
                      )}
                      {client.contacts && client.contacts.length > 1 && (
                        <div className="text-sm text-purple-600 font-medium">
                          +{client.contacts.length - 1} more contact{client.contacts.length > 2 ? 's' : ''}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-purple-100">
                      <Badge variant="outline" className={config.bg}>
                        <Icon className={`w-3 h-3 mr-1 ${config.color}`} />
                        <span className={config.color}>{client.status}</span>
                      </Badge>
                      <span className="text-gray-600 text-sm">
                        {clientProjects.length} project{clientProjects.length !== 1 ? 's' : ''}
                      </span>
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
              <table className="w-full text-sm">
                <thead className="border-b border-purple-100 bg-gradient-to-r from-purple-50 to-pink-50">
                  <tr>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Logo</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Company</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Primary Contact</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Industry</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Status</th>
                    <th className="text-left text-gray-700 font-semibold p-4 text-sm">Projects</th>
                    <th className="text-right text-gray-700 font-semibold p-4 text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClients.map((client) => {
                    const config = statusConfig[client.status];
                    const Icon = config.icon;
                    const primaryContact = getPrimaryContact(client);
                    
                    return (
                      <tr key={client.id} className="border-b border-purple-50 last:border-0 hover:bg-purple-50 transition-colors">
                        <td className="p-4">
                          {client.logo_url ? (
                            <img src={client.logo_url} alt={client.company_name} className="w-10 h-10 rounded-lg object-cover shadow" />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow">
                              <Building2 className="w-5 h-5 text-white" />
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="text-gray-900 font-semibold">{client.company_name}</span>
                        </td>
                        <td className="p-4">
                          {primaryContact && (
                            <div>
                              <p className="text-gray-900 text-sm">{primaryContact.name}</p>
                              {primaryContact.email && (
                                <p className="text-gray-500 text-xs">{primaryContact.email}</p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="text-gray-700 text-sm">{client.industry || '-'}</span>
                        </td>
                        <td className="p-4">
                          <Badge variant="outline" className={config.bg}>
                            <Icon className={`w-3 h-3 mr-1 ${config.color}`} />
                            <span className={config.color}>{client.status}</span>
                          </Badge>
                        </td>
                        <td className="p-4">
                          <span className="text-gray-600 text-sm">{getClientProjects(client.id).length}</span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center gap-1 justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openViewDialog(client)}
                              className="text-gray-400 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openDialog(client)}
                              className="text-gray-400 hover:text-purple-700 hover:bg-purple-50"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(client)}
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

        {filteredClients.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-400">No clients found</p>
          </div>
        )}
      </div>

      {/* View Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="bg-white border-0 shadow-2xl max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
              Client Details
            </DialogTitle>
          </DialogHeader>
          {viewingClient && (() => {
            const config = statusConfig[viewingClient.status];
            const StatusIcon = config.icon;
            
            return (
              <div className="space-y-6 py-4">
                {/* Header */}
                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg">
                  {viewingClient.logo_url ? (
                    <img src={viewingClient.logo_url} alt={viewingClient.company_name} className="w-16 h-16 rounded-lg object-cover shadow-lg" />
                  ) : (
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow-lg">
                      <Building2 className="w-8 h-8 text-white" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-gray-900">{viewingClient.company_name}</h3>
                    {viewingClient.industry && (
                      <p className="text-gray-600">{viewingClient.industry}</p>
                    )}
                    <Badge variant="outline" className={`mt-2 ${config.bg}`}>
                      <StatusIcon className={`w-3 h-3 mr-1 ${config.color}`} />
                      <span className={config.color}>{viewingClient.status}</span>
                    </Badge>
                  </div>
                </div>

                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-4">
                  {viewingClient.address && (
                    <div className="col-span-2 space-y-2">
                      <Label className="text-gray-500 text-sm">Address</Label>
                      <div className="flex items-start gap-2 text-gray-900">
                        <MapPin className="w-4 h-4 text-purple-500 mt-0.5" />
                        <span>{viewingClient.address}</span>
                      </div>
                    </div>
                  )}
                  <div className="col-span-2 space-y-2">
                    <Label className="text-gray-500 text-sm">Projects</Label>
                    <div className="text-gray-900 font-semibold text-lg">
                      {getClientProjects(viewingClient.id).length} Active Project{getClientProjects(viewingClient.id).length !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>

                {/* Contacts */}
                {viewingClient.contacts && viewingClient.contacts.length > 0 && (
                  <div className="space-y-3">
                    <Label className="text-lg font-bold text-gray-800">Contacts</Label>
                    <div className="space-y-3">
                      {viewingClient.contacts.map((contact, idx) => (
                        <Card key={idx} className="bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200 p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-bold text-gray-900">{contact.name}</h4>
                                {contact.is_primary && (
                                  <Badge className="bg-gradient-to-r from-amber-400 to-orange-400 text-white">
                                    <Star className="w-3 h-3 mr-1" />
                                    Primary
                                  </Badge>
                                )}
                              </div>
                              {contact.position && (
                                <p className="text-sm text-gray-600">{contact.position}</p>
                              )}
                            </div>
                          </div>
                          <div className="space-y-2">
                            {contact.email && (
                              <div className="flex items-center gap-2 text-sm text-gray-700">
                                <Mail className="w-4 h-4 text-purple-500" />
                                <span>{contact.email}</span>
                              </div>
                            )}
                            {contact.phone && (
                              <div className="flex items-center gap-2 text-sm text-gray-700">
                                <Phone className="w-4 h-4 text-purple-500" />
                                <span>{contact.phone}</span>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes */}
                {viewingClient.notes && (
                  <div className="space-y-2">
                    <Label className="text-lg font-bold text-gray-800">Notes</Label>
                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <p className="text-gray-700 whitespace-pre-wrap">{viewingClient.notes}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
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
        <DialogContent className="bg-white border-0 shadow-2xl max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              {editingClient ? 'Edit Client' : 'Add New Client'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-6 py-4">
              {/* Logo Upload */}
              <div className="space-y-2">
                <Label>Company Logo</Label>
                <div className="flex items-center gap-4">
                  {(editingClient?.logo_url || logoFile) && (
                    <img 
                      src={logoFile ? URL.createObjectURL(logoFile) : editingClient.logo_url} 
                      alt="Logo" 
                      className="w-16 h-16 rounded-lg object-cover shadow"
                    />
                  )}
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setLogoFile(e.target.files[0])}
                    className="border-purple-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="company_name">Company Name *</Label>
                  <Input
                    id="company_name"
                    name="company_name"
                    defaultValue={editingClient?.company_name}
                    required
                    className="border-purple-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    name="industry"
                    defaultValue={editingClient?.industry}
                    className="border-purple-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select name="status" defaultValue={editingClient?.status || 'prospect'}>
                    <SelectTrigger className="border-purple-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="prospect">Prospect</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    name="address"
                    defaultValue={editingClient?.address}
                    className="border-purple-200"
                  />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    name="notes"
                    defaultValue={editingClient?.notes}
                    className="border-purple-200"
                    rows={3}
                  />
                </div>
              </div>

              {/* Contacts Section */}
              <div className="pt-4 border-t border-purple-100">
                <ContactsList contacts={contacts} onChange={setContacts} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={uploadingLogo}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                {uploadingLogo ? 'Uploading...' : editingClient ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
