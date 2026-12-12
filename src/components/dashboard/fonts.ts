import { Inter } from "next/font/google";

/** UI font for the admin and billing dashboards only (the public site keeps its own fonts). */
export const uiFont = Inter({ subsets: ["latin"], variable: "--font-ui", display: "swap" });
