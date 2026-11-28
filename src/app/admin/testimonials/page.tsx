"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Plus, Edit2, Trash2, Star, Check, AlertCircle, Loader2, Save, X } from "lucide-react";

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchTestimonials = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/testimonials");
      const data = await res.json();
      setTestimonials(data.testimonials || []);
    } catch {
      setFeedback({ type: "error", text: "Failed to load testimonials" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const handleStartNew = () => {
    setEditingItem({
      name: "",
      role: "Fish Farmer",
      quote: "",
      stars: 5,
      order: testimonials.length,
      isActive: true,
    });
    setIsNew(true);
  };

  const handleSave = async () => {
    if (!editingItem) return;
    try {
      setSaving(true);
      setFeedback(null);

      const url = isNew ? "/api/admin/testimonials" : `/api/admin/testimonials/${editingItem.id}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingItem),
      });

      if (!res.ok) throw new Error("Failed to save testimonial");

      await fetchTestimonials();
      setEditingItem(null);
      setIsNew(false);
      setFeedback({ type: "success", text: isNew ? "Review added successfully!" : "Review updated successfully!" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to save testimonial" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete review from "${name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/testimonials/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete review");
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      setFeedback({ type: "success", text: "Review removed" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to delete" });
    }
  };

  return (
    <div className="flex-1 pb-16">
      <AdminHeader
        title="Testimonials & Reviews"
        description="Manage farmer testimonials, satisfaction ratings and featured customer quotes."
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
          <p className="text-sm font-semibold text-gray-700">Customer Reviews ({testimonials.length})</p>
          <button
            onClick={handleStartNew}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-md transition cursor-pointer"
          >
            <Plus size={15} /> Add New Review
          </button>
        </div>

        {/* Modal / Editor */}
        {editingItem && (
          <div className="bg-white rounded-2xl border border-blue-200 shadow-lg p-6 sm:p-8 space-y-6 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="font-bold text-lg text-gray-900">
                {isNew ? "Add Farmer Review" : `Edit Review: ${editingItem.name}`}
              </h3>
              <button onClick={() => setEditingItem(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Customer / Farmer Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Role / Location</label>
                <input
                  type="text"
                  placeholder="e.g. Aquaculture Farmer, Kaikalur"
                  value={editingItem.role || ""}
                  onChange={(e) => setEditingItem({ ...editingItem, role: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Rating (Stars: 1-5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={editingItem.stars}
                  onChange={(e) => setEditingItem({ ...editingItem, stars: Number(e.target.value) })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Display Order</label>
                <input
                  type="number"
                  value={editingItem.order}
                  onChange={(e) => setEditingItem({ ...editingItem, order: Number(e.target.value) })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Testimonial Quote</label>
                <textarea
                  rows={3}
                  required
                  placeholder="What does the customer say about Rupa Feeds?"
                  value={editingItem.quote}
                  onChange={(e) => setEditingItem({ ...editingItem, quote: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !editingItem.name || !editingItem.quote}
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-6 py-2.5 rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> Saving...
                  </>
                ) : (
                  <>
                    <Save size={16} /> {isNew ? "Create Review" : "Save Review"}
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Reviews Grid */}
        {loading ? (
          <div className="py-20 flex justify-center text-gray-400">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between hover:border-blue-300 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: t.stars || 5 }).map((_, i) => (
                        <Star key={i} size={15} fill="currentColor" />
                      ))}
                    </div>
                    <span className="text-[10px] bg-gray-100 text-gray-600 font-bold px-2 py-0.5 rounded-full">
                      #{t.order}
                    </span>
                  </div>

                  <p className="text-xs text-gray-700 italic leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>

                  <div className="pt-2 border-t border-gray-100">
                    <p className="text-sm font-bold text-gray-900">{t.name}</p>
                    {t.role && <p className="text-xs text-gray-500">{t.role}</p>}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 mt-4 border-t border-gray-100">
                  <button
                    onClick={() => {
                      setEditingItem(t);
                      setIsNew(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-lg transition"
                  >
                    <Edit2 size={13} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(t.id, t.name)}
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
