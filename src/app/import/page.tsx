"use client";

import { useState } from "react";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";

export default function ImportPage() {
  const [csvText, setCsvText] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  }

  async function handleImport() {
    if (!csvText.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "csv", data: csvText }),
      });
      const json = await res.json();
      setResult(json);
    } catch (err: any) {
      setResult({ error: err.message });
    }
    setLoading(false);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Импорт данных из iVMS-4200</h1>

      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-3">Формат CSV</h2>
        <p className="text-sm text-gray-600 mb-3">
          Загрузите CSV-файл с событиями из iVMS-4200. Поддерживаемые колонки:
        </p>
        <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs text-gray-700 mb-4">
          <p className="font-semibold mb-1">Заголовок (первая строка):</p>
          <p>id, time, direction, gate</p>
          <p className="mt-2 font-semibold mb-1">Пример данных:</p>
          <p>CARD001, 2025-03-11 08:05:00, in, Gate1</p>
          <p>CARD001, 2025-03-11 14:10:00, out, Gate1</p>
        </div>
        <p className="text-xs text-gray-500">
          <strong>id</strong> — ID карты/пользователя из iVMS (ivms_id) |
          <strong> time</strong> — время события |
          <strong> direction</strong> — in/out/entry/exit/вход/выход |
          <strong> gate</strong> — название входа (опционально)
        </p>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-3">Загрузка файла</h2>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-400 transition-colors">
          <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <label className="cursor-pointer">
            <span className="btn-primary">Выбрать CSV файл</span>
            <input type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} />
          </label>
          <p className="text-xs text-gray-400 mt-2">или вставьте CSV-текст ниже</p>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-3">CSV данные</h2>
        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={10}
          placeholder="id, time, direction, gate&#10;CARD001, 2025-03-11 08:05:00, in, Gate1&#10;..."
          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm font-mono resize-y"
        />
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-gray-500">
            {csvText ? `${csvText.split("\n").length - 1} строк данных` : "Нет данных"}
          </p>
          <button onClick={handleImport} disabled={loading || !csvText.trim()} className="btn-primary flex items-center gap-2">
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            Импортировать
          </button>
        </div>
      </div>

      {result && (
        <div className={`card p-6 ${result.error ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"}`}>
          {result.error ? (
            <div className="flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-red-500" />
              <div>
                <p className="font-semibold text-red-800">Ошибка импорта</p>
                <p className="text-sm text-red-600">{result.error}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-500" />
              <div>
                <p className="font-semibold text-green-800">Импорт завершён</p>
                <p className="text-sm text-green-600">
                  Импортировано: {result.imported} | Пропущено: {result.skipped}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
