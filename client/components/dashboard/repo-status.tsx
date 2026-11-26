"use client";

import type { LucideIcon } from "lucide-react";
import { CircleCheck, Clock3, Loader2, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getRepoProgress, useIndexStatus } from "@/hooks/use-repos";
import type { IndexStatus, Repository } from "@/lib/api";
import { cn } from "@/lib/utils";

type StatusVariant =
  | "default"
  | "secondary"
  | "outline"
  | "destructive";

type StatusStyle = {
  label: string;
  icon: LucideIcon;
  variant: StatusVariant;
  className: string;
};

const STATUS_STYLES: Record<IndexStatus, StatusStyle> = {
  PENDING: {
    label: "Not indexed",
    icon: Clock3,
    variant: "secondary",
    className: "text-muted-foreground",
  },
  INDEXING: {
    label: "Indexing",
    icon: Loader2,
    variant: "default",
    className: "",
  },
  READY: {
    label: "Ready",
    icon: CircleCheck,
    variant: "outline",
    className: "border-primary/30 text-primary",
  },
  FAILED: {
    label: "Failed",
    icon: TriangleAlert,
    variant: "destructive",
    className: "",
  },
};

type RepoStatusData = Pick<
  Repository,
  "id" | "indexStatus" | "filesProcessed" | "filesTotal" | "chunkCount"
>;

type RepoStatusProps = {
  repo: RepoStatusData;
  showProgress?: boolean;
  poll?: boolean;
  className?: string;
};

function RepoStatusContent({
  repo,
  showProgress,
  className,
}: Omit<RepoStatusProps, "poll">) {
  const style = STATUS_STYLES[repo.indexStatus];
  const Icon = style.icon;
  const progress = getRepoProgress(repo);
  const isIndexing = repo.indexStatus === "INDEXING";

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge
          variant={style.variant}
          className={cn("gap-1", style.className)}
        >
          <Icon className={cn(isIndexing && "animate-spin")} aria-hidden="true" />
          {style.label}
        </Badge>
        {showProgress ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            {repo.filesProcessed.toLocaleString("en-US")} /{" "}
            {repo.filesTotal.toLocaleString("en-US")} files
          </span>
        ) : null}
      </div>

      {showProgress && (isIndexing || repo.indexStatus === "READY") ? (
        <div className="space-y-1">
          <Progress
            value={progress}
            aria-label={`Indexing progress for repository ${repo.id}`}
            className="gap-1"
          />
          <p className="text-xs text-muted-foreground">
            {progress}% complete
            {repo.chunkCount > 0
              ? ` · ${repo.chunkCount.toLocaleString("en-US")} chunks`
              : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function PollingRepoStatus({
  repo,
  showProgress,
  className,
}: Omit<RepoStatusProps, "poll">) {
  const { data: status } = useIndexStatus(repo.id);

  const liveRepo: RepoStatusData = status
    ? {
        ...repo,
        indexStatus: status.indexStatus,
        filesProcessed: status.filesProcessed,
        filesTotal: status.filesTotal,
        chunkCount: status.chunkCount,
      }
    : repo;

  return (
    <RepoStatusContent
      repo={liveRepo}
      showProgress={showProgress}
      className={className}
    />
  );
}

export function RepoStatus({
  repo,
  showProgress = true,
  poll = false,
  className,
}: RepoStatusProps) {
  if (poll && repo.indexStatus === "INDEXING") {
    return (
      <PollingRepoStatus
        repo={repo}
        showProgress={showProgress}
        className={className}
      />
    );
  }

  return (
    <RepoStatusContent
      repo={repo}
      showProgress={showProgress}
      className={className}
    />
  );
}

export default RepoStatus;
