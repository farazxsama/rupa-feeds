"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ImageUploadInput } from "@/components/admin/ImageUploadInput";
import {
  Package,
  Edit2,
  Check,
  Plus,
  Trash2,
  Save,
  Loader2,
  AlertCircle,
  Eye,
} from "lucide-react";
import Link from "next/link";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/products");
      const data = await res.json();
      setProducts(data.products || []);
      if (data.products && data.products.length > 0 && !selectedProduct) {
        setSelectedProduct(data.products[0]);
      }
    } catch {
      setFeedback({ type: "error", text: "Failed to load products" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSave = async () => {
    if (!selectedProduct) return;
    try {
      setSaving(true);
      setFeedback(null);

      const res = await fetch(`/api/admin/products/${selectedProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selectedProduct),
      });

      if (!res.ok) {
        throw new Error("Failed to save changes");
      }

      const data = await res.json();
      setFeedback({ type: "success", text: "Product saved successfully!" });

      // Update in products list
      setProducts((prev) =>
        prev.map((p) => (p.id === selectedProduct.id ? data.product : p))
      );
      setSelectedProduct(data.product);
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message || "Failed to update product" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 pb-16">
      <AdminHeader
        title="Products Management"
        description="Configure product descriptions, specifications, feeding zones and bag imagery."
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
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Products Selector Sidebar */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-4 shadow-sm space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 px-3 py-2">
                Available Feeds ({products.length})
              </h3>

              {products.map((p) => {
                const isSelected = selectedProduct?.id === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSelectedProduct(p);
                      setFeedback(null);
                    }}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left transition border ${
                      isSelected
                        ? "bg-blue-50/80 border-blue-500 shadow-sm"
                        : "border-transparent hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: p.accent || "#030378" }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-500">{p.zone}</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">/{p.slug}</span>
                  </button>
                );
              })}
            </div>

            {/* Product Details Editor */}
            {selectedProduct && (
              <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{selectedProduct.name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Editing code: <code className="bg-gray-100 px-1 py-0.5 rounded">{selectedProduct.code}</code> | Slug: <code className="bg-gray-100 px-1 py-0.5 rounded">{selectedProduct.slug}</code>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/products/${selectedProduct.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-xl transition"
                    >
                      <Eye size={14} /> Preview Page
                    </Link>

                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="animate-spin" size={14} /> Saving...
                        </>
                      ) : (
                        <>
                          <Save size={14} /> Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Basic Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Product Name</label>
                    <input
                      type="text"
                      value={selectedProduct.name}
                      onChange={(e) => setSelectedProduct({ ...selectedProduct, name: e.target.value })}
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Water Zone Label</label>
                    <input
                      type="text"
                      value={selectedProduct.zone}
                      onChange={(e) => setSelectedProduct({ ...selectedProduct, zone: e.target.value })}
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Tagline</label>
                    <input
                      type="text"
                      value={selectedProduct.tagline}
                      onChange={(e) => setSelectedProduct({ ...selectedProduct, tagline: e.target.value })}
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Accent Hex Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedProduct.accent}
                        onChange={(e) => setSelectedProduct({ ...selectedProduct, accent: e.target.value })}
                        className="h-9 w-9 rounded-lg border border-gray-300 p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={selectedProduct.accent}
                        onChange={(e) => setSelectedProduct({ ...selectedProduct, accent: e.target.value })}
                        className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Descriptions */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Card / Summary Description</label>
                    <input
                      type="text"
                      value={selectedProduct.cardDescription}
                      onChange={(e) => setSelectedProduct({ ...selectedProduct, cardDescription: e.target.value })}
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Full Description</label>
                    <textarea
                      rows={3}
                      value={selectedProduct.description}
                      onChange={(e) => setSelectedProduct({ ...selectedProduct, description: e.target.value })}
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Images */}
                <div className="pt-4 border-t border-gray-100 space-y-6">
                  <h4 className="font-bold text-sm text-gray-900">Packaging & Artwork</h4>
                  
                  <ImageUploadInput
                    label="Front Packaging Bag Image (Product Details Page)"
                    value={selectedProduct.image}
                    onChange={(url) => setSelectedProduct({ ...selectedProduct, image: url })}
                    description="High-resolution image of the packaging bag shown on the product detail page."
                  />

                  <ImageUploadInput
                    label="3D Model Texture / Packaging Artwork"
                    value={selectedProduct.packagingTexture}
                    onChange={(url) => setSelectedProduct({ ...selectedProduct, packagingTexture: url })}
                    description="Front face artwork for the 3D rotating canvas bag model (optional)."
                  />
                </div>

                {/* Features (Bullets) */}
                <div className="pt-4 border-t border-gray-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-gray-700">Feature Bullet Points</label>
                    <button
                      type="button"
                      onClick={() => {
                        const current = Array.isArray(selectedProduct.features) ? selectedProduct.features : [];
                        setSelectedProduct({ ...selectedProduct, features: [...current, "New feature"] });
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                    >
                      <Plus size={14} /> Add Feature
                    </button>
                  </div>

                  {(Array.isArray(selectedProduct.features) ? selectedProduct.features : []).map(
                    (feat: string, idx: number) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={feat}
                          onChange={(e) => {
                            const updated = [...selectedProduct.features];
                            updated[idx] = e.target.value;
                            setSelectedProduct({ ...selectedProduct, features: updated });
                          }}
                          className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = selectedProduct.features.filter((_: any, i: number) => i !== idx);
                            setSelectedProduct({ ...selectedProduct, features: updated });
                          }}
                          className="text-gray-400 hover:text-red-600 p-2"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )
                  )}
                </div>

                {/* Specifications */}
                <div className="pt-4 border-t border-gray-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-gray-700">Product Specifications</label>
                    <button
                      type="button"
                      onClick={() => {
                        const current = Array.isArray(selectedProduct.specs) ? selectedProduct.specs : [];
                        setSelectedProduct({
                          ...selectedProduct,
                          specs: [...current, { label: "Spec", value: "Value" }],
                        });
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                    >
                      <Plus size={14} /> Add Specification
                    </button>
                  </div>

                  {(Array.isArray(selectedProduct.specs) ? selectedProduct.specs : []).map(
                    (sp: { label: string; value: string }, idx: number) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Label (e.g. Protein)"
                          value={sp.label}
                          onChange={(e) => {
                            const updated = [...selectedProduct.specs];
                            updated[idx] = { ...updated[idx], label: e.target.value };
                            setSelectedProduct({ ...selectedProduct, specs: updated });
                          }}
                          className="w-1/3 rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <input
                          type="text"
                          placeholder="Value (e.g. 28%)"
                          value={sp.value}
                          onChange={(e) => {
                            const updated = [...selectedProduct.specs];
                            updated[idx] = { ...updated[idx], value: e.target.value };
                            setSelectedProduct({ ...selectedProduct, specs: updated });
                          }}
                          className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = selectedProduct.specs.filter((_: any, i: number) => i !== idx);
                            setSelectedProduct({ ...selectedProduct, specs: updated });
                          }}
                          className="text-gray-400 hover:text-red-600 p-2"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )
                  )}
                </div>

                <div className="pt-6 border-t border-gray-100 flex justify-end">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-6 py-2.5 rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="animate-spin" size={16} /> Saving Changes...
                      </>
                    ) : (
                      <>
                        <Save size={16} /> Save Product
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
