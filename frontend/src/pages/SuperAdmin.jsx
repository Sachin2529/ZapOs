import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  Store, Users, Plus, Pencil,
  ToggleLeft, ToggleRight, KeyRound,
  ShieldCheck, RefreshCw, ChevronDown, ChevronRight
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const SuperAdmin = () => {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState({ total_stores: 0, total_owners: 0, total_employees: 0 });
  const [stores, setStores] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedStore, setExpandedStore] = useState(null);
  const [storeUsers, setStoreUsers] = useState({});

  // Store dialog
  const [isStoreOpen, setIsStoreOpen] = useState(false);
  const [editingStore, setEditingStore] = useState(null);
  const [storeForm, setStoreForm] = useState({ name: '', address: '', phone: '', email: '' });

  // Owner dialog
  const [isOwnerOpen, setIsOwnerOpen] = useState(false);
  const [ownerForm, setOwnerForm] = useState({ store_id: '', username: '', password: '', name: '' });

  // Reset password dialog
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetUserId, setResetUserId] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    fetchStats();
    fetchStores();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/superadmin/stats`);
      const json = await res.json();
      if (json.success) setStats(json.data);
    } catch (err) {
      console.error('Failed to fetch stats');
    }
  };

  const fetchStores = async () => {
    try {
      setIsLoading(true);
      const res = await authFetch(`${API_BASE}/api/superadmin/stores`);
      const json = await res.json();
      if (json.success) setStores(json.data);
    } catch (err) {
      toast.error('Failed to fetch stores');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStoreUsers = async (storeId) => {
    try {
      const res = await authFetch(`${API_BASE}/api/superadmin/stores/${storeId}/users`);
      const json = await res.json();
      if (json.success) setStoreUsers(prev => ({ ...prev, [storeId]: json.data }));
    } catch (err) {
      console.error('Failed to fetch store users');
    }
  };

  const toggleExpand = (storeId) => {
    if (expandedStore === storeId) {
      setExpandedStore(null);
    } else {
      setExpandedStore(storeId);
      fetchStoreUsers(storeId);
    }
  };

  const handleSaveStore = async () => {
    if (!storeForm.name) { toast.error('Store name required'); return; }
    try {
      const url = editingStore
        ? `${API_BASE}/api/superadmin/stores/${editingStore.id}`
        : `${API_BASE}/api/superadmin/stores`;
      const method = editingStore ? 'PUT' : 'POST';
      const res = await authFetch(url, { method, body: JSON.stringify(storeForm) });
      const json = await res.json();
      if (json.success) {
        toast.success(editingStore ? 'Store updated' : 'Store created');
        setIsStoreOpen(false);
        fetchStores();
        fetchStats();
      } else {
        toast.error(json.error);
      }
    } catch (err) {
      toast.error('Failed to save store');
    }
  };

  const handleCreateOwner = async () => {
    if (!ownerForm.store_id || !ownerForm.username || !ownerForm.password || !ownerForm.name) {
      toast.error('All fields required');
      return;
    }
    try {
      const res = await authFetch(`${API_BASE}/api/superadmin/owners`, {
        method: 'POST',
        body: JSON.stringify(ownerForm)
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Owner account created');
        setIsOwnerOpen(false);
        setOwnerForm({ store_id: '', username: '', password: '', name: '' });
        fetchStats();
        if (expandedStore) fetchStoreUsers(expandedStore);
      } else {
        toast.error(json.error);
      }
    } catch (err) {
      toast.error('Failed to create owner');
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword) { toast.error('Enter new password'); return; }
    try {
      const res = await authFetch(`${API_BASE}/api/superadmin/users/${resetUserId}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword })
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Password reset successfully');
        setIsResetOpen(false);
        setNewPassword('');
      } else {
        toast.error(json.error);
      }
    } catch (err) {
      toast.error('Failed to reset password');
    }
  };

  const handleToggleUser = async (userId, storeId) => {
    try {
      const res = await authFetch(`${API_BASE}/api/superadmin/users/${userId}/toggle`, {
        method: 'PATCH'
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`User ${json.data.is_active ? 'activated' : 'deactivated'}`);
        fetchStoreUsers(storeId);
      }
    } catch (err) {
      toast.error('Failed to toggle user');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary flex items-center gap-3">
            <ShieldCheck className="w-8 h-8" /> SUPER ADMIN
          </h1>
          <p className="text-muted-foreground text-sm">Manage all stores and accounts</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { fetchStores(); fetchStats(); }}>
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => {
              setIsOwnerOpen(true);
              setOwnerForm({ store_id: '', username: '', password: '', name: '' });
            }}
          >
            <Users className="w-4 h-4" /> Add Owner
          </Button>
          <Button
            className="gap-2 font-bold"
            onClick={() => {
              setEditingStore(null);
              setStoreForm({ name: '', address: '', phone: '', email: '' });
              setIsStoreOpen(true);
            }}
          >
            <Plus className="w-4 h-4" /> Add Store
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-card">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Total Stores</p>
              <p className="text-3xl font-bold mt-1">{stats.total_stores}</p>
            </div>
            <div className="p-2 bg-primary/10 rounded-lg">
              <Store className="w-5 h-5 text-primary" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Total Owners</p>
              <p className="text-3xl font-bold mt-1">{stats.total_owners}</p>
            </div>
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <ShieldCheck className="w-5 h-5 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Total Employees</p>
              <p className="text-3xl font-bold mt-1">{stats.total_employees}</p>
            </div>
            <div className="p-2 bg-green-500/10 rounded-lg">
              <Users className="w-5 h-5 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stores Table */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase tracking-widest">All Stores</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase font-bold">Store</TableHead>
                <TableHead className="text-[11px] uppercase font-bold">Contact</TableHead>
                <TableHead className="text-[11px] uppercase font-bold">Owners</TableHead>
                <TableHead className="text-[11px] uppercase font-bold">Employees</TableHead>
                <TableHead className="text-[11px] uppercase font-bold">Status</TableHead>
                <TableHead className="text-right text-[11px] uppercase font-bold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stores.map(store => (
                <>
                  <TableRow
                    key={store.id}
                    className="cursor-pointer hover:bg-secondary/40"
                    onClick={() => toggleExpand(store.id)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {expandedStore === store.id
                          ? <ChevronDown className="w-4 h-4 text-primary" />
                          : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                        <div>
                          <p className="font-bold text-sm">{store.name}</p>
                          <p className="text-[10px] text-muted-foreground">{store.address || '—'}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{store.phone || '—'}</p>
                      <p className="text-[10px] text-muted-foreground">{store.email || '—'}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{store.owner_count || 0}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{store.employee_count || 0}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={store.is_active ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'}>
                        {store.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                      <Button
                        variant="ghost" size="icon"
                        onClick={() => {
                          setEditingStore(store);
                          setStoreForm({ name: store.name, address: store.address || '', phone: store.phone || '', email: store.email || '' });
                          setIsStoreOpen(true);
                        }}
                      >
                        <Pencil className="w-4 h-4 text-primary" />
                      </Button>
                    </TableCell>
                  </TableRow>

                  {/* Expanded Users Row */}
                  {expandedStore === store.id && (
                    <TableRow key={`${store.id}-users`}>
                      <TableCell colSpan={6} className="bg-secondary/20 p-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-xs font-bold uppercase text-muted-foreground">
                              Users in {store.name}
                            </p>
                            <Button
                              size="sm" variant="outline"
                              className="h-7 text-xs gap-1"
                              onClick={() => {
                                setOwnerForm({ store_id: store.id, username: '', password: '', name: '' });
                                setIsOwnerOpen(true);
                              }}
                            >
                              <Plus className="w-3 h-3" /> Add Owner
                            </Button>
                          </div>
                          {(storeUsers[store.id] || []).length === 0 ? (
                            <p className="text-xs text-muted-foreground text-center py-4">No users yet</p>
                          ) : (
                            storeUsers[store.id].map(user => (
                              <div key={user.id} className="flex items-center justify-between bg-card rounded-lg px-3 py-2">
                                <div>
                                  <p className="text-sm font-bold">{user.name}</p>
                                  <p className="text-[10px] text-muted-foreground">@{user.username}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-[10px]">{user.role}</Badge>
                                  <Badge className={user.is_active ? 'bg-green-500/10 text-green-600 text-[10px]' : 'bg-red-500/10 text-red-600 text-[10px]'}>
                                    {user.is_active ? 'Active' : 'Inactive'}
                                  </Badge>
                                  <Button
                                    variant="ghost" size="icon" className="h-7 w-7"
                                    onClick={() => {
                                      setResetUserId(user.id);
                                      setIsResetOpen(true);
                                    }}
                                  >
                                    <KeyRound className="w-3.5 h-3.5 text-primary" />
                                  </Button>
                                  <Button
                                    variant="ghost" size="icon" className="h-7 w-7"
                                    onClick={() => handleToggleUser(user.id, store.id)}
                                  >
                                    {user.is_active
                                      ? <ToggleRight className="w-4 h-4 text-green-500" />
                                      : <ToggleLeft className="w-4 h-4 text-muted-foreground" />}
                                  </Button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))}
            </TableBody>
          </Table>
          {stores.length === 0 && (
            <div className="p-16 text-center">
              <Store className="w-12 h-12 text-muted mx-auto mb-3" />
              <p className="font-bold text-muted-foreground">No stores yet</p>
              <p className="text-xs text-muted-foreground mt-1">Click "Add Store" to create your first store</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Store Dialog */}
      <Dialog open={isStoreOpen} onOpenChange={setIsStoreOpen}>
        <DialogContent className="bg-card max-w-md">
          <DialogHeader>
            <DialogTitle>{editingStore ? 'EDIT STORE' : 'NEW STORE'}</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {editingStore ? 'Update store details.' : 'Create a new store.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Store Name *</Label>
              <Input placeholder="e.g. Baker's Delight" value={storeForm.name} onChange={e => setStoreForm({ ...storeForm, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Address</Label>
              <Input placeholder="Store address" value={storeForm.address} onChange={e => setStoreForm({ ...storeForm, address: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Phone</Label>
                <Input placeholder="Phone number" value={storeForm.phone} onChange={e => setStoreForm({ ...storeForm, phone: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Email</Label>
                <Input placeholder="Email" value={storeForm.email} onChange={e => setStoreForm({ ...storeForm, email: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStoreOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveStore}>{editingStore ? 'Update' : 'Create Store'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Owner Dialog */}
      <Dialog open={isOwnerOpen} onOpenChange={setIsOwnerOpen}>
        <DialogContent className="bg-card max-w-md">
          <DialogHeader>
            <DialogTitle>CREATE OWNER ACCOUNT</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Create a new owner account for a store.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Store *</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={ownerForm.store_id}
                onChange={e => setOwnerForm({ ...ownerForm, store_id: e.target.value })}
              >
                <option value="">Select store...</option>
                {stores.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Full Name *</Label>
              <Input placeholder="Owner's name" value={ownerForm.name} onChange={e => setOwnerForm({ ...ownerForm, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Username *</Label>
              <Input placeholder="e.g. bakery_owner" value={ownerForm.username} onChange={e => setOwnerForm({ ...ownerForm, username: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Password *</Label>
              <Input type="password" placeholder="Set password" value={ownerForm.password} onChange={e => setOwnerForm({ ...ownerForm, password: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOwnerOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateOwner}>Create Owner</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
        <DialogContent className="bg-card max-w-sm">
          <DialogHeader>
            <DialogTitle>RESET PASSWORD</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Set a new password for this user.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">New Password</Label>
              <Input
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsResetOpen(false)}>Cancel</Button>
            <Button onClick={handleResetPassword}>Reset Password</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdmin;