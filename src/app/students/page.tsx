"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";

export default function StudentsPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("");

  useEffect(() => {
    fetch("/api/classes").then((r) => r.json()).then(setClasses);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ type: "student" });
    if (classId) params.set("classId", classId);
    if (search) params.set("q", search);
    fetch(`/api/users?${params}`).then((r) => r.json()).then(setUsers);
  }, [classId, search]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Ученики</h1>

      <div className="card p-4 mb-4">
        <div className="flex gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Поиск по имени..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm w-full" />
          </div>
          <select value={classId} onChange={(e) => setClassId(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
            <option value="">Все классы</option>
            {classes.map((c: any) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-gray-500">
              <th className="px-4 py-3 font-medium">Имя</th>
              <th className="px-4 py-3 font-medium">Класс</th>
              <th className="px-4 py-3 font-medium">iVMS ID</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-4 py-2.5 font-medium text-gray-900">{u.name}</td>
                <td className="px-4 py-2.5 text-gray-600">{u.class_name || "—"}</td>
                <td className="px-4 py-2.5 text-gray-500 font-mono text-xs">{u.ivms_id}</td>
                <td className="px-4 py-2.5">
                  <Link href={`/profile/${u.id}`} className="text-primary-600 hover:text-primary-800">
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <p className="text-center py-8 text-gray-400 text-sm">Нет учеников</p>
        )}
      </div>
    </div>
  );
}
