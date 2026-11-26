"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CircleCheck,
  FolderGit2,
  Sparkles,
  TriangleAlert,
} from "lucide-react";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { LanguageBadge } from "@/components/dashboard/language-badge";
import { RepoStatus } from "@/components/dashboard/repo-status";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-auth";
import { useRepos } from "@/hooks/use-repos";

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: number;
  hint: string;
  icon: typeof FolderGit2;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription className="flex items-center gap-2">
          <Icon aria-hidden="true" />
          {label}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1">
        <p className="font-heading text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

export function OverviewDashboard() {
  const { data: currentUser } = useCurrentUser();
  const reposQuery = useRepos();

  const repos = useMemo(() => reposQuery.data ?? [], [reposQuery.data]);
  const metrics = useMemo(
    () => ({
      total: repos.length,
      ready: repos.filter((repo) => repo.indexStatus === "READY").length,
      indexing: repos.filter((repo) => repo.indexStatus === "INDEXING").length,
      failed: repos.filter((repo) => repo.indexStatus === "FAILED").length,
    }),
    [repos],
  );

  const displayName =
    currentUser?.displayName || currentUser?.githubUsername || "there";

  return (
    <div className="flex flex-col gap-6">
      <DashboardHeader
        title={`Welcome back, ${displayName}`}
        description="Ask questions about your code and get answers grounded in your indexed GitHub repositories."
        actions={
          <Button size="sm" render={<Link href="/dashboard/repositories" />}>
            Manage repositories
            <ArrowUpRight aria-hidden="true" />
          </Button>
        }
      />

      {reposQuery.isError ? (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>Could not load your repositories</AlertTitle>
          <AlertDescription>
            {reposQuery.error instanceof Error
              ? reposQuery.error.message
              : "An unexpected error occurred."}
          </AlertDescription>
          <AlertAction>
            <Button
              size="xs"
              variant="outline"
              render={<Link href="/dashboard/repositories" />}
            >
              Open repositories
            </Button>
          </AlertAction>
        </Alert>
      ) : null}

      <section aria-label="Repository summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {reposQuery.isPending ? (
          Array.from({ length: 4 }, (_, index) => (
            <Card key={index} size="sm">
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-12" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <MetricCard
              label="Repositories"
              value={metrics.total}
              hint="Connected from GitHub"
              icon={FolderGit2}
            />
            <MetricCard
              label="Ready"
              value={metrics.ready}
              hint="Available for code questions"
              icon={CircleCheck}
            />
            <MetricCard
              label="Indexing"
              value={metrics.indexing}
              hint="Being prepared in the background"
              icon={Sparkles}
            />
            <MetricCard
              label="Needs attention"
              value={metrics.failed}
              hint="Repositories that failed to index"
              icon={TriangleAlert}
            />
          </>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent repositories</CardTitle>
            <CardDescription>
              The first repositories linked to your GitHub account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {reposQuery.isPending ? (
              Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-14 w-full" />
              ))
            ) : repos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No repositories yet. Sync them from the repositories page to get started.
              </p>
            ) : (
              repos.slice(0, 3).map((repository) => (
                <div
                  key={repository.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-background/40 p-4"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium">{repository.fullName}</p>
                      <LanguageBadge language={repository.language} />
                    </div>
                    <RepoStatus
                      repo={repository}
                      showProgress={false}
                      poll
                    />
                  </div>
                  {repository.htmlUrl ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      render={
                        <a
                          href={repository.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${repository.fullName} on GitHub`}
                        />
                      }
                    >
                      <ArrowUpRight aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>How DevPilot works</CardTitle>
            <CardDescription>
              Three steps from source code to grounded answers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              {
                title: "Connect GitHub",
                description: "Sign in and choose repositories to sync.",
              },
              {
                title: "Index code",
                description: "DevPilot chunks files and creates embeddings.",
              },
              {
                title: "Ask questions",
                description: "Get answers backed by relevant source files.",
              },
            ].map((step, index) => (
              <div key={step.title} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {index + 1}
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
              </div>
            ))}
            <div className="flex items-start gap-2 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
              <BookOpen className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>Indexing must finish before a repository can be queried.</p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

export default OverviewDashboard;
