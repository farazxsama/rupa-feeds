"use client";

import { useEffect, useState } from "react";
import { User, Bell } from "lucide-react";

interface AdminHeaderProps {
  title: string;
  description?: string;
}

export function AdminHeader({ title, description }: AdminHeaderProps) {
  const [userName, setUserName] = useState("Admin");

  useEffect(() => {
    fetch("/api/admin/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user?.name) setUserName(data.user.name);
      })
      .catch(() => {});
  }, []);

  return (
    <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between shadow-sm">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 leading-tight">{title}</h2>
        {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full px-3.5 py-1.5 shadow-sm">
          <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-semibold">
            {userName[0]?.toUpperCase() || "A"}
          </div>
          <span className="text-xs font-semibold text-gray-700">{userName}</span>
        </div>
      </div>
    </header>
  );
}
