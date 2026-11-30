// AdminServices: Full-Width Shadcn Table + Pagination + Action Dropdown + Full-Page Form
import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSiteData } from '../../context/SiteDataContext';
import type { Service } from '../../types';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Textarea,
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
import { Edit, Eye, Trash2, Plus, ArrowLeft, Layers, CheckCircle2 } from 'lucide-react';

const AdminServices: React.FC = () => {
  const { services, addService, updateService, deleteService } = useSiteData();
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [editing, setEditing] = useState<Service | null>(null);
  const [viewing, setViewing] = useState<Service | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [longDescription, setLongDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const pagination = usePagination(services, 10);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setDescription('');
    setLongDescription('');
    setImageUrl('');
    setView('form');
  };

  const openEdit = (service: Service) => {
    setEditing(service);
    setTitle(service.title);
    setSlug(service.slug);
    setDescription(service.description);
    setLongDescription(service.longDescription);
    setImageUrl(service.imageUrl || '');
    setView('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedSlug =
      slug.trim() ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    if (editing) {
      updateService(editing.id, {
        ...editing,
        title: title.trim(),
        slug: resolvedSlug,
        description: description.trim(),
        longDescription: longDescription.trim(),
        imageUrl: imageUrl.trim(),
      });
    } else {
      addService({
        title: title.trim(),
        slug: resolvedSlug,
        icon: Layers,
        description: description.trim(),
        longDescription: longDescription.trim(),
        imageUrl: imageUrl.trim(),
        keyFeatures: [],
      });
    }
    setView('list');
  };

  return (
    <AnimatePresence mode="wait">
      {view === 'detail' && viewing ? (
        <PageTransition key="svc-detail" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <ArrowLeft className="h-4 w-4" /> Back to Services
              </Button>
              <h2 className="text-lg font-bold text-[#15253e]">{viewing.title}</h2>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => openEdit(viewing)}>
                <Edit className="h-4 w-4" /> Edit
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (window.confirm('Delete this service?')) {
                    deleteService(viewing.id);
                    setView('list');
                  }
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>
          <Card>
            <CardContent className="p-6 space-y-4 text-sm">
              <p className="text-xs font-mono text-[#61728b]">Slug: /{viewing.slug}</p>
              <p className="font-semibold text-[#182d4c]">{viewing.description}</p>
              <p className="text-[#425b7b] leading-relaxed">{viewing.longDescription}</p>
              {viewing.imageUrl && (
                <img src={viewing.imageUrl} alt={viewing.title} className="max-h-64 rounded-lg border" />
              )}
            </CardContent>
          </Card>
        </PageTransition>
      ) : view === 'form' ? (
        <PageTransition key="svc-form" className="space-y-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setView('list')}>
              <ArrowLeft className="h-4 w-4" /> Back to Services
            </Button>
            <h2 className="text-xl font-bold text-[#15253e]">{editing ? 'Edit Service' : 'Add New Service'}</h2>
          </div>
          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Service Title *</Label>
                    <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
                  </div>
                  <div>
                    <Label>URL Slug</Label>
                    <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated" />
                  </div>
                </div>
                <div>
                  <Label>Short Description *</Label>
                  <Textarea required rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div>
                  <Label>Detailed Description</Label>
                  <Textarea rows={4} value={longDescription} onChange={(e) => setLongDescription(e.target.value)} />
                </div>
                <div>
                  <Label>Image URL</Label>
                  <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" variant="destructive">
                    <CheckCircle2 className="h-4 w-4" /> Save Service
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
        <PageTransition key="svc-list">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Services</CardTitle>
                <CardDescription>Manage services displayed on your website.</CardDescription>
              </div>
              <Button variant="destructive" size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4" /> Add Service
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.paginatedItems.map((service) => (
                    <TableRow key={service.id}>
                      <TableCell>
                        <p className="font-bold text-[#182d4c]">{service.title}</p>
                        <p className="text-xs text-[#61728b] line-clamp-1">{service.description}</p>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-[#61728b]">{service.slug}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <ActionDropdown
                          items={[
                            { label: 'View Service', icon: Eye, onClick: () => { setViewing(service); setView('detail'); } },
                            { label: 'Edit Service', icon: Edit, onClick: () => openEdit(service) },
                            {
                              label: 'Delete Service',
                              icon: Trash2,
                              destructive: true,
                              separatorBefore: true,
                              onClick: () => window.confirm('Delete this service?') && deleteService(service.id),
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
                noun="services"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminServices;
