// AdminPortfolio: Full-Width Shadcn Table + Pagination + Action Dropdown + Full-Page Form
import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSiteData } from '../../context/SiteDataContext';
import type { PortfolioItem } from '../../types';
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
  Badge,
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

const AdminPortfolio: React.FC = () => {
  const { portfolioItems, addPortfolioItem, updatePortfolioItem, deletePortfolioItem } = useSiteData();
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [editing, setEditing] = useState<PortfolioItem | null>(null);
  const [viewing, setViewing] = useState<PortfolioItem | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Web');
  const [client, setClient] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [technologies, setTechnologies] = useState('');

  const pagination = usePagination(portfolioItems, 10);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('Web');
    setClient('');
    setDate(new Date().toISOString().split('T')[0]);
    setImageUrl('');
    setDescription('');
    setTechnologies('');
    setView('form');
  };

  const openEdit = (item: PortfolioItem) => {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setClient(item.client);
    setDate(item.date);
    setImageUrl(item.imageUrl);
    setDescription(item.description);
    setTechnologies(item.technologies.join(', '));
    setView('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const techs = technologies.split(',').map((t) => t.trim()).filter(Boolean);
    if (editing) {
      updatePortfolioItem(editing.id, {
        ...editing,
        title,
        category,
        client,
        date,
        imageUrl,
        description,
        technologies: techs,
      });
    } else {
      addPortfolioItem({ title, category, client, date, imageUrl, description, technologies: techs });
    }
    setView('list');
  };

  return (
    <AnimatePresence mode="wait">
      {view === 'detail' && viewing ? (
        <PageTransition key="port-detail" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <ArrowLeft className="h-4 w-4" /> Back to Portfolio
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
                  if (window.confirm('Delete project?')) {
                    deletePortfolioItem(viewing.id);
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
              <div className="flex flex-wrap gap-2">
                <Badge variant="info">{viewing.category}</Badge>
                <Badge variant="secondary">Client: {viewing.client}</Badge>
                <Badge variant="outline">{viewing.date}</Badge>
              </div>
              <p className="text-[#425b7b] leading-relaxed">{viewing.description}</p>
              {viewing.technologies?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {viewing.technologies.map((t) => <Badge key={t} variant="secondary">{t}</Badge>)}
                </div>
              )}
              {viewing.imageUrl && <img src={viewing.imageUrl} alt={viewing.title} className="max-h-72 rounded-lg border" />}
            </CardContent>
          </Card>
        </PageTransition>
      ) : view === 'form' ? (
        <PageTransition key="port-form" className="space-y-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setView('list')}>
              <ArrowLeft className="h-4 w-4" /> Back to Portfolio
            </Button>
            <h2 className="text-xl font-bold text-[#15253e]">{editing ? 'Edit Project' : 'Add New Project'}</h2>
          </div>
          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Project Title *</Label>
                    <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
                  </div>
                  <div>
                    <Label>Category *</Label>
                    <Input required value={category} onChange={(e) => setCategory(e.target.value)} />
                  </div>
                  <div>
                    <Label>Client</Label>
                    <Input value={client} onChange={(e) => setClient(e.target.value)} />
                  </div>
                  <div>
                    <Label>Date</Label>
                    <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>Image URL *</Label>
                  <Input required value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
                </div>
                <div>
                  <Label>Technologies (comma separated)</Label>
                  <Input value={technologies} onChange={(e) => setTechnologies(e.target.value)} placeholder="React, Node.js, MySQL" />
                </div>
                <div>
                  <Label>Description *</Label>
                  <Textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" variant="destructive">
                    <CheckCircle2 className="h-4 w-4" /> Save Project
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
        <PageTransition key="port-list">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Portfolio Projects</CardTitle>
                <CardDescription>Showcase completed client case studies.</CardDescription>
              </div>
              <Button variant="destructive" size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4" /> Add Project
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.paginatedItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <img src={item.imageUrl} alt={item.title} className="h-10 w-14 rounded-lg object-cover border shrink-0" />
                          <div>
                            <p className="font-bold text-[#182d4c]">{item.title}</p>
                            <p className="text-xs text-[#61728b] line-clamp-1">{item.description}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="secondary">{item.category}</Badge></TableCell>
                      <TableCell className="text-[#425b7b]">{item.client}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <ActionDropdown
                          items={[
                            { label: 'View Project', icon: Eye, onClick: () => { setViewing(item); setView('detail'); } },
                            { label: 'Edit Project', icon: Edit, onClick: () => openEdit(item) },
                            {
                              label: 'Delete Project',
                              icon: Trash2,
                              destructive: true,
                              separatorBefore: true,
                              onClick: () => window.confirm('Delete project?') && deletePortfolioItem(item.id),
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
                noun="projects"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminPortfolio;
