// AdminContacts: Full-Width Shadcn Table + Pagination + View, Toggle Read (Edit), Delete
import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSiteData } from '../../context/SiteDataContext';
import type { ContactMessage } from '../../types';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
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
import { Trash2, Eye, MailCheck, ArrowLeft, Mail } from 'lucide-react';

const AdminContacts: React.FC = () => {
  const { contacts, updateContact, deleteContact } = useSiteData();
  const [viewing, setViewing] = useState<ContactMessage | null>(null);
  const pagination = usePagination(contacts, 10);

  const openMessage = (msg: ContactMessage) => {
    setViewing(msg);
    if (!msg.isRead) {
      updateContact(msg.id, { isRead: true });
    }
  };

  return (
    <AnimatePresence mode="wait">
      {viewing ? (
        <PageTransition key="contact-detail" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setViewing(null)}>
                <ArrowLeft className="h-4 w-4" /> Back to Messages
              </Button>
              <h2 className="text-lg font-bold text-[#15253e]">{viewing.subject}</h2>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const nextRead = !viewing.isRead;
                  updateContact(viewing.id, { isRead: nextRead });
                  setViewing({ ...viewing, isRead: nextRead });
                }}
              >
                <MailCheck className="h-4 w-4" />
                {viewing.isRead ? 'Mark Unread' : 'Mark Read'}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (window.confirm('Delete this message?')) {
                    deleteContact(viewing.id);
                    setViewing(null);
                  }
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>
          <Card>
            <CardContent className="p-6 space-y-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#edf1f7]">
                <div>
                  <p className="font-bold text-[#182d4c]">{viewing.name}</p>
                  <p className="text-xs text-[#61728b]">{viewing.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={viewing.isRead ? 'secondary' : 'info'}>
                    {viewing.isRead ? 'Read' : 'Unread'}
                  </Badge>
                  <span className="text-xs text-[#61728b]">{viewing.date}</span>
                </div>
              </div>
              <p className="text-[#304969] leading-relaxed whitespace-pre-wrap">{viewing.message}</p>
            </CardContent>
          </Card>
        </PageTransition>
      ) : (
        <PageTransition key="contact-list">
          <Card>
            <CardHeader>
              <CardTitle>Contact Messages</CardTitle>
              <CardDescription>Customer inquiries submitted via the Contact page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Sender</TableHead>
                    <TableHead>Subject & Message</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-[#61728b]">
                        No contact messages yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pagination.paginatedItems.map((msg) => (
                      <TableRow key={msg.id}>
                        <TableCell>
                          <Badge variant={msg.isRead ? 'secondary' : 'info'}>
                            {msg.isRead ? 'Read' : 'Unread'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <p className="font-bold text-[#182d4c]">{msg.name}</p>
                          <p className="text-xs text-[#61728b]">{msg.email}</p>
                        </TableCell>
                        <TableCell className="max-w-md">
                          <p className="font-semibold text-[#182d4c]">{msg.subject}</p>
                          <p className="text-xs text-[#61728b] line-clamp-2 mt-0.5">{msg.message}</p>
                        </TableCell>
                        <TableCell className="text-xs text-[#61728b] whitespace-nowrap">{msg.date}</TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <ActionDropdown
                            items={[
                              { label: 'View Message', icon: Eye, onClick: () => openMessage(msg) },
                              {
                                label: msg.isRead ? 'Mark as Unread' : 'Mark as Read',
                                icon: msg.isRead ? Mail : MailCheck,
                                onClick: () => updateContact(msg.id, { isRead: !msg.isRead }),
                              },
                              {
                                label: 'Delete Message',
                                icon: Trash2,
                                destructive: true,
                                separatorBefore: true,
                                onClick: () => window.confirm('Delete this message?') && deleteContact(msg.id),
                              },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              <TablePagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                pageSize={pagination.pageSize}
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
                noun="messages"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminContacts;
