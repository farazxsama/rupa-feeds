"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Mail, Phone, Calendar, Trash2, CheckCircle2, Clock, Loader2, Check, AlertCircle } from "lucide-react";

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInquiry, setSelectedInquiry] = useState<any | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchInquiries = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/inquiries");
      const data = await res.json();
      setInquiries(data.inquiries || []);
      if (data.inquiries && data.inquiries.length > 0 && !selectedInquiry) {
        setSelectedInquiry(data.inquiries[0]);
      }
    } catch {
      setFeedback({ type: "error", text: "Failed to load inquiries" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const handleToggleRead = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: !currentStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");

      setInquiries((prev) =>
        prev.map((i) => (i.id === id ? { ...i, isRead: !currentStatus } : i))
      );
      if (selectedInquiry?.id === id) {
        setSelectedInquiry({ ...selectedInquiry, isRead: !currentStatus });
      }
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to update" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this message?")) return;
    try {
      const res = await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete message");

      const remaining = inquiries.filter((i) => i.id !== id);
      setInquiries(remaining);
      setSelectedInquiry(remaining[0] || null);
      setFeedback({ type: "success", text: "Inquiry deleted" });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to delete" });
    }
  };

  return (
    <div className="flex-1 pb-16">
      <AdminHeader
        title="Contact Form Inquiries"
        description="View and respond to inquiries, dealer requests and feedback sent via the website."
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

        {loading ? (
          <div className="py-20 flex justify-center text-gray-400">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : inquiries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500 shadow-sm">
            <Mail className="mx-auto text-gray-300 mb-3" size={40} />
            <h4 className="font-bold text-gray-800 text-base">No inquiries received yet</h4>
            <p className="text-xs text-gray-500 mt-1">
              New submissions from the /contact form will appear directly in this inbox.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Message List */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-sm divide-y divide-gray-100 max-h-[750px] overflow-y-auto">
              <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                  Inbox ({inquiries.length})
                </span>
                <span className="text-xs text-blue-600 font-semibold">
                  {inquiries.filter((i) => !i.isRead).length} Unread
                </span>
              </div>

              {inquiries.map((inq) => {
                const isSelected = selectedInquiry?.id === inq.id;
                return (
                  <button
                    key={inq.id}
                    onClick={() => {
                      setSelectedInquiry(inq);
                      if (!inq.isRead) handleToggleRead(inq.id, false);
                    }}
                    className={`w-full text-left p-4 transition flex flex-col gap-1.5 ${
                      isSelected ? "bg-blue-50/70" : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-gray-900 truncate">
                        {inq.firstName} {inq.lastName}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(inq.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-blue-600 truncate">{inq.subject}</span>
                      {!inq.isRead && (
                        <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
                      )}
                    </div>

                    <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{inq.message}</p>
                  </button>
                );
              })}
            </div>

            {/* Right: Message Detail Viewer */}
            {selectedInquiry ? (
              <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
                <div className="flex items-start justify-between gap-4 pb-6 border-b border-gray-100">
                  <div>
                    <span className="inline-block text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full mb-2">
                      {selectedInquiry.subject}
                    </span>
                    <h3 className="text-xl font-bold text-gray-900">
                      {selectedInquiry.firstName} {selectedInquiry.lastName}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1.5">
                      <Calendar size={13} />
                      Received on {new Date(selectedInquiry.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleRead(selectedInquiry.id, selectedInquiry.isRead)}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
                        selectedInquiry.isRead
                          ? "bg-gray-100 text-gray-700 border-gray-200"
                          : "bg-blue-50 text-blue-700 border-blue-200"
                      }`}
                    >
                      <CheckCircle2 size={13} />
                      {selectedInquiry.isRead ? "Mark Unread" : "Mark Read"}
                    </button>
                    <button
                      onClick={() => handleDelete(selectedInquiry.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Contact Info Chips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={`mailto:${selectedInquiry.email}`}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs font-medium text-gray-800 hover:border-blue-400 hover:text-blue-600 transition"
                  >
                    <Mail size={15} className="text-gray-400" />
                    <span>{selectedInquiry.email}</span>
                  </a>

                  <a
                    href={`tel:${selectedInquiry.phone}`}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs font-medium text-gray-800 hover:border-blue-400 hover:text-blue-600 transition"
                  >
                    <Phone size={15} className="text-gray-400" />
                    <span>{selectedInquiry.phone}</span>
                  </a>
                </div>

                {/* Message Body */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Message Content</h4>
                  <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {selectedInquiry.message}
                  </div>
                </div>

                {/* Reply action */}
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                  <a
                    href={`mailto:${selectedInquiry.email}?subject=Re: ${encodeURIComponent(selectedInquiry.subject)}`}
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-md transition"
                  >
                    <Mail size={14} /> Reply via Email
                  </a>
                  <a
                    href={`https://wa.me/${selectedInquiry.phone.replace(/\D/g, "")}`}
                    target="_blank"
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-md transition"
                  >
                    Reply via WhatsApp
                  </a>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
