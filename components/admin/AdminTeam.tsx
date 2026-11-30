// AdminTeam: Full-Width Shadcn Table + Pagination + Action Dropdown + Full-Page Form
import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSiteData } from '../../context/SiteDataContext';
import type { TeamMember } from '../../types';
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
import { Edit, Eye, Trash2, Plus, ArrowLeft, CheckCircle2 } from 'lucide-react';

const AdminTeam: React.FC = () => {
  const { teamMembers, addTeamMember, updateTeamMember, deleteTeamMember } = useSiteData();
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [viewing, setViewing] = useState<TeamMember | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [bio, setBio] = useState('');

  const pagination = usePagination(teamMembers, 10);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setRole('');
    setImageUrl('');
    setBio('');
    setView('form');
  };

  const openEdit = (m: TeamMember) => {
    setEditing(m);
    setName(m.name);
    setRole(m.role);
    setImageUrl(m.imageUrl);
    setBio(m.bio);
    setView('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateTeamMember(editing.id, { ...editing, name, role, imageUrl, bio });
    } else {
      addTeamMember({ name, role, imageUrl, bio });
    }
    setView('list');
  };

  return (
    <AnimatePresence mode="wait">
      {view === 'detail' && viewing ? (
        <PageTransition key="team-detail" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <ArrowLeft className="h-4 w-4" /> Back to Team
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
                  if (window.confirm('Delete team member?')) {
                    deleteTeamMember(viewing.id);
                    setView('list');
                  }
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>
          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row gap-5 items-start">
              <img src={viewing.imageUrl} alt={viewing.name} className="h-24 w-24 rounded-xl object-cover border shrink-0" />
              <div className="space-y-2 text-sm">
                <h3 className="text-lg font-bold text-[#182d4c]">{viewing.name}</h3>
                <p className="text-xs font-semibold text-[#D52036]">{viewing.role}</p>
                <p className="text-[#425b7b] leading-relaxed">{viewing.bio}</p>
              </div>
            </CardContent>
          </Card>
        </PageTransition>
      ) : view === 'form' ? (
        <PageTransition key="team-form" className="space-y-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setView('list')}>
              <ArrowLeft className="h-4 w-4" /> Back to Team
            </Button>
            <h2 className="text-xl font-bold text-[#15253e]">{editing ? 'Edit Team Member' : 'Add Team Member'}</h2>
          </div>
          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Full Name *</Label>
                    <Input required value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <Label>Role *</Label>
                    <Input required value={role} onChange={(e) => setRole(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>Avatar Image URL</Label>
                  <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
                </div>
                <div>
                  <Label>Bio</Label>
                  <Textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="submit" variant="destructive">
                    <CheckCircle2 className="h-4 w-4" /> Save Member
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
        <PageTransition key="team-list">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Team Members</CardTitle>
                <CardDescription>Manage leadership and engineering team profiles.</CardDescription>
              </div>
              <Button variant="destructive" size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4" /> Add Member
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.paginatedItems.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <img src={member.imageUrl} alt={member.name} className="h-10 w-10 rounded-xl object-cover border shrink-0" />
                          <span className="font-bold text-[#182d4c]">{member.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-[#425b7b]">{member.role}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <ActionDropdown
                          items={[
                            { label: 'View Member', icon: Eye, onClick: () => { setViewing(member); setView('detail'); } },
                            { label: 'Edit Member', icon: Edit, onClick: () => openEdit(member) },
                            {
                              label: 'Delete Member',
                              icon: Trash2,
                              destructive: true,
                              separatorBefore: true,
                              onClick: () => window.confirm('Delete team member?') && deleteTeamMember(member.id),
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
                noun="members"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminTeam;
