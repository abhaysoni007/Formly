import "./print.css";
import { Download, FileText, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { FormDoc, ResponseDoc } from "@/lib/nxtform";
import { buildCSV } from "./utils";

export function DashboardExport({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  function exportCSV() {
    const csv = buildCSV(form, responses);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${form.slug}-responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPDF() {
    const existing = document.querySelector(".print-area");
    if (existing) existing.remove();

    const headers = ["Submitted At", ...form.questions.map((q) => q.title)];
    const rows = responses.map((r) => {
      const cells = [new Date(r.createdAt).toLocaleString()];
      for (const q of form.questions) {
        const ans = r.answers.find((a) => a.questionId === q.id);
        const val = ans
          ? Array.isArray(ans.value)
            ? (ans.value as string[]).join(", ")
            : String(ans.value ?? "")
          : "";
        cells.push(val);
      }
      return cells;
    });

    const div = document.createElement("div");
    div.className = "print-area";
    div.style.cssText =
      "display:none;position:fixed;top:0;left:0;width:100%;z-index:99999;background:#fff;padding:24px;";
    div.innerHTML = `
      <h1 style="font-size:18px;margin-bottom:12px;">${form.title} — Responses</h1>
      <table>
        <thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows
          .map(
            (r) => `<tr>${r.map((c) => `<td>${c.replace(/</g, "&lt;")}</td>`).join("")}</tr>`
          )
          .join("")}</tbody>
      </table>
    `;
    document.body.appendChild(div);
    window.print();
    setTimeout(() => div.remove(), 1500);
  }

  function openSheets() {
    exportCSV();
    window.open("https://sheets.new", "_blank");
    toast("CSV downloaded — in Google Sheets use File → Import to upload it.", {
      duration: 6000,
    });
  }

  const disabled = responses.length === 0;

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        className="rounded-xl border-mocha/25 gap-2"
        onClick={exportCSV}
        disabled={disabled}
      >
        <Download className="h-3.5 w-3.5" /> CSV
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="rounded-xl border-mocha/25 gap-2"
        onClick={exportPDF}
        disabled={disabled}
      >
        <FileText className="h-3.5 w-3.5" /> PDF
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="rounded-xl border-mocha/25 gap-2"
        onClick={openSheets}
        disabled={disabled}
      >
        <ExternalLink className="h-3.5 w-3.5" /> Sheets
      </Button>
    </div>
  );
}
