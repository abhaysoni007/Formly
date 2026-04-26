import React, { useState } from "react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FormDoc, ResponseDoc, Question } from "@/lib/nxtform";
import {
  countOptions,
  bucketNumbers,
  submissionsPerDay,
  submissionsHeatmap,
  correlationMatrix,
} from "./utils";

type Mode = "bar" | "pie" | "heatmap-time" | "heatmap-correlation";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const COLORS = [
  "var(--color-mocha)",
  "var(--color-latte)",
  "var(--color-espresso)",
  "#e8b4b8",
  "#a8d5c2",
];

export function ResponseCharts({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  const [mode, setMode] = useState<Mode>("bar");

  if (responses.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-center text-sm text-muted-foreground py-12">
        No responses yet — charts appear here once data arrives.
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-6 space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="font-display text-2xl text-espresso">Analytics</h2>
        <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
          <SelectTrigger className="w-56 rounded-xl border-mocha/25">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bar">Bar Chart</SelectItem>
            <SelectItem value="pie">Pie Chart</SelectItem>
            <SelectItem value="heatmap-time">Heatmap — Time</SelectItem>
            <SelectItem value="heatmap-correlation">Heatmap — Correlation</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {mode === "heatmap-time" && <TimeHeatmap responses={responses} />}
      {mode === "heatmap-correlation" && (
        <CorrelationHeatmap form={form} responses={responses} />
      )}
      {(mode === "bar" || mode === "pie") &&
        form.questions.map((q) => (
          <QuestionChart key={q.id} question={q} responses={responses} mode={mode} />
        ))}
    </div>
  );
}

function QuestionChart({
  question,
  responses,
  mode,
}: {
  question: Question;
  responses: ResponseDoc[];
  mode: "bar" | "pie";
}) {
  const { type } = question;

  if (["short_text", "long_text", "email"].includes(type)) {
    const answers = responses
      .map((r) => r.answers.find((a) => a.questionId === question.id))
      .filter(Boolean)
      .map((a) => String(a!.value))
      .filter(Boolean)
      .slice(0, 10);
    return (
      <div>
        <div className="text-sm font-medium text-espresso mb-2">{question.title}</div>
        <div className="glass-soft rounded-xl p-3 space-y-1.5">
          {answers.length === 0 ? (
            <p className="text-xs text-muted-foreground">No answers yet</p>
          ) : (
            answers.map((a, i) => (
              <div key={i} className="text-sm text-espresso truncate">
                {a}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (type === "date") {
    const data = submissionsPerDay(responses, 30);
    return (
      <ChartWrapper title={question.title}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-mocha)" strokeOpacity={0.2} />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} interval="preserveStartEnd" />
          <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} />
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
          <Line
            type="monotone"
            dataKey="count"
            stroke="var(--color-mocha)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ChartWrapper>
    );
  }

  if (type === "number") {
    const data = bucketNumbers(responses, question.id);
    return (
      <ChartWrapper title={question.title}>
        <BarChart data={data}>
          <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} />
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
          <Bar dataKey="count" fill="var(--color-mocha)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartWrapper>
    );
  }

  if (type === "rating") {
    const data = countOptions(responses, question.id);
    const total = data.reduce((s, d) => s + d.count, 0);
    const avg =
      total === 0
        ? 0
        : data.reduce((s, d) => s + Number(d.label) * d.count, 0) / total;
    return (
      <ChartWrapper title={question.title} badge={`Avg ${avg.toFixed(1)}`}>
        <BarChart data={data}>
          <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} />
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
          <Bar dataKey="count" fill="var(--color-latte)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartWrapper>
    );
  }

  // select / radio / checkbox
  const data = countOptions(responses, question.id);
  if (data.length === 0) return null;

  if (mode === "pie") {
    return (
      <ChartWrapper title={question.title} height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="label"
            cx="50%"
            cy="50%"
            outerRadius={80}
            label={({ label, percent }: { label: string; percent: number }) =>
              `${label} (${(percent * 100).toFixed(0)}%)`
            }
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
        </PieChart>
      </ChartWrapper>
    );
  }

  return (
    <ChartWrapper title={question.title}>
      <BarChart data={data} layout="vertical">
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} />
        <YAxis
          type="category"
          dataKey="label"
          width={120}
          tick={{ fontSize: 10 }}
          tickLine={false}
        />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
        <Bar dataKey="count" fill="var(--color-mocha)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ChartWrapper>
  );
}

function ChartWrapper({
  title,
  badge,
  height = 200,
  children,
}: {
  title: string;
  badge?: string;
  height?: number;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <div className="text-sm font-medium text-espresso">{title}</div>
        {badge && (
          <span className="text-xs bg-mocha/10 text-espresso px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TimeHeatmap({ responses }: { responses: ResponseDoc[] }) {
  const grid = submissionsHeatmap(responses);
  const max = Math.max(...grid.flat(), 1);

  return (
    <div>
      <div className="text-sm font-medium text-espresso mb-3">Submissions by day × hour</div>
      <div className="overflow-x-auto">
        <div
          className="grid gap-0.5 min-w-[600px]"
          style={{ gridTemplateColumns: "40px repeat(24, 1fr)" }}
        >
          <div />
          {Array.from({ length: 24 }, (_, h) => (
            <div key={h} className="text-[9px] text-center text-muted-foreground">
              {h}
            </div>
          ))}
          {DAYS.map((day, d) => (
            <React.Fragment key={d}>
              <div className="text-[10px] text-muted-foreground flex items-center">{day}</div>
              {grid[d].map((count, h) => (
                <div
                  key={h}
                  title={`${day} ${h}:00 — ${count} submission${count !== 1 ? "s" : ""}`}
                  className="aspect-square rounded-sm"
                  style={{
                    background: `color-mix(in oklab, var(--color-mocha) ${Math.round(
                      (count / max) * 90 + 5
                    )}%, transparent)`,
                  }}
                />
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 mt-2 text-[10px] text-muted-foreground">
        <span>Less</span>
        {[5, 25, 50, 75, 95].map((p) => (
          <div
            key={p}
            className="h-3 w-3 rounded-sm"
            style={{
              background: `color-mix(in oklab, var(--color-mocha) ${p}%, transparent)`,
            }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}

function CorrelationHeatmap({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  const result = correlationMatrix(responses, form.questions);
  if (!result) {
    return (
      <p className="text-sm text-muted-foreground">
        Need at least 2 choice questions (select/radio/checkbox) for correlation heatmap.
      </p>
    );
  }
  const { options, matrix } = result;
  const max = Math.max(...matrix.flat(), 1);

  return (
    <div>
      <div className="text-sm font-medium text-espresso mb-3">
        Answer correlation (co-occurrence count)
      </div>
      <div className="overflow-auto max-h-96">
        <table className="text-[9px] border-separate border-spacing-0.5">
          <thead>
            <tr>
              <th />
              {options.map((o, i) => (
                <th
                  key={i}
                  className="font-normal text-muted-foreground"
                  title={o}
                  style={{ writingMode: "vertical-rl", height: 60, maxWidth: 60 }}
                >
                  <span className="truncate block max-w-[60px]">{o}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {options.map((row, i) => (
              <tr key={i}>
                <td
                  className="text-muted-foreground pr-1 max-w-[80px] truncate"
                  title={row}
                >
                  {row}
                </td>
                {matrix[i].map((val, j) => (
                  <td
                    key={j}
                    title={`${options[i]} ∩ ${options[j]}: ${val}`}
                    className="w-5 h-5 rounded-sm"
                    style={{
                      background: `color-mix(in oklab, var(--color-latte) ${Math.round(
                        (val / max) * 90 + 5
                      )}%, transparent)`,
                    }}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
