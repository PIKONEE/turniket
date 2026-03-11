"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Clock, CalendarDays, TrendingUp, AlertTriangle,
  UserCheck, LogOut, Timer,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";

const COLORS = ["#22c55e", "#eab308", "#ef4444", "#f97316"];

const patternLabels: Record<string, { label: string; color: string }> = {
  stable: { label: "Стабильный", color: "text-green-600" },
  chronic_late: { label: "Хронические опоздания", color: "text-red-600" },
  frequent_late: { label: "Частые опоздания", color: "text-yellow-600" },
  early_leaver: { label: "Частый ранний уход", color: "text-orange-600" },
  overworked: { label: "Переработка", color: "text-blue-600" },
};

export default function ProfilePage() {
  const params = useParams();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (params.id) {
      fetch(`/api/users/${params.id}`).then((r) => r.json()).then(setData);
    }
  }, [params.id]);

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (data.error) {
    return <p className="text-red-500">Пользователь не найден</p>;
  }

  const s = data.stats;
  const pattern = patternLabels[s.pattern] || patternLabels.stable;

  const pieData = [
    { name: "Вовремя", value: Math.max(0, s.totalDays - s.lateCount - s.earlyLeaveCount) },
    { name: "Опоздания", value: s.lateCount },
    { name: "Ранний уход", value: s.earlyLeaveCount },
  ].filter((d) => d.value > 0);

  const barData = s.lateHistory.slice(0, 15).reverse().map((h: any) => ({
    date: h.date.slice(5),
    minutes: h.minutes,
  }));

  return (
    <div>
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Назад
      </Link>

      <div className="card p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{data.name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className={data.type === "teacher" ? "badge-blue" : "badge-green"}>
                {data.type === "teacher" ? "Учитель" : data.type === "student" ? "Ученик" : "Персонал"}
              </span>
              {data.class_name && <span className="text-sm text-gray-500">Класс: {data.class_name}</span>}
            </div>
          </div>
          <div className="text-right">
            <p className={`text-lg font-semibold ${pattern.color}`}>{pattern.label}</p>
            <p className="text-xs text-gray-400">Поведенческий портрет</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { icon: CalendarDays, label: "Всего дней", value: s.totalDays, color: "text-gray-700", bg: "bg-gray-50" },
          { icon: Clock, label: "Опоздания", value: `${s.lateCount} (${s.latePercent}%)`, color: "text-yellow-600", bg: "bg-yellow-50" },
          { icon: LogOut, label: "Ранний уход", value: `${s.earlyLeaveCount} (${s.earlyPercent}%)`, color: "text-orange-600", bg: "bg-orange-50" },
          { icon: Timer, label: "Переработка", value: `${Math.round(s.overtimeMinutes / 60)}ч ${s.overtimeMinutes % 60}м`, color: "text-blue-600", bg: "bg-blue-50" },
        ].map((c) => (
          <div key={c.label} className="card p-4">
            <div className={`w-9 h-9 rounded-lg ${c.bg} flex items-center justify-center mb-2`}>
              <c.icon className={`w-4 h-4 ${c.color}`} />
            </div>
            <p className={`text-xl font-bold ${c.color}`}>{c.value}</p>
            <p className="text-xs text-gray-500">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Опоздания за последние дни</h3>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit=" мин" />
                <Tooltip formatter={(v: number) => [`${v} мин`, "Опоздание"]} />
                <Bar dataKey="minutes" fill="#eab308" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-sm text-center py-10">Нет опозданий</p>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Распределение посещаемости</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                  dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-sm text-center py-10">Нет данных</p>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Последние события</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-gray-500">
                <th className="px-4 py-2 font-medium">Время</th>
                <th className="px-4 py-2 font-medium">Направление</th>
                <th className="px-4 py-2 font-medium">Вход/Точка</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.recentEvents.map((ev: any) => (
                <tr key={ev.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-gray-700">{ev.timestamp}</td>
                  <td className="px-4 py-2">
                    <span className={ev.direction === "in" ? "badge-green" : "badge-red"}>
                      {ev.direction === "in" ? "Вход" : "Выход"}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-gray-500">{ev.gate_id || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.recentEvents.length === 0 && (
            <p className="text-center py-6 text-gray-400 text-sm">Нет событий</p>
          )}
        </div>
      </div>
    </div>
  );
}
