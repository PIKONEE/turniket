"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { School, Users, ArrowRight } from "lucide-react";

export default function ClassesPage() {
  const [classes, setClasses] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/classes").then((r) => r.json()).then(setClasses);
  }, []);

  const grouped: Record<number, any[]> = {};
  for (const c of classes) {
    if (!grouped[c.grade]) grouped[c.grade] = [];
    grouped[c.grade].push(c);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Классы</h1>

      {Object.keys(grouped).length === 0 && (
        <div className="card p-12 text-center">
          <School className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Нет классов. Добавьте демо-данные через <code>npm run seed</code></p>
        </div>
      )}

      {Object.entries(grouped)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([grade, cls]) => (
          <div key={grade} className="mb-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-3">{grade} класс</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {cls.map((c: any) => (
                <Link key={c.id} href={`/classes/${c.id}`}
                  className="card p-4 hover:border-primary-300 hover:shadow-md transition-all group">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-900 group-hover:text-primary-700">{c.name}</p>
                      <div className="flex items-center gap-1 mt-1 text-sm text-gray-500">
                        <Users className="w-3.5 h-3.5" />
                        <span>{c.student_count} уч.</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">{c.schedule_start}–{c.schedule_end}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-primary-500" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
