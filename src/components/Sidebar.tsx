"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  ClipboardList,
  School,
  Upload,
  Settings,
} from "lucide-react";

const nav = [
  { href: "/", label: "Дашборд", icon: LayoutDashboard },
  { href: "/attendance", label: "Посещаемость", icon: ClipboardList },
  { href: "/classes", label: "Классы", icon: School },
  { href: "/teachers", label: "Учителя", icon: Users },
  { href: "/students", label: "Ученики", icon: GraduationCap },
  { href: "/import", label: "Импорт данных", icon: Upload },
  { href: "/settings", label: "Настройки", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-full shrink-0">
      <div className="p-5 border-b border-gray-200">
        <h1 className="text-lg font-bold text-primary-700 flex items-center gap-2">
          <School className="w-6 h-6" />
          Школа — Учёт
        </h1>
        <p className="text-xs text-gray-500 mt-1">Система посещаемости</p>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {nav.map((item) => {
          const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-primary-50 text-primary-700"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-gray-200">
        <div className="text-xs text-gray-400">
          Данные из iVMS-4200
          <br />
          Независимая система
        </div>
      </div>
    </aside>
  );
}
