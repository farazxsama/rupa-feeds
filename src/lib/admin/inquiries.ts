import "server-only";
import { execute, query, type RowDataPacket } from "../db";
import { ApiError } from "../api";
import type { Inquiry } from "./types";


interface Row extends RowDataPacket {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  is_read: number;
  created_at: Date;
}

const toInquiry = (r: Row): Inquiry => ({
  id: r.id,
  firstName: r.first_name,
  lastName: r.last_name,
  email: r.email,
  phone: r.phone,
  subject: r.subject,
  message: r.message,
  isRead: !!r.is_read,
  createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
});

export async function listInquiries(opts: { page: number; pageSize: number; filter: "all" | "unread"; q: string }) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (opts.filter === "unread") where.push("is_read = 0");
  if (opts.q) {
    where.push("(first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR phone LIKE ? OR subject LIKE ? OR message LIKE ?)");
    const like = `%${opts.q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    params.push(like, like, like, like, like, like);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [{ n }] = await query<RowDataPacket & { n: number }>(`SELECT COUNT(*) AS n FROM contact_inquiries ${w}`, params);
  const rows = await query<Row>(`SELECT * FROM contact_inquiries ${w} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`, [
    ...params,
    opts.pageSize,
    (opts.page - 1) * opts.pageSize,
  ]);
  return { items: rows.map(toInquiry), total: Number(n), page: opts.page, pageSize: opts.pageSize };
}

export async function createInquiry(i: Omit<Inquiry, "id" | "isRead" | "createdAt">) {
  await execute("INSERT INTO contact_inquiries (first_name, last_name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?, ?)", [
    i.firstName,
    i.lastName,
    i.email,
    i.phone,
    i.subject,
    i.message,
  ]);
}

export async function setInquiryRead(id: number, isRead: boolean) {
  const res = await execute("UPDATE contact_inquiries SET is_read = ? WHERE id = ?", [isRead ? 1 : 0, id]);
  if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", "This message no longer exists.");
}

export async function deleteInquiry(id: number) {
  const res = await execute("DELETE FROM contact_inquiries WHERE id = ?", [id]);
  if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", "This message was already deleted.");
}
