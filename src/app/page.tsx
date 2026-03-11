"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  LogOut,
  Building,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

interface DashboardData {
  totalStudents: number;
  totalTeachers: number;
  insideNow: number;
  arrivedToday: number;
  lateToday: number;
  absentToday: number;
  earlyLeaveToday: number;
  lateList: any[];
  absentList: any[];
  insideList: any[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [tab, setTab] = useState<"inside" | "late" | "absent">("inside");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/dashboard");
    const json = await res.json();
    setData(json);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  const cards = [
    { label: "Внутри сейчас", value: data.insideNow, icon: Building, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Пришли сегодня", value: data.arrivedToday, icon: UserCheck, color: "text-green-600", bg: "bg-green-50" },
    { label: "Опоздали", value: data.lateToday, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-50" },
    { label: "Отсутствуют", value: data.absentToday, icon: UserX, color: "text-red-600", bg: "bg-red-50" },
    { label: "Ранний уход", value: data.earlyLeaveToday, icon: LogOut, color: "text-orange-600", bg: "bg-orange-50" },
    { label: "Всего учеников", value: data.totalStudents, icon: Users, color: "text-purple-600", bg: "bg-purple-50" },
  ];

  const listData = tab === "inside" ? data.insideList : tab === "late" ? data.lateList : data.absentList;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Дашборд</h1>
          <p className="text-sm text-gray-500">
            Обновлено: {new Date().toLocaleTimeString("ru-RU")} | Учителей: {data.totalTeachers}
          </p>
        </div>
        <button onClick={load} disabled={loading} className="btn-secondary flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Обновить
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <div className={`w-10 h-10 rounded-lg ${c.bg} flex items-center justify-center mb-3`}>
              <c.icon className={`w-5 h-5 ${c.color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{c.value}</p>
            <p className="text-xs text-gray-500 mt-1">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="border-b border-gray-200">
          <div className="flex">
            {[
              { key: "inside", label: `Внутри (${data.insideNow})` },
              { key: "late", label: `Опоздавшие (${data.lateToday})` },
              { key: "absent", label: `Отсутствующие (${data.absentToday})` },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key as any)}
                className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                  tab === t.key
                    ? "border-primary-600 text-primary-700"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4">
          {listData.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 text-center">Нет данных</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="pb-2 font-medium">Имя</th>
                    <th className="pb-2 font-medium">Тип</th>
                    <th className="pb-2 font-medium">Класс</th>
                    {tab === "late" && <th className="pb-2 font-medium">Ожидалось</th>}
                    {tab === "late" && <th className="pb-2 font-medium">Пришёл</th>}
                    {tab === "late" && <th className="pb-2 font-medium">Опоздание</th>}
                    {tab === "absent" && <th className="pb-2 font-medium">Начало</th>}
                    <th className="pb-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {listData.map((item: any) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="py-2.5 font-medium text-gray-900">{item.name}</td>
                      <td className="py-2.5">
                        <span className={item.type === "teacher" ? "badge-blue" : "badge-green"}>
                          {item.type === "teacher" ? "Учитель" : "Ученик"}
                        </span>
                      </td>
                      <td className="py-2.5 text-gray-600">{item.class_name || "—"}</td>
                      {tab === "late" && (
                        <>
                          <td className="py-2.5 text-gray-500">{item.expected}</td>
                          <td className="py-2.5 text-yellow-600 font-medium">{item.actual}</td>
                          <td className="py-2.5">
                            <span className="badge-yellow">{item.minutes_late} мин</span>
                          </td>
                        </>
                      )}
                      {tab === "absent" && (
                        <td className="py-2.5 text-gray-500">{item.expected}</td>
                      )}
                      <td className="py-2.5 text-right">
                        <Link href={`/profile/${item.id}`} className="text-primary-600 hover:text-primary-800">
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
