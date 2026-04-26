import { MessageSquare, FileText, TrendingUp, BarChart2 } from "lucide-react";
import { BarChart, Bar, ResponsiveContainer, Tooltip } from "recharts";
import type { FormDoc, ResponseDoc } from "@/lib/nxtform";
import { submissionsPerDay } from "./utils";

export function DashboardStats({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  const total = responses.length;
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;
  const twoWeeksAgo = now - 14 * 86400000;
  const thisWeek = responses.filter((r) => r.createdAt >= weekAgo).length;
  const lastWeek = responses.filter(
    (r) => r.createdAt >= twoWeeksAgo && r.createdAt < weekAgo
  ).length;
  const trend =
    lastWeek === 0
      ? thisWeek > 0
        ? "+100%"
        : "—"
      : `${thisWeek >= lastWeek ? "+" : ""}${Math.round(((thisWeek - lastWeek) / lastWeek) * 100)}%`;

  const sparkData = submissionsPerDay(responses, 30);

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard icon={MessageSquare} label="Total responses" value={String(total)} />
        <StatCard icon={FileText} label="Questions" value={String(form.questions.length)} />
        <StatCard
          icon={TrendingUp}
          label="Status"
          value={form.status === "published" ? "Live" : "Draft"}
        />
        <StatCard icon={BarChart2} label="This week" value={String(thisWeek)} sub={trend} />
      </div>

      <div className="glass-panel rounded-2xl p-6">
        <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-3">
          Submissions — last 30 days
        </div>
        <div className="h-24">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sparkData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <Bar dataKey="count" fill="var(--color-mocha)" radius={[3, 3, 0, 0]} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-cream)",
                  border: "1px solid var(--color-mocha)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelFormatter={(l) => String(l)}
                formatter={(v: number) => [v, "submissions"]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-latte to-mocha text-cream flex items-center justify-center">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
          <div className="font-display text-3xl text-espresso leading-none mt-1">{value}</div>
          {sub && (
            <div className="text-xs text-muted-foreground mt-0.5">{sub} vs last week</div>
          )}
        </div>
      </div>
    </div>
  );
}
