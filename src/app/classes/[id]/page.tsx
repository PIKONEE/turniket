"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

const statusLabel: Record<string, string> = {
  present: "Здесь", late: "Опоздал", absent: "Отсутствует", left: "Ушёл",
};
const statusBadge: Record<string, string> = {
  present: "badge-green", late: "badge-yellow", absent: "badge-red", left: "badge-blue",
};

export default function ClassDetailPage() {
  const params = useParams();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (params.id) {
      fetch(`/api/classes/${params.id}`).then((r) => r.json()).then(setData);
    }
  }, [params.id]);

  if (!data) {
    return <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
    </div>;
  }

  const s = data.summary;

  return (
    <div>
      <Link href="/classes" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Все классы
      </Link>

      <h1 className="text-2xl font-bold text-gray-900 mb-2">{data.name}</h1>
      <p className="text-sm text-gray-500 mb-6">
        Расписание: {data.schedule_start}–{data.schedule_end}
      </p>

      <div className="grid grid-cols-5 gap-3 mb-6">
        {[
          { label: "Всего", value: s.total, cls: "text-gray-900" },
          { label: "Здесь", value: s.present, cls: "text-green-600" },
          { label: "Опоздали", value: s.late, cls: "text-yellow-600" },
          { label: "Отсутствуют", value: s.absent, cls: "text-red-600" },
          { label: "Ушли", value: s.left, cls: "text-blue-600" },
        ].map((item) => (
          <div key={item.label} className="card p-3 text-center">
            <p className={`text-xl font-bold ${item.cls}`}>{item.value}</p>
            <p className="text-xs text-gray-500">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-gray-500">
              <th className="px-4 py-3 font-medium">Ученик</th>
              <th className="px-4 py-3 font-medium">Статус</th>
              <th className="px-4 py-3 font-medium">Первый вход</th>
              <th className="px-4 py-3 font-medium">Опоздание</th>
              <th className="px-4 py-3 font-medium">Сейчас</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.students.map((st: any) => (
              <tr key={st.id} className="hover:bg-gray-50">
                <td className="px-4 py-2.5 font-medium text-gray-900">{st.name}</td>
                <td className="px-4 py-2.5">
                  <span className={statusBadge[st.status] || "badge-blue"}>
                    {statusLabel[st.status] || st.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-gray-600">
                  {st.firstIn ? st.firstIn.slice(11, 16) : "—"}
                </td>
                <td className="px-4 py-2.5">
                  {st.lateMinutes > 0 ? (
                    <span className="text-yellow-600 font-medium">{st.lateMinutes} мин</span>
                  ) : "—"}
                </td>
                <td className="px-4 py-2.5">
                  {st.isInside ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-green-600 text-xs">Внутри</span>
                    </span>
                  ) : (
                    <span className="text-gray-400 text-xs">Снаружи</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <Link href={`/profile/${st.id}`} className="text-primary-600 hover:text-primary-800">
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
