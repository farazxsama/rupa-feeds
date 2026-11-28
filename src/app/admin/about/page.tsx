"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ImageUploadInput } from "@/components/admin/ImageUploadInput";
import { Save, Loader2, Check, AlertCircle, Plus, Trash2 } from "lucide-react";

export default function AdminAboutPage() {
  const [about, setAbout] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/about")
      .then((res) => res.json())
      .then((data) => {
        if (data.about) setAbout(data.about);
      })
      .catch(() => setFeedback({ type: "error", text: "Failed to load about page content" }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (!about) return;
    try {
      setSaving(true);
      setFeedback(null);

      const res = await fetch("/api/admin/about", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(about),
      });

      if (!res.ok) throw new Error("Failed to save changes");

      const data = await res.json();
      setAbout(data.about);
      setFeedback({ type: "success", text: "About page content updated successfully!" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to update about content" });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !about) {
    return (
      <div className="flex-1 py-20 flex justify-center text-gray-400">
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  return (
    <div className="flex-1 pb-16">
      <AdminHeader
        title="About Us Page Editor"
        description="Update corporate story, mission, vision, farm photos, and company milestones."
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
                <Save size={16} /> Save About Content
              </>
            )}
          </button>
        </div>

        {/* 1. Hero Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            About Hero Banner
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Hero Title</label>
              <input
                type="text"
                value={about.heroTitle || ""}
                onChange={(e) => setAbout({ ...about, heroTitle: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Hero Description</label>
              <textarea
                rows={2}
                value={about.heroBody || ""}
                onChange={(e) => setAbout({ ...about, heroBody: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <ImageUploadInput
              label="Hero Banner Image"
              value={about.heroImage}
              onChange={(url) => setAbout({ ...about, heroImage: url })}
              description="Banner photo shown across the top of the About page."
            />
          </div>
        </div>

        {/* 2. Intro Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            Company Introduction & Story
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Intro Title</label>
              <input
                type="text"
                value={about.introTitle || ""}
                onChange={(e) => setAbout({ ...about, introTitle: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <ImageUploadInput
              label="Intro Farm / Production Photo"
              value={about.introImage}
              onChange={(url) => setAbout({ ...about, introImage: url })}
              description="Featured harvest or farm photo displayed beside the company story."
            />

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-gray-700">Story Paragraphs</label>
                <button
                  type="button"
                  onClick={() => {
                    const current = Array.isArray(about.introParagraphs) ? about.introParagraphs : [];
                    setAbout({ ...about, introParagraphs: [...current, "New paragraph..."] });
                  }}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                >
                  <Plus size={14} /> Add Paragraph
                </button>
              </div>

              {(Array.isArray(about.introParagraphs) ? about.introParagraphs : []).map(
                (para: string, idx: number) => (
                  <div key={idx} className="flex items-start gap-2">
                    <textarea
                      rows={3}
                      value={para}
                      onChange={(e) => {
                        const updated = [...about.introParagraphs];
                        updated[idx] = e.target.value;
                        setAbout({ ...about, introParagraphs: updated });
                      }}
                      className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = about.introParagraphs.filter((_: any, i: number) => i !== idx);
                        setAbout({ ...about, introParagraphs: updated });
                      }}
                      className="text-gray-400 hover:text-red-600 p-2"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* 3. Mission & Vision */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
            Mission & Vision
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-4 rounded-xl border border-gray-100 bg-gray-50 space-y-3">
              <label className="block text-xs font-bold uppercase text-gray-700">Mission Statement</label>
              <input
                type="text"
                placeholder="Title"
                value={about.missionTitle || ""}
                onChange={(e) => setAbout({ ...about, missionTitle: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold"
              />
              <textarea
                rows={3}
                placeholder="Statement"
                value={about.missionBody || ""}
                onChange={(e) => setAbout({ ...about, missionBody: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
              />
            </div>

            <div className="p-4 rounded-xl border border-gray-100 bg-gray-50 space-y-3">
              <label className="block text-xs font-bold uppercase text-gray-700">Vision Statement</label>
              <input
                type="text"
                placeholder="Title"
                value={about.visionTitle || ""}
                onChange={(e) => setAbout({ ...about, visionTitle: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold"
              />
              <textarea
                rows={3}
                placeholder="Statement"
                value={about.visionBody || ""}
                onChange={(e) => setAbout({ ...about, visionBody: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
              />
            </div>
          </div>
        </div>

        {/* 4. Timeline Milestones */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="text-lg font-bold text-gray-900">Company Timeline / Milestones</h3>
            <button
              type="button"
              onClick={() => {
                const current = Array.isArray(about.milestones) ? about.milestones : [];
                setAbout({
                  ...about,
                  milestones: [...current, { year: "2026", title: "Milestone", body: "Description" }],
                });
              }}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
            >
              <Plus size={14} /> Add Milestone
            </button>
          </div>

          {(Array.isArray(about.milestones) ? about.milestones : []).length === 0 ? (
            <p className="text-xs text-gray-400 italic">No milestones added yet. Click &quot;Add Milestone&quot; to build the company journey timeline.</p>
          ) : (
            <div className="space-y-3">
              {about.milestones.map((m: { year: string; title: string; body: string }, idx: number) => (
                <div key={idx} className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Year (e.g. 2024)"
                      value={m.year}
                      onChange={(e) => {
                        const updated = [...about.milestones];
                        updated[idx] = { ...updated[idx], year: e.target.value };
                        setAbout({ ...about, milestones: updated });
                      }}
                      className="w-24 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-bold text-gray-900"
                    />
                    <input
                      type="text"
                      placeholder="Milestone Title"
                      value={m.title}
                      onChange={(e) => {
                        const updated = [...about.milestones];
                        updated[idx] = { ...updated[idx], title: e.target.value };
                        setAbout({ ...about, milestones: updated });
                      }}
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = about.milestones.filter((_: any, i: number) => i !== idx);
                        setAbout({ ...about, milestones: updated });
                      }}
                      className="text-gray-400 hover:text-red-600 p-1.5"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Milestone details"
                    value={m.body}
                    onChange={(e) => {
                      const updated = [...about.milestones];
                      updated[idx] = { ...updated[idx], body: e.target.value };
                      setAbout({ ...about, milestones: updated });
                    }}
                    className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
                  />
                </div>
              ))}
            </div>
          )}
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
                <Save size={16} /> Save About Us Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
