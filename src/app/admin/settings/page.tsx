"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ImageUploadInput } from "@/components/admin/ImageUploadInput";
import { Save, Loader2, Check, AlertCircle, Plus, Trash2 } from "lucide-react";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) setSettings(data.settings);
      })
      .catch(() => setFeedback({ type: "error", text: "Failed to load settings" }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    try {
      setSaving(true);
      setFeedback(null);

      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (!res.ok) throw new Error("Failed to save settings");

      const data = await res.json();
      setSettings(data.settings);
      setFeedback({ type: "success", text: "Site settings updated successfully!" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to update settings" });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="flex-1 py-20 flex justify-center text-gray-400">
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  return (
    <div className="flex-1 pb-16">
      <AdminHeader
        title="Site & Homepage Settings"
        description="Configure site-wide branding, hero headlines, Why Rupa points, contact numbers and social profiles."
      />

      <div className="max-w-5xl mx-auto px-8 pt-8 space-y-8">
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

        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-6 py-2.5 rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Saving...
              </>
            ) : (
              <>
                <Save size={16} /> Save All Settings
              </>
            )}
          </button>
        </div>

        {/* 1. Branding & Logo */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            Branding & Logos
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Brand Name</label>
              <input
                type="text"
                value={settings.brandName || ""}
                onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <ImageUploadInput
                label="Header & Footer Logo Image"
                value={settings.logoImage}
                onChange={(url) => setSettings({ ...settings, logoImage: url })}
                description="Logo shown beside RUPA FEEDS in the navigation bar and footer."
              />
            </div>
          </div>
        </div>

        {/* 2. Contact & Headquarters */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            Contact Information & Address
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Primary Phone</label>
              <input
                type="text"
                value={settings.phone1 || ""}
                onChange={(e) => setSettings({ ...settings, phone1: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Secondary Phone</label>
              <input
                type="text"
                value={settings.phone2 || ""}
                onChange={(e) => setSettings({ ...settings, phone2: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Primary Email</label>
              <input
                type="email"
                value={settings.email1 || ""}
                onChange={(e) => setSettings({ ...settings, email1: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Support Email</label>
              <input
                type="email"
                value={settings.email2 || ""}
                onChange={(e) => setSettings({ ...settings, email2: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Floating WhatsApp Number</label>
              <input
                type="text"
                value={settings.whatsapp || ""}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Head Office Address</label>
              <input
                type="text"
                value={settings.address || ""}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* 3. Homepage Hero Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            Homepage Hero Section
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Hero Eyebrow</label>
              <input
                type="text"
                value={settings.heroEyebrow || ""}
                onChange={(e) => setSettings({ ...settings, heroEyebrow: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Hero Scroll Hint</label>
              <input
                type="text"
                value={settings.heroScrollHint || ""}
                onChange={(e) => setSettings({ ...settings, heroScrollHint: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Hero Headline Title</label>
              <input
                type="text"
                value={settings.heroTitle || ""}
                onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Hero Body Text</label>
              <textarea
                rows={2}
                value={settings.heroBody || ""}
                onChange={(e) => setSettings({ ...settings, heroBody: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* 4. Why Rupa Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            Why Rupa Section
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Section Eyebrow</label>
              <input
                type="text"
                value={settings.whyEyebrow || ""}
                onChange={(e) => setSettings({ ...settings, whyEyebrow: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Section Title</label>
              <input
                type="text"
                value={settings.whyTitle || ""}
                onChange={(e) => setSettings({ ...settings, whyTitle: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="space-y-4 pt-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-gray-700">Feature Points</label>
              <button
                type="button"
                onClick={() => {
                  const current = Array.isArray(settings.whyPoints) ? settings.whyPoints : [];
                  setSettings({
                    ...settings,
                    whyPoints: [...current, { title: "New Point", body: "Description here" }],
                  });
                }}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
              >
                <Plus size={14} /> Add Point
              </button>
            </div>

            {(Array.isArray(settings.whyPoints) ? settings.whyPoints : []).map(
              (p: { title: string; body: string }, idx: number) => (
                <div key={idx} className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      placeholder="Point Title"
                      value={p.title}
                      onChange={(e) => {
                        const updated = [...settings.whyPoints];
                        updated[idx] = { ...updated[idx], title: e.target.value };
                        setSettings({ ...settings, whyPoints: updated });
                      }}
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = settings.whyPoints.filter((_: any, i: number) => i !== idx);
                        setSettings({ ...settings, whyPoints: updated });
                      }}
                      className="text-gray-400 hover:text-red-600 p-1.5"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Point Description"
                    value={p.body}
                    onChange={(e) => {
                      const updated = [...settings.whyPoints];
                      updated[idx] = { ...updated[idx], body: e.target.value };
                      setSettings({ ...settings, whyPoints: updated });
                    }}
                    className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
                  />
                </div>
              )
            )}
          </div>
        </div>

        {/* 5. Final CTA & Footer */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            Bottom Call-to-Action & Footer
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">CTA Headline Title</label>
              <input
                type="text"
                value={settings.finalCtaTitle || ""}
                onChange={(e) => setSettings({ ...settings, finalCtaTitle: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">CTA Body Copy</label>
              <textarea
                rows={2}
                value={settings.finalCtaBody || ""}
                onChange={(e) => setSettings({ ...settings, finalCtaBody: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Footer Copyright Note</label>
              <input
                type="text"
                value={settings.footerNote || ""}
                onChange={(e) => setSettings({ ...settings, footerNote: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex justify-end pt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-8 py-3 rounded-xl shadow-lg shadow-blue-500/30 transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Saving Changes...
              </>
            ) : (
              <>
                <Save size={16} /> Save All Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
