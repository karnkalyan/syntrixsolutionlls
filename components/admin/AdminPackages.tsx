// AdminPackages: Full-Width Shadcn Table + Pagination + Action Dropdown + Show on Web Toggle (No Modals)
import React, { useState, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSiteData } from '../../context/SiteDataContext';
import type { Package } from '../../types';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Textarea,
  Select,
  Label,
  Badge,
  Switch,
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
import {
  Plus,
  Edit,
  Eye,
  Trash2,
  ArrowLeft,
  Search,
  Globe,
  EyeOff,
  Package as PackageIcon,
  CheckCircle2,
  X,
} from 'lucide-react';

const ICON_OPTIONS = ['TrendingUp', 'Headset', 'ShoppingCart', 'Code', 'ShieldCheck', 'Cloud', 'Package'];

const AdminPackages: React.FC = () => {
  const { packages, addPackage, updatePackage, deletePackage } = useSiteData();
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [editingPkg, setEditingPkg] = useState<Package | null>(null);
  const [viewingPkg, setViewingPkg] = useState<Package | null>(null);
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'VISIBLE' | 'HIDDEN'>('ALL');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('299');
  const [period, setPeriod] = useState('mo');
  const [imageUrl, setImageUrl] = useState('');
  const [iconName, setIconName] = useState('Package');
  const [isActive, setIsActive] = useState(true);
  const [features, setFeatures] = useState<string[]>(['']);
  const [saving, setSaving] = useState(false);

  const filteredPackages = useMemo(() => {
    return packages.filter((p) => {
      const visible = p.isActive !== false;
      if (visibilityFilter === 'VISIBLE' && !visible) return false;
      if (visibilityFilter === 'HIDDEN' && visible) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          String(p.price).includes(q)
        );
      }
      return true;
    });
  }, [packages, search, visibilityFilter]);

  const pagination = usePagination(filteredPackages, 10);

  const openAddPage = () => {
    setEditingPkg(null);
    setTitle('');
    setDescription('');
    setPrice('299');
    setPeriod('mo');
    setImageUrl('');
    setIconName('Package');
    setIsActive(true);
    setFeatures(['']);
    setView('form');
  };

  const openEditPage = (pkg: Package) => {
    setEditingPkg(pkg);
    setTitle(pkg.title);
    setDescription(pkg.description);
    setPrice(String(pkg.price));
    setPeriod(pkg.period);
    setImageUrl(pkg.imageUrl || '');
    setIconName(pkg.iconName || 'Package');
    setIsActive(pkg.isActive !== false);
    setFeatures(pkg.features.length > 0 ? [...pkg.features] : ['']);
    setView('form');
  };

  const handleToggleWeb = async (pkg: Package, nextVal: boolean) => {
    const key = pkg.id || pkg.title;
    setTogglingId(key);
    try {
      await updatePackage(pkg.title, { ...pkg, isActive: nextVal });
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (pkg: Package) => {
    if (window.confirm(`Delete package "${pkg.title}"?`)) {
      await deletePackage(pkg.title);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanFeatures = features.map((f) => f.trim()).filter(Boolean);
      const payload: Package = {
        id: editingPkg?.id,
        slug: editingPkg?.slug,
        icon: editingPkg?.icon || PackageIcon,
        iconName,
        title: title.trim(),
        description: description.trim(),
        price: Number(price) || 0,
        period: period.trim() || 'mo',
        imageUrl: imageUrl.trim(),
        features: cleanFeatures,
        isActive,
      };
      if (editingPkg) {
        await updatePackage(editingPkg.title, payload);
      } else {
        await addPackage(payload);
      }
      setView('list');
    } finally {
      setSaving(false);
    }
  };

  const visibleCount = packages.filter((p) => p.isActive !== false).length;
  const hiddenCount = packages.length - visibleCount;

  return (
    <AnimatePresence mode="wait">
      {view === 'detail' && viewingPkg ? (
        <PageTransition key="pkg-detail" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <ArrowLeft className="h-4 w-4" /> Back to Packages
              </Button>
              <div>
                <h2 className="text-lg font-bold text-[#15253e]">{viewingPkg.title}</h2>
                <p className="text-xs text-[#61728b]">
                  ${viewingPkg.price.toLocaleString()} / {viewingPkg.period}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => openEditPage(viewingPkg)}>
                <Edit className="h-4 w-4" /> Edit Package
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={async () => {
                  await handleDelete(viewingPkg);
                  setView('list');
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Package Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p className="text-[#425b7b] leading-relaxed">{viewingPkg.description}</p>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#536b88] mb-2">
                    Included Features ({viewingPkg.features.length})
                  </h4>
                  <ul className="space-y-2">
                    {viewingPkg.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-[#182d4c]">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Storefront Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {viewingPkg.imageUrl && (
                  <img
                    src={viewingPkg.imageUrl}
                    alt={viewingPkg.title}
                    className="w-full h-40 object-cover rounded-lg border border-[#e2e9f4]"
                  />
                )}
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#f5f8fd] border border-[#e2e9f4]">
                  <span className="text-xs font-bold text-[#182d4c]">Show on Web</span>
                  <Badge variant={viewingPkg.isActive !== false ? 'success' : 'secondary'}>
                    {viewingPkg.isActive !== false ? 'Visible' : 'Hidden'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </PageTransition>
      ) : view === 'form' ? (
        <PageTransition key="pkg-form" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setView('list')}>
                <ArrowLeft className="h-4 w-4" />
                Back to Packages
              </Button>
              <div>
                <h2 className="text-xl font-bold text-[#15253e]">
                  {editingPkg ? 'Edit Package' : 'Add New Package'}
                </h2>
                <p className="text-xs text-[#61728b]">
                  Configure pricing, features, and whether this package is visible on the public website.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Package Details</CardTitle>
                <CardDescription>Basic plan information and deliverables</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Package Title *</Label>
                  <Input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Enterprise Cloud & Security Plan"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label>Price (USD) *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Billing Period *</Label>
                    <Select value={period} onChange={(e) => setPeriod(e.target.value)}>
                      <option value="mo">Monthly (/mo)</option>
                      <option value="yr">Yearly (/yr)</option>
                      <option value="one-time">One-Time</option>
                      <option value="project">Per Project</option>
                    </Select>
                  </div>
                  <div>
                    <Label>Icon</Label>
                    <Select value={iconName} onChange={(e) => setIconName(e.target.value)}>
                      {ICON_OPTIONS.map((ic) => (
                        <option key={ic} value={ic}>{ic}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Description *</Label>
                  <Textarea
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what this package offers..."
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="mb-0">Included Features</Label>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setFeatures((prev) => [...prev, ''])}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Feature
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {features.map((feat, idx) => (
                      <div key={idx} className="flex gap-2">
                        <Input
                          value={feat}
                          onChange={(e) =>
                            setFeatures((prev) => prev.map((f, i) => (i === idx ? e.target.value : f)))
                          }
                          placeholder={`Feature #${idx + 1}`}
                        />
                        {features.length > 1 && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setFeatures((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove feature"
                          >
                            <X className="h-4 w-4 text-slate-400" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Website Visibility</CardTitle>
                  <CardDescription>Control whether customers can see and order this package</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#f6f8fd] border border-[#e5ebf4]">
                    <div>
                      <p className="text-sm font-semibold text-[#182d4c]">Show on Web</p>
                      <p className="text-xs text-[#61728b]">
                        {isActive ? 'Visible on the public Packages page' : 'Hidden from public storefront'}
                      </p>
                    </div>
                    <Switch checked={isActive} onCheckedChange={setIsActive} ariaLabel="Show package on web" />
                  </div>

                  <div>
                    <Label>Cover Image URL</Label>
                    <Input
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="/72c1e0d8-7701-4a9a-a119-fab38f2cfffc.png"
                    />
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className="mt-3 w-full h-36 object-cover rounded-xl border border-[#e5ebf4]"
                      />
                    )}
                  </div>

                  <div className="pt-2 flex flex-col gap-2">
                    <Button type="submit" variant="destructive" disabled={saving} className="w-full">
                      <CheckCircle2 className="h-4 w-4" />
                      {saving ? 'Saving Package...' : editingPkg ? 'Save Changes' : 'Create Package'}
                    </Button>
                    <Button variant="outline" onClick={() => setView('list')} className="w-full">
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </form>
        </PageTransition>
      ) : (
        <PageTransition key="pkg-list" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Total Packages</p>
                  <p className="text-2xl font-extrabold text-[#15253e] mt-1 tabular-nums">{packages.length}</p>
                </div>
                <div className="p-2.5 bg-[#e8f0ff] rounded-xl text-[#275cc0]">
                  <PackageIcon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Visible on Web</p>
                  <p className="text-2xl font-extrabold text-[#08766b] mt-1 tabular-nums">{visibleCount}</p>
                </div>
                <div className="p-2.5 bg-[#e4f5f3] rounded-xl text-[#08766b]">
                  <Globe className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#61728b] uppercase">Hidden from Web</p>
                  <p className="text-2xl font-extrabold text-[#425b7b] mt-1 tabular-nums">{hiddenCount}</p>
                </div>
                <div className="p-2.5 bg-[#edf1f7] rounded-xl text-[#61728b]">
                  <EyeOff className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Packages Catalog</CardTitle>
                <CardDescription>
                  Manage all service packages in table view and toggle storefront visibility instantly.
                </CardDescription>
              </div>
              <Button variant="destructive" size="sm" onClick={openAddPage}>
                <Plus className="h-4 w-4" />
                Add Package
              </Button>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[#61728b] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Search packages by name, description, or price..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select
                  value={visibilityFilter}
                  onChange={(e) => setVisibilityFilter(e.target.value as any)}
                  className="sm:w-48"
                >
                  <option value="ALL">All Visibility</option>
                  <option value="VISIBLE">Visible on Web</option>
                  <option value="HIDDEN">Hidden from Web</option>
                </Select>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Package</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Features</TableHead>
                    <TableHead>Show on Web</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.paginatedItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-10 text-[#61728b]">
                        No packages found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pagination.paginatedItems.map((pkg) => {
                      const isVisible = pkg.isActive !== false;
                      return (
                        <TableRow key={pkg.id || pkg.title}>
                          <TableCell>
                            <div className="flex items-center gap-3 min-w-[220px]">
                              {pkg.imageUrl ? (
                                <img
                                  src={pkg.imageUrl}
                                  alt={pkg.title}
                                  className="h-11 w-14 rounded-lg object-cover border border-[#e5ebf4] shrink-0"
                                />
                              ) : (
                                <div className="h-11 w-14 rounded-lg bg-[#eaf1fd] flex items-center justify-center shrink-0">
                                  <PackageIcon className="h-5 w-5 text-[#275cc0]" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-bold text-[#182d4c] truncate">{pkg.title}</p>
                                <p className="text-xs text-[#61728b] line-clamp-1 max-w-md">{pkg.description}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="font-bold text-[#15253e] tabular-nums">${pkg.price.toLocaleString()}</span>
                            <span className="text-xs text-[#61728b]">/{pkg.period}</span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{pkg.features.length} features</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <Switch
                                checked={isVisible}
                                disabled={togglingId === (pkg.id || pkg.title)}
                                onCheckedChange={(checked) => handleToggleWeb(pkg, checked)}
                                ariaLabel={`Toggle ${pkg.title} visibility on web`}
                              />
                              <Badge variant={isVisible ? 'success' : 'secondary'}>
                                {isVisible ? 'Visible' : 'Hidden'}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <ActionDropdown
                              items={[
                                {
                                  label: 'View Details',
                                  icon: Eye,
                                  onClick: () => {
                                    setViewingPkg(pkg);
                                    setView('detail');
                                  },
                                },
                                { label: 'Edit Package', icon: Edit, onClick: () => openEditPage(pkg) },
                                {
                                  label: isVisible ? 'Hide from Web' : 'Show on Web',
                                  icon: isVisible ? EyeOff : Globe,
                                  onClick: () => handleToggleWeb(pkg, !isVisible),
                                },
                                {
                                  label: 'Delete Package',
                                  icon: Trash2,
                                  destructive: true,
                                  separatorBefore: true,
                                  onClick: () => handleDelete(pkg),
                                },
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })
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
                noun="packages"
              />
            </CardContent>
          </Card>
        </PageTransition>
      )}
    </AnimatePresence>
  );
};

export default AdminPackages;
