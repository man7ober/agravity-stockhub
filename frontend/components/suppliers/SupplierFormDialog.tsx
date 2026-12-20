"use client";

import { useState, useEffect } from 'react';
import { X, Check, AlertCircle } from 'lucide-react';
import { validateEmail, validatePhoneNumber } from '@/lib/validation';

interface SupplierFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  initialData?: any;
}

export function SupplierFormDialog({ isOpen, onClose, onSave, initialData }: SupplierFormDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    notes: '',
  });
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        contactPerson: initialData.contactPerson || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        address: initialData.address || '',
        notes: initialData.notes || '',
      });
    } else {
      setFormData({
        name: '', contactPerson: '', email: '', phone: '', address: '', notes: '',
      });
    }
    setEmailError(null);
    setPhoneError(null);
    setEmailTouched(false);
    setPhoneTouched(false);
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Verify email if entered
    const emailRes = validateEmail(formData.email);
    if (!emailRes.isValid) {
      setEmailTouched(true);
      setEmailError(emailRes.error || 'Invalid email address');
      setError(emailRes.error || 'Please enter a valid email address');
      return;
    }

    // Verify phone if entered
    const phoneRes = validatePhoneNumber(formData.phone);
    if (!phoneRes.isValid) {
      setPhoneTouched(true);
      setPhoneError(phoneRes.error || 'Invalid phone number');
      setError(phoneRes.error || 'Please enter a valid phone number');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await onSave({
        ...formData,
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save supplier');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'email' && emailTouched) {
      const res = validateEmail(value);
      setEmailError(res.isValid ? null : res.error || 'Invalid email');
    }
    if (name === 'phone' && phoneTouched) {
      const res = validatePhoneNumber(value);
      setPhoneError(res.isValid ? null : res.error || 'Invalid phone');
    }
  };

  const handleBlur = (field: 'email' | 'phone') => {
    if (field === 'email') {
      setEmailTouched(true);
      const res = validateEmail(formData.email);
      setEmailError(res.isValid ? null : res.error || 'Invalid email');
    } else if (field === 'phone') {
      setPhoneTouched(true);
      const res = validatePhoneNumber(formData.phone);
      setPhoneError(res.isValid ? null : res.error || 'Invalid phone');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">{initialData ? 'Edit Supplier' : 'Add New Supplier'}</h2>
          <button onClick={onClose} className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
          
          <form id="supplier-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1">Company Name *</label>
                <input required name="name" value={formData.name} onChange={handleChange} className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1">Contact Person</label>
                <input name="contactPerson" value={formData.contactPerson} onChange={handleChange} className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-stone-700">Email</label>
                  {formData.email.trim() && !emailError && emailTouched && (
                    <span className="text-[11px] text-emerald-700 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <input 
                  type="email" 
                  name="email" 
                  placeholder="supplier@company.com"
                  value={formData.email} 
                  onChange={handleChange} 
                  onBlur={() => handleBlur('email')}
                  className={`w-full bg-background border rounded-lg px-3 py-2 text-foreground placeholder-stone-400 focus:outline-none focus:ring-2 transition-colors ${
                    emailError && emailTouched 
                      ? 'border-red-500 focus:ring-red-500/20' 
                      : formData.email.trim() && emailTouched && !emailError
                      ? 'border-emerald-500 focus:ring-emerald-500/20'
                      : 'border-border focus:ring-primary/30 focus:border-primary'
                  }`} 
                />
                {emailError && emailTouched && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{emailError}</span>
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-stone-700">Phone</label>
                  {formData.phone.trim() && !phoneError && phoneTouched && (
                    <span className="text-[11px] text-emerald-700 flex items-center gap-1">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <input 
                  name="phone" 
                  type="tel"
                  placeholder="e.g. +1 555-0199"
                  value={formData.phone} 
                  onChange={handleChange} 
                  onBlur={() => handleBlur('phone')}
                  className={`w-full bg-background border rounded-lg px-3 py-2 text-foreground placeholder-stone-400 focus:outline-none focus:ring-2 transition-colors ${
                    phoneError && phoneTouched 
                      ? 'border-red-500 focus:ring-red-500/20' 
                      : formData.phone.trim() && phoneTouched && !phoneError
                      ? 'border-emerald-500 focus:ring-emerald-500/20'
                      : 'border-border focus:ring-primary/30 focus:border-primary'
                  }`} 
                />
                {phoneError && phoneTouched && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{phoneError}</span>
                  </p>
                )}
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1">Address</label>
                <input name="address" value={formData.address} onChange={handleChange} className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-stone-700 mb-1">Notes</label>
                <textarea name="notes" value={formData.notes} onChange={handleChange} className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary h-20 resize-none" />
              </div>
            </div>
          </form>
        </div>
        
        <div className="px-6 py-4 border-t border-border bg-surface-muted/50 flex justify-end gap-3 mt-auto">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-stone-700 hover:text-foreground hover:bg-surface-muted transition-colors">
            Cancel
          </button>
          <button type="submit" form="supplier-form" disabled={loading} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Supplier'}
          </button>
        </div>
      </div>
    </div>
  );
}
