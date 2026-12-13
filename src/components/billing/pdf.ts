"use client";

/**
 * Saves a rendered bill as an A4 PDF. The libraries are loaded on demand so
 * they don't weigh on the counter screens.
 */
export async function downloadPdf(node: HTMLElement, filename: string) {
  const [{ toPng }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  // lay the bill out at a fixed A4-like width while capturing (same PDF on phones and desktops)
  const width = 820;
  const prev = { width: node.style.width, maxWidth: node.style.maxWidth };
  node.style.width = `${width}px`;
  node.style.maxWidth = "none";
  let dataUrl: string;
  try {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    dataUrl = await toPng(node, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      width,
      height: node.scrollHeight,
      style: { margin: "0", borderRadius: "0", boxShadow: "none" },
      filter: (el) => !(el instanceof HTMLElement && el.dataset.noexport !== undefined),
    });
  } finally {
    node.style.width = prev.width;
    node.style.maxWidth = prev.maxWidth;
  }
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  const pageW = 210;
  const pageH = 297;
  const margin = 8;
  let w = pageW - margin * 2;
  let h = (img.height / img.width) * w;
  if (h > pageH - margin * 2) {
    // long bills: shrink to one page
    h = pageH - margin * 2;
    w = (img.width / img.height) * h;
  }
  pdf.addImage(dataUrl, "PNG", (pageW - w) / 2, margin, w, h, undefined, "FAST");
  pdf.save(filename);
}
