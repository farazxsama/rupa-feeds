/** Shared (client + server) shape of a media library entry. */
export type MediaItem = {
  id: number;
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  alt: string;
  createdAt: string;
};

export type Inquiry = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};
