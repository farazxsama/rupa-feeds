"use client";

import { useEffect, useState, useRef, type ChangeEvent } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Upload, Trash2, Copy, Check, Loader2, Image as ImageIcon, AlertCircle } from "lucide-react";

export default function AdminMediaPage() {
  const [mediaItems, setMediaItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchMedia = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/media");
      const data = await res.json();
      setMediaItems(data.items || []);
    } catch {
      setFeedback({ type: "error", text: "Failed to load media" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setUploading(true);
      setFeedback(null);

      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append("file", files[i]);

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error(`Failed to upload ${files[i].name}`);
      }

      await fetchMedia();
      setFeedback({ type: "success", text: "Files uploaded successfully!" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Upload failed" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCopyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this media file?")) return;
    try {
      const res = await fetch(`/api/admin/media/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete media");
      setMediaItems((prev) => prev.filter((m) => m.id !== id));
      setFeedback({ type: "success", text: "File deleted successfully" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to delete" });
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="flex-1 pb-16">
      <AdminHeader
        title="Media & Image Library"
        description="Upload product photos, bag artwork, company banners, and copy public URLs."
      />

      <div className="max-w-7xl mx-auto px-8 pt-8 space-y-6">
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

        {/* Upload Dropzone */}
        <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-8 text-center hover:border-blue-400 transition">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            accept="image/*"
            className="hidden"
          />
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <Upload size={22} />
            </div>
            <h4 className="text-base font-bold text-gray-900">Upload Images & Assets</h4>
            <p className="text-xs text-gray-500">
              Select product artwork, packaging graphics, harvest photos or logos (JPG, PNG, WebP up to 10MB)
            </p>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="animate-spin" size={15} /> Uploading...
                </>
              ) : (
                <>
                  <Upload size={15} /> Choose Files to Upload
                </>
              )}
            </button>
          </div>
        </div>

        {/* Media Gallery */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-gray-900">Uploaded Assets ({mediaItems.length})</h3>
          </div>

          {loading ? (
            <div className="py-20 flex justify-center text-gray-400">
              <Loader2 className="animate-spin" size={32} />
            </div>
          ) : mediaItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-400 shadow-sm">
              <ImageIcon className="mx-auto mb-2 text-gray-300" size={36} />
              <p className="text-sm">No media items uploaded yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {mediaItems.map((item) => (
                <div
                  key={item.id}
                  className="group bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md hover:border-blue-300 transition flex flex-col justify-between"
                >
                  <div className="relative aspect-square bg-gray-50 overflow-hidden flex items-center justify-center p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.originalName}
                      className="max-h-full max-w-full object-contain transition duration-200 group-hover:scale-105"
                    />
                  </div>

                  <div className="p-3 border-t border-gray-100 space-y-2">
                    <div>
                      <p className="text-xs font-semibold text-gray-800 truncate" title={item.originalName}>
                        {item.originalName}
                      </p>
                      <p className="text-[10px] text-gray-400">{formatSize(item.size)}</p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        onClick={() => handleCopyUrl(item.id, item.url)}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                          copiedId === item.id
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-gray-100 text-gray-700 hover:bg-blue-50 hover:text-blue-600"
                        }`}
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check size={12} /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> Copy URL
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
