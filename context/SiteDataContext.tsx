// FIX: Create SiteDataContext to provide global state backed by Prisma/MySQL API.
import React, { createContext, useState, useContext, useEffect, useCallback, ReactNode } from 'react';
import {
  SERVICES,
  MOCK_INVOICES,
  MOCK_CUSTOMERS,
  TEAM_MEMBERS,
  CLIENTS,
  PORTFOLIO_ITEMS,
  PACKAGES,
  MOCK_CONTACTS,
  MOCK_RECENT_ACTIVITY,
} from '../constants';
import type {
  Service,
  Invoice,
  Customer,
  Payment,
  TeamMember,
  Client,
  PortfolioItem,
  Package,
  ContactMessage,
  RecentActivityItem,
  Order,
} from '../types';
import { apiRequest } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import {
  TrendingUp,
  Headset,
  ShoppingCart,
  Code,
  ShieldCheck,
  Cloud,
  Package as PackageIcon,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  TrendingUp,
  Headset,
  ShoppingCart,
  Code,
  ShieldCheck,
  Cloud,
  Package: PackageIcon,
};

interface SiteDataContextType {
  services: Service[];
  updateService: (id: string, updatedService: Service) => void;
  addService: (newService: Omit<Service, 'id'>) => void;
  deleteService: (id: string) => void;

  invoices: Invoice[];
  addPaymentToInvoice: (invoiceId: string, payment: Payment) => Promise<void>;
  refreshInvoices: () => Promise<void>;

  customers: Customer[];
  addCustomer: (newCustomerData: Partial<Customer>) => Promise<Customer | null>;
  updateCustomer: (id: string, updatedCustomerData: Partial<Customer>) => Promise<Customer | null>;
  deleteCustomer: (id: string) => Promise<void>;
  refreshCustomers: () => Promise<void>;

  orders: Order[];
  refreshOrders: () => Promise<void>;

  teamMembers: TeamMember[];
  updateTeamMember: (id: string, updatedMember: TeamMember) => void;
  addTeamMember: (newMember: Omit<TeamMember, 'id'>) => void;
  deleteTeamMember: (id: string) => void;

  clients: Client[];
  updateClient: (name: string, updatedClient: Client) => void;
  addClient: (newClient: Client) => void;
  deleteClient: (name: string) => void;

  portfolioItems: PortfolioItem[];
  updatePortfolioItem: (id: number, updatedItem: PortfolioItem) => void;
  addPortfolioItem: (newItem: Omit<PortfolioItem, 'id'>) => void;
  deletePortfolioItem: (id: number) => void;

  packages: Package[];
  updatePackage: (title: string, updatedPackage: Package) => Promise<void>;
  addPackage: (newPackage: Package) => Promise<void>;
  deletePackage: (title: string) => Promise<void>;
  refreshPackages: () => Promise<void>;

  contacts: ContactMessage[];
  updateContact: (id: string, updatedContact: Partial<ContactMessage>) => Promise<void>;
  deleteContact: (id: string) => Promise<void>;
  refreshContacts: () => Promise<void>;

  recentActivity: RecentActivityItem[];
}

const SiteDataContext = createContext<SiteDataContextType | undefined>(undefined);

const generateNewPortfolioId = (items: PortfolioItem[]) => {
  return items.length > 0 ? Math.max(...items.map((item) => item.id)) + 1 : 1;
};

const simpleUuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });

export const SiteDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [services, setServices] = useState<Service[]>(SERVICES);
  const [invoices, setInvoices] = useState<Invoice[]>(MOCK_INVOICES);
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>(MOCK_CONTACTS);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(TEAM_MEMBERS);
  const [clients, setClients] = useState<Client[]>(CLIENTS);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>(PORTFOLIO_ITEMS);
  const [packages, setPackages] = useState<Package[]>(PACKAGES);

  const refreshPackages = useCallback(async () => {
    try {
      const data = await apiRequest<any[]>('/packages');
      if (Array.isArray(data) && data.length > 0) {
        setPackages(
          data.map((p) => ({
            id: p.id,
            slug: p.slug,
            title: p.title,
            description: p.description,
            features: Array.isArray(p.features) ? p.features : [],
            price: p.price,
            period: p.period,
            imageUrl: p.imageUrl,
            iconName: p.iconName,
            icon: ICON_MAP[p.iconName] || PackageIcon,
            isActive: p.isActive,
          }))
        );
      }
    } catch {
      // keep default packages if API unavailable
    }
  }, []);

  const refreshCustomers = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    try {
      const data = await apiRequest<Customer[]>('/customers');
      setCustomers(data);
    } catch {
      // ignore
    }
  }, [user]);

  const refreshOrders = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    try {
      const data = await apiRequest<Order[]>('/orders');
      setOrders(data);
    } catch {
      // ignore
    }
  }, [user]);

  const refreshInvoices = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    try {
      const data = await apiRequest<Invoice[]>('/invoices');
      setInvoices(data);
    } catch {
      // ignore
    }
  }, [user]);

  const refreshContacts = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    try {
      const data = await apiRequest<ContactMessage[]>('/contacts');
      setContacts(data);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    refreshPackages();
  }, [refreshPackages]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      refreshCustomers();
      refreshOrders();
      refreshInvoices();
      refreshContacts();
    }
  }, [user, refreshCustomers, refreshOrders, refreshInvoices, refreshContacts]);

  // --- Services ---
  const addService = (newService: Omit<Service, 'id'>) => {
    setServices((prev) => [...prev, { ...newService, id: simpleUuid() }]);
  };
  const updateService = (id: string, updatedService: Service) => {
    setServices((prev) => prev.map((s) => (s.id === id ? updatedService : s)));
  };
  const deleteService = (id: string) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
  };

  // --- Invoices ---
  const addPaymentToInvoice = async (invoiceId: string, payment: Payment) => {
    try {
      const updated = await apiRequest<Invoice>(`/invoices/${invoiceId}/payments`, {
        method: 'POST',
        body: JSON.stringify(payment),
      });
      setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? updated : inv)));
    } catch {
      setInvoices((prevInvoices) =>
        prevInvoices.map((invoice) => {
          if (invoice.id === invoiceId) {
            const newPayments = [...(invoice.payments || []), payment];
            const totalPaid = newPayments.reduce((sum, p) => sum + p.amount, 0);
            const totalDue = invoice.items.reduce((sum, item) => sum + item.quantity * item.price, 0);
            const newStatus = totalPaid >= totalDue ? 'Paid' : invoice.status;
            return { ...invoice, payments: newPayments, status: newStatus };
          }
          return invoice;
        })
      );
    }
  };

  // --- Customers (Prisma MySQL) ---
  const addCustomer = async (newCustomerData: Partial<Customer>) => {
    const created = await apiRequest<Customer>('/customers', {
      method: 'POST',
      body: JSON.stringify(newCustomerData),
    });
    setCustomers((prev) => [created, ...prev]);
    return created;
  };
  const updateCustomer = async (id: string, updatedCustomerData: Partial<Customer>) => {
    const updated = await apiRequest<Customer>(`/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updatedCustomerData),
    });
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updated } : c)));
    return updated;
  };
  const deleteCustomer = async (id: string) => {
    await apiRequest(`/customers/${id}`, { method: 'DELETE' });
    setCustomers((prev) => prev.filter((c) => c.id !== id));
  };

  // --- Portfolio ---
  const addPortfolioItem = (newItem: Omit<PortfolioItem, 'id'>) => {
    setPortfolioItems((prev) => [...prev, { ...newItem, id: generateNewPortfolioId(prev) }]);
  };
  const updatePortfolioItem = (id: number, updatedItem: PortfolioItem) => {
    setPortfolioItems((prev) => prev.map((p) => (p.id === id ? updatedItem : p)));
  };
  const deletePortfolioItem = (id: number) => {
    setPortfolioItems((prev) => prev.filter((p) => p.id !== id));
  };

  // --- Packages (Prisma MySQL) ---
  const addPackage = async (newPackage: Package) => {
    try {
      const created = await apiRequest<any>('/packages', {
        method: 'POST',
        body: JSON.stringify({
          title: newPackage.title,
          description: newPackage.description,
          features: newPackage.features,
          price: newPackage.price,
          period: newPackage.period,
          imageUrl: newPackage.imageUrl,
          iconName: newPackage.iconName || 'Package',
          isActive: newPackage.isActive !== false,
        }),
      });
      setPackages((prev) => [
        ...prev,
        {
          ...newPackage,
          id: created.id,
          slug: created.slug,
          isActive: created.isActive,
        },
      ]);
    } catch {
      setPackages((prev) => [...prev, newPackage]);
    }
  };
  const updatePackage = async (title: string, updatedPackage: Package) => {
    const existing = packages.find((p) => p.title === title || (updatedPackage.id && p.id === updatedPackage.id));
    if (existing?.id) {
      await apiRequest(`/packages/${existing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: updatedPackage.title,
          description: updatedPackage.description,
          features: updatedPackage.features,
          price: updatedPackage.price,
          period: updatedPackage.period,
          imageUrl: updatedPackage.imageUrl,
          iconName: updatedPackage.iconName,
          isActive: updatedPackage.isActive,
        }),
      });
    }
    setPackages((prev) =>
      prev.map((p) =>
        p.title === title || (existing?.id && p.id === existing.id) ? { ...p, ...updatedPackage } : p
      )
    );
  };
  const deletePackage = async (title: string) => {
    const existing = packages.find((p) => p.title === title);
    if (existing?.id) {
      await apiRequest(`/packages/${existing.id}`, { method: 'DELETE' });
    }
    setPackages((prev) => prev.filter((p) => p.title !== title));
  };

  // --- Team ---
  const addTeamMember = (newMember: Omit<TeamMember, 'id'>) => {
    setTeamMembers((prev) => [...prev, { ...newMember, id: simpleUuid() }]);
  };
  const updateTeamMember = (id: string, updatedMember: TeamMember) => {
    setTeamMembers((prev) => prev.map((m) => (m.id === id ? updatedMember : m)));
  };
  const deleteTeamMember = (id: string) => {
    setTeamMembers((prev) => prev.filter((m) => m.id !== id));
  };

  // --- Clients ---
  const addClient = (newClient: Client) => {
    setClients((prev) => [...prev, newClient]);
  };
  const updateClient = (name: string, updatedClient: Client) => {
    setClients((prev) => prev.map((c) => (c.name === name ? updatedClient : c)));
  };
  const deleteClient = (name: string) => {
    setClients((prev) => prev.filter((c) => c.name !== name));
  };

  // --- Contacts (Prisma MySQL) ---
  const updateContact = async (id: string, updatedFields: Partial<ContactMessage>) => {
    try {
      await apiRequest(`/contacts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updatedFields),
      });
    } catch {
      // fallback
    }
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, ...updatedFields } : c)));
  };
  const deleteContact = async (id: string) => {
    try {
      await apiRequest(`/contacts/${id}`, { method: 'DELETE' });
    } catch {
      // fallback
    }
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const value: SiteDataContextType = {
    services,
    addService,
    updateService,
    deleteService,
    invoices,
    addPaymentToInvoice,
    refreshInvoices,
    customers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    refreshCustomers,
    orders,
    refreshOrders,
    teamMembers,
    addTeamMember,
    updateTeamMember,
    deleteTeamMember,
    clients,
    addClient,
    updateClient,
    deleteClient,
    portfolioItems,
    addPortfolioItem,
    updatePortfolioItem,
    deletePortfolioItem,
    packages,
    addPackage,
    updatePackage,
    deletePackage,
    refreshPackages,
    contacts,
    updateContact,
    deleteContact,
    refreshContacts,
    recentActivity: MOCK_RECENT_ACTIVITY,
  };

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
};

export const useSiteData = () => {
  const context = useContext(SiteDataContext);
  if (context === undefined) {
    throw new Error('useSiteData must be used within a SiteDataProvider');
  }
  return context;
};
