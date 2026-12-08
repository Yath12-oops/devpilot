"use client";

import { AlertCircle, Database, Loader2, Play, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import {
  canStartIndexing,
  getRepoProgress,
  useIndexStatus,
  useRepository,
  useStartIndexing,
} from "@/hooks/use-repos";
import type { IndexStatusResponse, Repository } from "@/lib/api";

type IndexingStatusProps = {
  repositoryId: string;
};

export function IndexingStatus({ repositoryId }: IndexingStatusProps) {
  const repoQuery = useRepository(repositoryId);
  const statusQuery = useIndexStatus(repositoryId);
  const startIndexing = useStartIndexing();

  const repo: Repository | undefined = repoQuery.data;
  const status: IndexStatusResponse | undefined = statusQuery.data;

  const indexStatus = status?.indexStatus ?? repo?.indexStatus;
  const filesTotal = status?.filesTotal ?? repo?.filesTotal ?? 0;
  const filesProcessed = status?.filesProcessed ?? repo?.filesProcessed ?? 0;
  const chunkCount = status?.chunkCount ?? repo?.chunkCount ?? 0;
  const errorMessage = status?.errorMessage ?? repo?.errorMessage;
  const progress = getRepoProgress({
    indexStatus: indexStatus ?? "PENDING",
    filesTotal,
    filesProcessed,
  });
  const isStarting =
    startIndexing.isPending && startIndexing.variables === repositoryId;
  const canStart = canStartIndexing(indexStatus) && !isStarting;

  if (repoQuery.isPending && !repo) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Loader2 className="animate-spin" aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Loading repository</EmptyTitle>
          <EmptyDescription>Fetching the latest indexing status.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (repoQuery.isError || !repo) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircle aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Repository unavailable</EmptyTitle>
          <EmptyDescription>
            {repoQuery.error instanceof Error
              ? repoQuery.error.message
              : "Could not load repository status."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (indexStatus === "INDEXING") {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Loader2 className="animate-spin" aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Indexing {repo.fullName}</EmptyTitle>
          <EmptyDescription>
            DevPilot is preparing this repository for code search.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="w-full space-y-2">
            <Progress value={progress} aria-label="Repository indexing progress" />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{progress}% complete</span>
              <span className="tabular-nums">
                {filesProcessed.toLocaleString("en-US")} /{" "}
                {filesTotal.toLocaleString("en-US")} files
              </span>
            </div>
            {chunkCount > 0 ? (
              <p className="text-xs text-muted-foreground">
                {chunkCount.toLocaleString("en-US")} chunks created
              </p>
            ) : null}
          </div>
        </EmptyContent>
      </Empty>
    );
  }

  if (indexStatus === "FAILED") {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircle aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Indexing failed</EmptyTitle>
          <EmptyDescription>
            {errorMessage ?? "An unknown error occurred while indexing this repository."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            variant="outline"
            onClick={() => startIndexing.mutate(repositoryId)}
            disabled={isStarting}
          >
            {isStarting ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <RotateCcw aria-hidden="true" />
            )}
            {isStarting ? "Retrying..." : "Retry indexing"}
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (indexStatus === "READY") {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Database aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Repository ready</EmptyTitle>
          <EmptyDescription>
            {repo.fullName} is indexed and ready for questions.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <p className="text-xs text-muted-foreground">
            {chunkCount.toLocaleString("en-US")} chunks across{" "}
            {filesTotal.toLocaleString("en-US")} files
          </p>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Database aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Index this repository</EmptyTitle>
        <EmptyDescription>
          Index {repo.fullName} before asking questions so DevPilot can search its code.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          onClick={() => startIndexing.mutate(repositoryId)}
          disabled={!canStart}
        >
          {isStarting ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Play aria-hidden="true" />
          )}
          {isStarting ? "Starting..." : "Start indexing"}
        </Button>
        {statusQuery.isError ? (
          <p className="text-xs text-destructive">
            {statusQuery.error instanceof Error
              ? statusQuery.error.message
              : "Could not refresh indexing status."}
          </p>
        ) : null}
      </EmptyContent>
    </Empty>
  );
}