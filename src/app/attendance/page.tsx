"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Filter } from "lucide-react";

export default function AttendancePage() {
  const [data, setData] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [type, setType] = useState("");
  const [classId, setClassId] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/classes").then((r) => r.json()).then(setClasses);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (type) params.set("type", type);
    if (classId) params.set("classId", classId);
    fetch(`/api/attendance?${params}`).then((r) => r.json()).then(setData);
  }, [date, type, classId]);

  const filtered = search
    ? data.filter((d: any) => d.name.toLowerCase().includes(search.toLowerCase()))
    : data;

  const statusLabel: Record<string, string> = {
    present: "Присутствует",
    late: "Опоздал",
    absent: "Отсутствует",
    early_leave: "Ранний уход",
  };
  const statusBadge: Record<string, string> = {
    present: "badge-green",
    late: "badge-yellow",
    absent: "badge-red",
    early_leave: "badge-yellow",
  };

  const summary = {
    total: filtered.length,
    present: filtered.filter((d) => d.status === "present").length,
    late: filtered.filter((d) => d.status === "late").length,
    absent: filtered.filter((d) => d.status === "absent").length,
    early_leave: filtered.filter((d) => d.status === "early_leave").length,
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Посещаемость</h1>

      <div className="card p-4 mb-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Дата</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Тип</label>
            <select value={type} onChange={(e) => setType(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="">Все</option>
              <option value="student">Ученики</option>
              <option value="teacher">Учителя</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Класс</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="">Все классы</option>
              {classes.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-gray-500 mb-1">Поиск</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Имя..." value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm w-full" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-3 mb-4">
        {[
          { label: "Всего", value: summary.total, cls: "text-gray-900" },
          { label: "Присутствуют", value: summary.present, cls: "text-green-600" },
          { label: "Опоздали", value: summary.late, cls: "text-yellow-600" },
          { label: "Отсутствуют", value: summary.absent, cls: "text-red-600" },
          { label: "Ранний уход", value: summary.early_leave, cls: "text-orange-600" },
        ].map((s) => (
          <div key={s.label} className="card p-3 text-center">
            <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-gray-500">
                <th className="px-4 py-3 font-medium">Имя</th>
                <th className="px-4 py-3 font-medium">Тип</th>
                <th className="px-4 py-3 font-medium">Класс</th>
                <th className="px-4 py-3 font-medium">Расписание</th>
                <th className="px-4 py-3 font-medium">Вход</th>
                <th className="px-4 py-3 font-medium">Выход</th>
                <th className="px-4 py-3 font-medium">Статус</th>
                <th className="px-4 py-3 font-medium">Опоздание</th>
                <th className="px-4 py-3 font-medium">Переработка</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((row: any) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5 font-medium text-gray-900">{row.name}</td>
                  <td className="px-4 py-2.5">
                    <span className={row.type === "teacher" ? "badge-blue" : "badge-green"}>
                      {row.type === "teacher" ? "Учитель" : "Ученик"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{row.class_name || "—"}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs">{row.scheduleStart}–{row.scheduleEnd}</td>
                  <td className="px-4 py-2.5 text-gray-700">{row.firstIn || "—"}</td>
                  <td className="px-4 py-2.5 text-gray-700">{row.lastOut || "—"}</td>
                  <td className="px-4 py-2.5">
                    <span className={statusBadge[row.status] || "badge-blue"}>
                      {statusLabel[row.status] || row.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {row.lateMinutes > 0 ? (
                      <span className="text-yellow-600 font-medium">{row.lateMinutes} мин</span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    {row.overtimeMinutes > 0 ? (
                      <span className="text-blue-600 font-medium">{row.overtimeMinutes} мин</span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <Link href={`/profile/${row.id}`} className="text-primary-600 hover:text-primary-800">
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center py-8 text-gray-500 text-sm">Нет данных за выбранную дату</p>
          )}
        </div>
      </div>
    </div>
  );
}
