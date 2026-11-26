"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
    api,
    type IndexStatus,
    type IndexStatusResponse,
    type Repository,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { toast } from "@/components/ui/toast";

const INDEXING_POLL_MS = 2000;

export function useRepos() {
    return useQuery({
        queryKey: queryKeys.repos.list(),
        queryFn: async () => {
            const repos = await api.listRepos(false);
            if (repos.length === 0) {
                return api.listRepos(true);
            }
            return repos;
        },
    });
}

export function useRepository(id: string) {
    return useQuery({
        queryKey: queryKeys.repos.detail(id),
        queryFn: () => api.getRepo(id),
        enabled: Boolean(id),
    });
}

export function useIndexStatus(id: string) {
    const queryClient = useQueryClient();

    return useQuery({
        queryKey: queryKeys.repos.status(id),
        queryFn: async () => {
            const status = await api.indexStatus(id);

            queryClient.setQueryData<Repository>(
                queryKeys.repos.detail(id),
                (prev) =>
                    prev
                        ? {
                              ...prev,
                              indexStatus: status.indexStatus,
                              filesTotal: status.filesTotal,
                              filesProcessed: status.filesProcessed,
                              chunkCount: status.chunkCount,
                              indexedAt: status.indexedAt,
                              errorMessage: status.errorMessage,
                          }
                        : prev
            );

            return status;
        },
        enabled: Boolean(id),
        refetchInterval: (query) =>
            query.state.data?.indexStatus === "INDEXING"
                ? INDEXING_POLL_MS
                : false,
    });
}

export function canStartIndexing(status: IndexStatus | undefined) {
    return status !== "INDEXING" && status !== "READY";
}

export function useStartIndexing() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => api.startIndex(id),
        onSuccess: (repo) => {
            queryClient.setQueryData(queryKeys.repos.detail(repo.id), repo);
            queryClient.invalidateQueries({ queryKey: queryKeys.repos.list() });
            queryClient.invalidateQueries({
                queryKey: queryKeys.repos.status(repo.id),
            });

            toast.add({
                title: "Indexing started",
                description: `Indexing ${repo.fullName}. This may take a few minutes.`,
                type: "info",
            });
        },
        onError: (error: Error) => {
            toast.add({
                title: "Failed to start indexing",
                description: error.message,
                type: "error",
            });
        },
    });
}

export function useRefreshRepos() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => api.listRepos(true),
        onSuccess: (repos) => {
            queryClient.setQueryData(queryKeys.repos.list(), repos);

            toast.add({
                title: "Repositories refreshed",
                description: `Synced ${repos.length} ${repos.length === 1 ? "repository" : "repositories"} from GitHub.`,
                type: "success",
            });
        },
        onError: (error: Error) => {
            toast.add({
                title: "Failed to refresh repositories",
                description: error.message,
                type: "error",
            });
        },
    });
}

export function getRepoProgress(
    repo:
        | Pick<Repository, "indexStatus" | "filesProcessed" | "filesTotal">
        | Pick<IndexStatusResponse, "indexStatus" | "filesProcessed" | "filesTotal">
): number {
    if (repo.indexStatus === "READY") return 100;
    if (repo.indexStatus === "FAILED") return 0;
    if (!repo.filesTotal) return 0;

    return Math.min(
        100,
        Math.max(0, Math.round((repo.filesProcessed / repo.filesTotal) * 100))
    );
}
