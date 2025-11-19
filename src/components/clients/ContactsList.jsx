import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Mail, Phone, User, Star } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function ContactsList({ contacts, onChange }) {
  const [contactList, setContactList] = useState(contacts || []);

  const addContact = () => {
    const newContact = {
      name: '',
      email: '',
      phone: '',
      position: '',
      is_primary: contactList.length === 0
    };
    const updated = [...contactList, newContact];
    setContactList(updated);
    onChange(updated);
  };

  const removeContact = (index) => {
    const updated = contactList.filter((_, i) => i !== index);
    setContactList(updated);
    onChange(updated);
  };

  const updateContact = (index, field, value) => {
    const updated = [...contactList];
    updated[index] = { ...updated[index], [field]: value };
    setContactList(updated);
    onChange(updated);
  };

  const setPrimary = (index) => {
    const updated = contactList.map((contact, i) => ({
      ...contact,
      is_primary: i === index
    }));
    setContactList(updated);
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">Contacts</Label>
        <Button
          type="button"
          onClick={addContact}
          size="sm"
          className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Contact
        </Button>
      </div>
      
      <div className="space-y-3">
        {contactList.map((contact, index) => (
          <Card key={index} className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-purple-600" />
                  <span className="font-medium text-sm text-gray-700">Contact {index + 1}</span>
                  {contact.is_primary && (
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                      <Star className="w-3 h-3 mr-1" />
                      Primary
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!contact.is_primary && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setPrimary(index)}
                      className="text-xs text-purple-600 hover:text-purple-700 hover:bg-purple-100"
                    >
                      Set Primary
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeContact(index)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <Input
                  placeholder="Full Name"
                  value={contact.name}
                  onChange={(e) => updateContact(index, 'name', e.target.value)}
                  className="bg-white border-purple-200"
                />
                <Input
                  placeholder="Position"
                  value={contact.position}
                  onChange={(e) => updateContact(index, 'position', e.target.value)}
                  className="bg-white border-purple-200"
                />
                <Input
                  type="email"
                  placeholder="Email"
                  value={contact.email}
                  onChange={(e) => updateContact(index, 'email', e.target.value)}
                  className="bg-white border-purple-200"
                />
                <Input
                  placeholder="Phone"
                  value={contact.phone}
                  onChange={(e) => updateContact(index, 'phone', e.target.value)}
                  className="bg-white border-purple-200"
                />
              </div>
            </div>
          </Card>
        ))}
        
        {contactList.length === 0 && (
          <div className="text-center py-8 text-gray-400">
            <User className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No contacts added yet</p>
          </div>
        )}
      </div>
    </div>
  );
}