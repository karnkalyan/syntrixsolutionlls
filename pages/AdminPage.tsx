// Full-Width Glass + Navy SaaS Admin Shell (UI Reference: crm-zentech)
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  FileText,
  Package,
  Layers,
  Star,
  UserCircle,
  Building2,
  MessageSquare,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import AdminDashboard from '../components/admin/AdminDashboard';
import AdminOrders from '../components/admin/AdminOrders';
import AdminServices from '../components/admin/AdminServices';
import AdminCustomers from '../components/admin/AdminCustomers';
import AdminInvoices from '../components/admin/AdminInvoices';
import AdminSettings from '../components/admin/AdminSettings';
import AdminPortfolio from '../components/admin/AdminPortfolio';
import AdminPackages from '../components/admin/AdminPackages';
import AdminTeam from '../components/admin/AdminTeam';
import AdminClients from '../components/admin/AdminClients';
import AdminContacts from '../components/admin/AdminContacts';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';

export type AdminSection =
  | 'Dashboard'
  | 'Orders'
  | 'Customers'
  | 'Invoices'
  | 'Packages'
  | 'Services'
  | 'Portfolio'
  | 'Team'
  | 'Clients'
  | 'Contacts'
  | 'Settings';

interface NavGroup {
  label: string;
  items: { name: AdminSection; icon: React.ElementType }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ name: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Commerce',
    items: [
      { name: 'Orders', icon: ShoppingBag },
      { name: 'Customers', icon: Users },
      { name: 'Invoices', icon: FileText },
      { name: 'Packages', icon: Package },
    ],
  },
  {
    label: 'Website Content',
    items: [
      { name: 'Services', icon: Layers },
      { name: 'Portfolio', icon: Star },
      { name: 'Team', icon: UserCircle },
      { name: 'Clients', icon: Building2 },
      { name: 'Contacts', icon: MessageSquare },
    ],
  },
  {
    label: 'System',
    items: [{ name: 'Settings', icon: Settings }],
  },
];

const AdminPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState<AdminSection>('Dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();

  const handleSelectSection = (section: AdminSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'Dashboard': return <AdminDashboard onNavigate={handleSelectSection} />;
      case 'Orders': return <AdminOrders />;
      case 'Customers': return <AdminCustomers />;
      case 'Invoices': return <AdminInvoices />;
      case 'Packages': return <AdminPackages />;
      case 'Services': return <AdminServices />;
      case 'Portfolio': return <AdminPortfolio />;
      case 'Team': return <AdminTeam />;
      case 'Clients': return <AdminClients />;
      case 'Contacts': return <AdminContacts />;
      case 'Settings': return <AdminSettings />;
      default: return <AdminDashboard onNavigate={handleSelectSection} />;
    }
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#102243] text-[#b9c8e2]">
      {/* Brand */}
      <div className="h-[66px] flex items-center justify-between px-5 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="Syntrix Solutions LLC"
            className="h-8 w-auto object-contain bg-white px-2.5 py-1 rounded-lg shadow-xs"
          />
        </div>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#98acd0] hover:text-white hover:bg-[#1b345f]"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto dark-scrollbar px-3.5 py-5 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#98acd0]">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = activeSection === item.name;
                return (
                  <button
                    key={item.name}
                    onClick={() => handleSelectSection(item.name)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2.5 rounded-[10px] text-[13.5px] font-semibold transition-all relative group cursor-pointer',
                      isActive
                        ? 'bg-[#203e71] text-white border border-[#638aca]/35 shadow-[inset_3px_0_#f37e35]'
                        : 'text-[#b9c8e2] hover:bg-[#1b345f] hover:text-white border border-transparent'
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <item.icon
                        className={cn(
                          'h-4 w-4 transition-colors',
                          isActive ? 'text-[#ffab75]' : 'text-[#8ea6d0] group-hover:text-white'
                        )}
                      />
                      <span>{item.name}</span>
                    </span>
                    {isActive && <ChevronRight className="h-3.5 w-3.5 text-[#9eb7e5]" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer User & Actions */}
      <div className="p-3.5 border-t border-white/10 space-y-1 shrink-0">
        <div className="flex items-center gap-2.5 px-2.5 py-2 mb-1.5 rounded-xl bg-[#162d57]">
          <div className="h-9 w-9 rounded-[10px] bg-[#f37e35] text-[#102243] flex items-center justify-center font-extrabold text-xs shrink-0">
            {(user?.name || 'A').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{user?.name || 'Administrator'}</p>
            <p className="text-[11px] text-[#a7b8d6] truncate">{user?.email}</p>
          </div>
        </div>
        <a
          href="/#/"
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-[#b9c8e2] hover:bg-[#1b345f] hover:text-white transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
          <span>Visit Storefront</span>
        </a>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-[#b9c8e2] hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen font-sans overflow-hidden bg-[#f0f5fc]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[244px] shrink-0 shadow-lg z-20 no-print">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              className="fixed inset-0 bg-[#0b1322]/60 backdrop-blur-xs z-40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 w-[264px] z-50 lg:hidden shadow-2xl"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Full-Width Glass Workspace */}
      <div
        className="flex-1 flex flex-col min-w-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 45% 330px at 17% 2%, rgba(120, 170, 250, 0.16), transparent), radial-gradient(ellipse 48% 370px at 98% 7%, rgba(255, 154, 68, 0.15), transparent), #f0f5fc',
        }}
      >
        {/* Frosted Sticky Topbar */}
        <header className="h-[66px] bg-white/75 backdrop-blur-xl border-b border-white/90 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-[#425b7b] hover:bg-[#eaf1fd]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-[#61728b]">
                <span>Syntrix Admin</span>
                <ChevronRight className="h-3 w-3 text-[#8998ae]" />
                <strong className="text-[#203455] font-bold">{activeSection}</strong>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-[#15253e] tracking-tight truncate">
                {activeSection}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="/#/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#274872] bg-white border border-[#dfe7f3] hover:bg-[#edf3ff] transition-colors shadow-2xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>View Site</span>
            </a>
            <button
              onClick={() => handleSelectSection('Settings')}
              className="p-2 rounded-xl text-[#42618d] bg-white/80 border border-[#dfe7f3] hover:bg-[#edf3ff] transition-colors cursor-pointer"
              title="Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Full-Width Scrollable Main Content (No narrow container cap) */}
        <main className="flex-1 overflow-y-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
          <div className="w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                {renderSection()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminPage;
