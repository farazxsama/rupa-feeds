"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Plus, Edit2, Trash2, MapPin, Phone, Mail, Check, AlertCircle, Loader2, Save, X } from "lucide-react";

export default function AdminBranchesPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBranch, setEditingBranch] = useState<any | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchBranches = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/branches");
      const data = await res.json();
      setBranches(data.branches || []);
    } catch {
      setFeedback({ type: "error", text: "Failed to load branches" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const handleStartNew = () => {
    setEditingBranch({
      name: "",
      address: "",
      phone: "94404 31234",
      email: "Rupafeed@gmail.com",
      mapSrc: "",
      order: branches.length,
      isActive: true,
    });
    setIsNew(true);
  };

  const handleSave = async () => {
    if (!editingBranch) return;
    try {
      setSaving(true);
      setFeedback(null);

      const url = isNew ? "/api/admin/branches" : `/api/admin/branches/${editingBranch.id}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingBranch),
      });

      if (!res.ok) throw new Error("Failed to save branch");

      await fetchBranches();
      setEditingBranch(null);
      setIsNew(false);
      setFeedback({ type: "success", text: isNew ? "Branch added successfully!" : "Branch updated successfully!" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to save branch" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete branch "${name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/branches/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete branch");
      setBranches((prev) => prev.filter((b) => b.id !== id));
      setFeedback({ type: "success", text: "Branch removed" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to delete" });
    }
  };

  return (
    <div className="flex-1 pb-16">
      <AdminHeader
        title="Branches & Locations"
        description="Manage company branch addresses, direct contact numbers and Google Maps embeds."
      />

      <div className="max-w-6xl mx-auto px-8 pt-8 space-y-6">
        {feedback && (
          <div
            className={`p-4 rounded-xl text-sm flex items-center gap-2 border ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            {feedback.type === "success" ? <Check size={16} /> : <AlertCircle size={16} />}
            {feedback.text}
          </div>
        )}

        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-700">All Locations ({branches.length})</p>
          <button
            onClick={handleStartNew}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-md transition cursor-pointer"
          >
            <Plus size={15} /> Add New Branch
          </button>
        </div>

        {/* Modal / Inline Editor */}
        {editingBranch && (
          <div className="bg-white rounded-2xl border border-blue-200 shadow-lg p-6 sm:p-8 space-y-6 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="font-bold text-lg text-gray-900">
                {isNew ? "Add New Branch" : `Edit Branch: ${editingBranch.name}`}
              </h3>
              <button
                onClick={() => setEditingBranch(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Branch Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Madepalle Eluru"
                  value={editingBranch.name}
                  onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="94404 31234"
                  value={editingBranch.phone}
                  onChange={(e) => setEditingBranch({ ...editingBranch, phone: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="Rupafeed@gmail.com"
                  value={editingBranch.email}
                  onChange={(e) => setEditingBranch({ ...editingBranch, email: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Display Order</label>
                <input
                  type="number"
                  value={editingBranch.order}
                  onChange={(e) => setEditingBranch({ ...editingBranch, order: Number(e.target.value) })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Full Physical Address</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Street, locality, city, pincode..."
                  value={editingBranch.address}
                  onChange={(e) => setEditingBranch({ ...editingBranch, address: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Google Maps Embed URL (iframe src)</label>
                <input
                  type="text"
                  placeholder="https://www.google.com/maps/embed?..."
                  value={editingBranch.mapSrc}
                  onChange={(e) => setEditingBranch({ ...editingBranch, mapSrc: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !editingBranch.name}
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-6 py-2.5 rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Saving...
                  </>
                ) : (
                  <>
                    <Save size={16} /> {isNew ? "Create Branch" : "Save Branch"}
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Branches Grid */}
        {loading ? (
          <div className="py-20 flex justify-center text-gray-400">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {branches.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between hover:border-blue-300 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-base text-gray-900">{b.name}</h4>
                    <span className="text-[10px] bg-gray-100 text-gray-600 font-bold px-2 py-0.5 rounded-full">
                      #{b.order}
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 flex items-start gap-2">
                    <MapPin className="text-gray-400 flex-shrink-0 mt-0.5" size={14} />
                    <span>{b.address}</span>
                  </p>

                  <p className="text-xs text-gray-600 flex items-center gap-2">
                    <Phone className="text-gray-400 flex-shrink-0" size={14} />
                    <span>{b.phone}</span>
                  </p>

                  <p className="text-xs text-gray-600 flex items-center gap-2">
                    <Mail className="text-gray-400 flex-shrink-0" size={14} />
                    <span>{b.email}</span>
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 mt-4 border-t border-gray-100">
                  <button
                    onClick={() => {
                      setEditingBranch(b);
                      setIsNew(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-lg transition"
                  >
                    <Edit2 size={13} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(b.id, b.name)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-800 bg-red-50 px-3 py-1.5 rounded-lg transition"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
