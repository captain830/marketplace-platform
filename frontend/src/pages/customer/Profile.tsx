import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus, Trash2, Pencil, User } from 'lucide-react';
import { toast } from 'sonner';
import {
  getProfile,
  updateProfile,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  type Address,
} from '../../api/profile';

export default function ProfilePage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'profile' | 'addresses'>('profile');

  // ── Profile tab
  const { data: profile } = useQuery({ queryKey: ['profile'], queryFn: getProfile });
  const [form, setForm] = useState({ full_name: '', phone: '' });

  useEffect(() => {
    if (profile) {
      setForm({ full_name: profile.full_name ?? '', phone: profile.phone ?? '' });
    }
  }, [profile]);

  const saveProfileMut = useMutation({
    mutationFn: () => updateProfile(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Profile updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ── Addresses tab
  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses'],
    queryFn: getAddresses,
    enabled: tab === 'addresses',
  });

  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    full_name: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    county: '',
    postal_code: '',
    country: 'Kenya',
    is_default: false,
  });

  const createAddrMut = useMutation({
    mutationFn: () => createAddress(newAddress),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Address added');
      setNewAddress({
        label: 'Home', full_name: '', phone: '', line1: '', line2: '',
        city: '', county: '', postal_code: '', country: 'Kenya', is_default: false,
      });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateAddrMut = useMutation({
    mutationFn: (a: Address) => updateAddress(a.id, a),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Address updated');
      setEditingAddress(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteAddrMut = useMutation({
    mutationFn: (id: string) => deleteAddress(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Address deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="container py-6 max-w-4xl">
      <h1 className="text-2xl font-bold mb-6">Account</h1>

      <div className="flex gap-2 mb-6 border-b border-border">
        <button
          onClick={() => setTab('profile')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
            tab === 'profile' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
          }`}
        >
          <User size={14} className="inline mr-1" /> Profile
        </button>
        <button
          onClick={() => setTab('addresses')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
            tab === 'addresses' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
          }`}
        >
          <MapPin size={14} className="inline mr-1" /> Addresses
        </button>
      </div>

      {tab === 'profile' && (
        <div className="bg-card border border-border rounded-lg p-6 space-y-4 max-w-lg">
          <div>
            <label className="text-sm font-medium block mb-1">Email</label>
            <input
              value={profile?.email ?? ''}
              disabled
              className="w-full border border-border rounded-md px-3 py-2 bg-muted text-sm text-muted-foreground"
            />
            <p className="text-xs text-muted-foreground mt-1">Email cannot be changed here</p>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Full name</label>
            <input
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
          </div>

          <button
            onClick={() => saveProfileMut.mutate()}
            disabled={saveProfileMut.isPending}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-60"
          >
            {saveProfileMut.isPending ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      )}

      {tab === 'addresses' && (
        <div className="space-y-6">
          {addresses.length > 0 && (
            <div className="space-y-3">
              {addresses.map((a) => (
                <div key={a.id} className="bg-card border border-border rounded-lg p-4">
                  {editingAddress?.id === a.id ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          value={editingAddress.full_name}
                          onChange={(e) => setEditingAddress({ ...editingAddress, full_name: e.target.value })}
                          placeholder="Full name"
                          className="border border-border rounded-md px-3 py-2 bg-background text-sm"
                        />
                        <input
                          value={editingAddress.phone}
                          onChange={(e) => setEditingAddress({ ...editingAddress, phone: e.target.value })}
                          placeholder="Phone"
                          className="border border-border rounded-md px-3 py-2 bg-background text-sm"
                        />
                      </div>
                      <input
                        value={editingAddress.line1}
                        onChange={(e) => setEditingAddress({ ...editingAddress, line1: e.target.value })}
                        placeholder="Address line 1"
                        className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
                      />
                      <div className="grid grid-cols-3 gap-3">
                        <input
                          value={editingAddress.city}
                          onChange={(e) => setEditingAddress({ ...editingAddress, city: e.target.value })}
                          placeholder="City"
                          className="border border-border rounded-md px-3 py-2 bg-background text-sm"
                        />
                        <input
                          value={editingAddress.county ?? ''}
                          onChange={(e) => setEditingAddress({ ...editingAddress, county: e.target.value })}
                          placeholder="County"
                          className="border border-border rounded-md px-3 py-2 bg-background text-sm"
                        />
                        <input
                          value={editingAddress.postal_code ?? ''}
                          onChange={(e) => setEditingAddress({ ...editingAddress, postal_code: e.target.value })}
                          placeholder="Postal code"
                          className="border border-border rounded-md px-3 py-2 bg-background text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => updateAddrMut.mutate(editingAddress)}
                          className="bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-sm"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingAddress(null)}
                          className="border border-border px-3 py-1.5 rounded-md text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium text-sm flex items-center gap-2">
                          {a.label}
                          {a.is_default && (
                            <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {a.full_name} · {a.phone}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {a.line1}
                          {a.line2 && `, ${a.line2}`}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {a.city}{a.county && `, ${a.county}`}{a.postal_code && ` ${a.postal_code}`}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingAddress(a)} className="text-muted-foreground hover:text-primary">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => deleteAddrMut.mutate(a.id)} className="text-muted-foreground hover:text-destructive">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="bg-card border border-border rounded-lg p-4 space-y-3">
            <h2 className="font-semibold flex items-center gap-2">
              <Plus size={16} /> Add new address
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={newAddress.full_name}
                onChange={(e) => setNewAddress({ ...newAddress, full_name: e.target.value })}
                placeholder="Full name"
                className="border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
              <input
                value={newAddress.phone}
                onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                placeholder="Phone"
                className="border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
            </div>
            <input
              value={newAddress.line1}
              onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
              placeholder="Address line 1"
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
            <input
              value={newAddress.line2}
              onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })}
              placeholder="Address line 2 (optional)"
              className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                value={newAddress.city}
                onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                placeholder="City"
                className="border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
              <input
                value={newAddress.county}
                onChange={(e) => setNewAddress({ ...newAddress, county: e.target.value })}
                placeholder="County"
                className="border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
              <input
                value={newAddress.postal_code}
                onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                placeholder="Postal code"
                className="border border-border rounded-md px-3 py-2 bg-background text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={newAddress.is_default}
                onChange={(e) => setNewAddress({ ...newAddress, is_default: e.target.checked })}
              />
              Set as default
            </label>
            <button
              onClick={() => createAddrMut.mutate()}
              disabled={!newAddress.full_name || !newAddress.phone || !newAddress.line1 || !newAddress.city}
              className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-60"
            >
              {createAddrMut.isPending ? 'Adding...' : 'Add address'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}