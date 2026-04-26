import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getForm, listResponses, useAuth, type FormDoc, type ResponseDoc } from "@/lib/nxtform";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { ResponseCharts } from "@/components/dashboard/ResponseCharts";
import { ResponsesTable } from "@/components/dashboard/ResponsesTable";
import { DashboardExport } from "@/components/dashboard/DashboardExport";

export const Route = createFileRoute("/dashboard/$id")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — NxtForm AI" }] }),
});

function Dashboard() {
  const { id } = Route.useParams();
  const { user, ready } = useAuth();
  const [form, setForm] = useState<FormDoc | undefined>();
  const [responses, setResponses] = useState<ResponseDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready || !user) return;
    getForm(id).then(async (f) => {
      setForm(f);
      if (f) setResponses(await listResponses(f.id));
      setLoading(false);
    });
  }, [id, ready, user]);

  if (ready && !user) return <Navigate to="/auth" />;
  if (loading) return null;

  if (!form) {
    return (
      <main className="px-4 sm:px-8 py-20 text-center">
        <p className="text-muted-foreground">Form not found.</p>
        <Link to="/workspace" className="mt-4 inline-block">
          <Button>Back to workspace</Button>
        </Link>
      </main>
    );
  }

  return (
    <main className="px-4 sm:px-8 pb-20">
      <div className="mx-auto max-w-6xl space-y-6 mt-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <Link
              to="/workspace"
              search={{ form: form.id }}
              className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to builder
            </Link>
            <h1 className="font-display text-5xl text-espresso mt-2">{form.title}</h1>
            <p className="text-sm text-muted-foreground">{form.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <DashboardExport form={form} responses={responses} />
            {form.status === "published" && (
              <a href={`/forms/${form.slug}`} target="_blank" rel="noreferrer">
                <Button variant="outline" className="rounded-xl border-mocha/25">
                  Open public form <ExternalLink className="ml-2 h-3.5 w-3.5" />
                </Button>
              </a>
            )}
          </div>
        </div>

        <DashboardStats form={form} responses={responses} />
        <ResponseCharts form={form} responses={responses} />
        <ResponsesTable form={form} responses={responses} />
      </div>
    </main>
  );
}
