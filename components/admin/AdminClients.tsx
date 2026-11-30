// AdminClients: Full-Width Shadcn Table + Pagination + Action Dropdown + Full-Page Form
import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSiteData } from '../../context/SiteDataContext';
import type { Client } from '../../types';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Label,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  ActionDropdown,
  TablePagination,
  usePagination,
  PageTransition,
} from '../ui/shadcn';
import { Edit, Eye, Trash2, Plus, ArrowLeft, CheckCircle2 } from 'lucide-react';

const AdminClients: React.FC = () => {
  const { clients, addClient, updateClient, deleteClient } = useSiteData();
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [editing, setEditing] = useState<Client | null>(null);
  const [viewing, setViewing] = useState<Client | null>(null);
  const [name, setName] = useState('');
  const [logo, setLogo] = useState('/logo.png');

  const pagination = usePagination(clients, 10);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setLogo('/logo.png');
    setView('form');
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setName(c.name);
    setLogo(c.logo);
    setView('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateClient(editing.name, { name: name.trim(), logo: logo.trim() });
    } else {
      addClient({ name: name.trim(), logo: logo.trim() });
    }
    setView('list');
  };

  return (
    <AnimatePresence mode="wait">
      {view === 'detail' && viewing ? (
        <PageTransition key="client-detail" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <ArrowLeft className="h-4 w-4" /> Back to Clients
              </Button>
              <h2 className="text-lg font-bold text-[#15253e]">{viewing.name}</h2>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => openEdit(viewing)}>
                <Edit className="h-4 w-4" /> Edit
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (window.confirm('Delete client?')) {
                    deleteClient(viewing.name);
                    setView('list');
                  }
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>
          <Card>
            <CardContent className="p-6 flex items-center gap-5">
              <img src={viewing.logo} alt={viewing.name} className="h-16 bg-[#f5f8fd] p-2 rounded-lg border" />
              <div>
                <p className="text-lg font-bold text-[#182d4c]">{viewing.name}</p>
                <p className="text-xs text-[#61728b] font-mono mt-1">{viewing.logo}</p>
              </div>
            </CardContent>
          </Card>
        </PageTransition>
      ) : view === 'form' ? (
        <PageTransition key="client-form" className="space-y-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setView('list')}>
              <ArrowLeft className="h-4 w-4" /> Back to Clients
            </Button>
            <h2 className="text-xl font-bold text-[#15253e]">{editing ? 'Edit Client' : 'Add New Client'}</h2>
          </div>
          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
                <div>
                  <Label>Client Name *</Label>
                  <Input required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <Label>Logo URL *</Label>
                  <Input required value={logo} onChange={(e) => setLogo(e.target.value)} />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" variant="destructive">
                    <CheckCircle2 className="h-4 w-4" /> Save Client
                  </Button>
                  <Button variant="outline" onClick={() => setView('list')}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </PageTransition>
      ) : (
        <PageTransition key="client-list">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Client Logos</CardTitle>
                <CardDescription>Manage partner and client logos shown on the homepage.</CardDescription>
              </div>
              <Button variant="destructive" size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4" /> Add Client
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Logo</TableHead>
                    <TableHead>Client Name</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.paginatedItems.map((client) => (
                    <TableRow key={client.name}>
                      <TableCell>
                        <img src={client.logo} alt={client.name} className="h-9 bg-[#f6f8fd] p-1 rounded-lg border border-[#e5ebf4]" />
                      </TableCell>
                      <TableCell className="font-bold text-[#182d4c]">{client.name}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <ActionDropdown
                          items={[
                            { label: 'View Client', icon: Eye, onClick: () => { setViewing(client); setView('detail'); } },
                            { label: 'Edit Client', icon: Edit, onClick: () => openEdit(client) },
                            {
                              label: 'Delete Client',
                              icon: Trash2,
                              destructive: true,
                              separatorBefore: true,
                              onClick: () => window.confirm('Delete client?') && deleteClient(client.name),
                            },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <TablePagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                pageSize={pagination.pageSize}
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
                noun="clients"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminClients;
