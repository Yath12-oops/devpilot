"use client";

import { useMemo, useState } from "react";
import { FolderGit2, RefreshCw, Search, TriangleAlert } from "lucide-react";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { RepoCard } from "@/components/dashboard/repo-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useRefreshRepos, useRepos } from "@/hooks/use-repos";
import type { IndexStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

type RepoFilter = "all" | IndexStatus;

const FILTERS: { value: RepoFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "READY", label: "Ready" },
  { value: "INDEXING", label: "Indexing" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
];

export function RepoDashboard() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<RepoFilter>("all");
  const reposQuery = useRepos();
  const refreshRepos = useRefreshRepos();

  const repos = useMemo(() => reposQuery.data ?? [], [reposQuery.data]);
  const counts = useMemo<Record<RepoFilter, number>>(
    () => ({
      all: repos.length,
      PENDING: repos.filter((repo) => repo.indexStatus === "PENDING").length,
      INDEXING: repos.filter((repo) => repo.indexStatus === "INDEXING").length,
      READY: repos.filter((repo) => repo.indexStatus === "READY").length,
      FAILED: repos.filter((repo) => repo.indexStatus === "FAILED").length,
    }),
    [repos],
  );

  const filteredRepos = useMemo(() => {
    const term = search.trim().toLowerCase();

    return repos.filter((repo) => {
      if (filter !== "all" && repo.indexStatus !== filter) {
        return false;
      }

      if (!term) {
        return true;
      }

      return [repo.name, repo.fullName, repo.description, repo.language]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(term));
    });
  }, [filter, repos, search]);

  return (
    <div className="flex flex-col gap-6">
      <DashboardHeader
        title="Repositories"
        description="Sync your GitHub repositories and prepare them for AI-powered code search."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshRepos.mutate()}
            disabled={refreshRepos.isPending}
          >
            <RefreshCw
              className={cn(refreshRepos.isPending && "animate-spin")}
              aria-hidden="true"
            />
            {refreshRepos.isPending ? "Refreshing..." : "Refresh from GitHub"}
          </Button>
        }
      />

      {reposQuery.isError ? (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>Could not load repositories</AlertTitle>
          <AlertDescription>
            {reposQuery.error instanceof Error
              ? reposQuery.error.message
              : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search repositories..."
            aria-label="Search repositories"
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2" aria-label="Filter repositories by status">
          {FILTERS.map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={filter === item.value ? "default" : "outline"}
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span className="text-xs opacity-70">{counts[item.value]}</span>
            </Button>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {filteredRepos.length} of {repos.length} repositories
      </p>

      {reposQuery.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="flex flex-col gap-4 rounded-2xl bg-card p-6 ring-1 ring-foreground/10"
            >
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-8 w-1/2" />
            </div>
          ))}
        </div>
      ) : null}

      {!reposQuery.isPending && !reposQuery.isError && filteredRepos.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderGit2 aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>
              {repos.length === 0 ? "No repositories found" : "No matches"}
            </EmptyTitle>
            <EmptyDescription>
              {repos.length === 0
                ? "Refresh from GitHub to import the repositories available to your account."
                : "Try a different search term or status filter."}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {repos.length === 0 ? (
              <Button
                size="sm"
                onClick={() => refreshRepos.mutate()}
                disabled={refreshRepos.isPending}
              >
                <RefreshCw
                  className={cn(refreshRepos.isPending && "animate-spin")}
                  aria-hidden="true"
                />
                Sync repositories
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear filters
              </Button>
            )}
          </EmptyContent>
        </Empty>
      ) : null}

      {filteredRepos.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredRepos.map((repository) => (
            <RepoCard key={repository.id} repository={repository} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default RepoDashboard;
