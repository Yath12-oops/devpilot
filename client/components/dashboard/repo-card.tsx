"use client";

import { ArrowUpRight, FolderGit2, GitBranch, Lock, Play } from "lucide-react";

import { IndexErrorAlert } from "@/components/dashboard/index-error-alert";
import { LanguageBadge } from "@/components/dashboard/language-badge";
import { RepoStatus } from "@/components/dashboard/repo-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { canStartIndexing, useStartIndexing } from "@/hooks/use-repos";
import type { Repository } from "@/lib/api";

export function RepoCard({ repository }: { repository: Repository }) {
  const startIndexing = useStartIndexing();
  const isStartingThisRepo =
    startIndexing.isPending && startIndexing.variables === repository.id;
  const canStart = canStartIndexing(repository.indexStatus) && !isStartingThisRepo;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex min-w-0 items-center gap-2">
          <FolderGit2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate">{repository.name}</span>
          {repository.isPrivate ? (
            <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Private repository" />
          ) : null}
        </CardTitle>
        <CardDescription className="truncate">
          {repository.fullName}
        </CardDescription>
        <CardAction>
          <LanguageBadge language={repository.language} />
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {repository.description ?? "No description provided for this repository."}
        </p>

        <RepoStatus repo={repository} poll />

        <IndexErrorAlert
          message={repository.errorMessage}
          onRetry={() => startIndexing.mutate(repository.id)}
          isRetrying={isStartingThisRepo}
        />

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
          <Badge variant="ghost" className="text-muted-foreground">
            <GitBranch aria-hidden="true" />
            {repository.defaultBranch}
          </Badge>

          <div className="flex items-center gap-2">
            {repository.htmlUrl ? (
              <Button
                variant="ghost"
                size="sm"
                render={
                  <a
                    href={repository.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                  />
                }
              >
                View
                <ArrowUpRight aria-hidden="true" />
              </Button>
            ) : null}
            {canStart ? (
              <Button
                size="sm"
                onClick={() => startIndexing.mutate(repository.id)}
                disabled={startIndexing.isPending}
              >
                {isStartingThisRepo ? (
                  <Play className="animate-pulse" aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
                {repository.indexStatus === "FAILED"
                  ? "Retry indexing"
                  : "Start indexing"}
              </Button>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default RepoCard;
