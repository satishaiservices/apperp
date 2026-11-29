'use client';

import React, { useState, useEffect } from 'react';
import { apiRequest } from '@/lib/api-client';
import { X, Pencil, AlertCircle, Save } from 'lucide-react';

export interface EditableEmployee {
  membershipId: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  roleName: string;
}

interface EditEmployeeModalProps {
  employee: EditableEmployee | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditEmployeeModal({
  employee,
  onClose,
  onSuccess,
}: EditEmployeeModalProps) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roleName, setRoleName] = useState('SUPERVISOR');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (employee) {
      setFullName(employee.fullName || '');
      setUsername(employee.username || '');
      setPhone(employee.phone || '');
      setEmail(employee.email || '');
      setRoleName(employee.roleName || 'SUPERVISOR');
      setError(null);
    }
  }, [employee]);

  if (!employee) return null;

  const isOwner = employee.roleName === 'OWNER';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim() || !email.trim() || !phone.trim()) {
      setError('Full Name, Username, Email ID, and Contact Phone are required');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await apiRequest(`/users/${employee.membershipId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          phone: phone.trim(),
          ...(isOwner ? {} : { roleName }),
        }),
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update employee');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden text-xs">
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Pencil className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-sm tracking-tight">Edit Employee Details</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md focus:ring-1 focus:ring-[#0A5C36]"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">Username *</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-1.5 font-mono border border-slate-300 rounded-md focus:ring-1 focus:ring-[#0A5C36]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Contact Phone *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md focus:ring-1 focus:ring-[#0A5C36]"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">Email ID *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md focus:ring-1 focus:ring-[#0A5C36]"
              />
            </div>
          </div>

          {!isOwner && (
            <div>
              <label className="block text-slate-600 font-medium mb-1">Assigned Role</label>
              <select
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md focus:ring-1 focus:ring-[#0A5C36]"
              >
                <option value="SUPERVISOR">Site Supervisor (Field Reports & Attendance)</option>
                <option value="PROJECT_MANAGER">Project Manager (Site Oversight)</option>
                <option value="QC_INSPECTOR">QC Inspector (Quality & Tests)</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-[#0A5C36] hover:bg-[#084A2B] text-white font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
