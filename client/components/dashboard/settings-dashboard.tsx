"use client";

import { LogOut, ShieldCheck } from "lucide-react";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser, useLogout } from "@/hooks/use-auth";
import { getApiBaseUrl } from "@/lib/api";

function getInitials(name?: string | null) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];

  if (parts.length === 0) {
    return "DP";
  }

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={`break-all text-sm ${mono ? "font-mono text-xs" : "font-medium"}`}>
        {value}
      </dd>
    </div>
  );
}

export function SettingsDashboard() {
  const { data: currentUser, isPending, isError, error } = useCurrentUser();
  const logout = useLogout();

  const displayName =
    currentUser?.displayName || currentUser?.githubUsername || "Account";
  const handle = currentUser?.githubUsername
    ? `@${currentUser.githubUsername}`
    : "GitHub handle unavailable";

  return (
    <div className="flex flex-col gap-6">
      <DashboardHeader
        title="Settings"
        description="Review the GitHub identity and workspace configuration used by DevPilot."
      />

      {isError ? (
        <Alert variant="destructive">
          <AlertTitle>Could not load your account</AlertTitle>
          <AlertDescription>
            {error instanceof Error
              ? error.message
              : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>GitHub account</CardTitle>
            <CardDescription>
              This identity is used to read and index your repositories.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {isPending ? (
              <div className="flex items-center gap-4">
                <Skeleton className="size-10 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Avatar size="lg">
                  {currentUser?.avatarUrl ? (
                    <AvatarImage src={currentUser.avatarUrl} alt={displayName} />
                  ) : null}
                  <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium">{displayName}</p>
                  <p className="truncate text-sm text-muted-foreground">{handle}</p>
                </div>
              </div>
            )}

            <Separator />

            <dl className="space-y-4">
              <InfoRow
                label="User ID"
                value={currentUser?.id ?? "Unavailable"}
                mono
              />
              <InfoRow
                label="GitHub ID"
                value={
                  currentUser ? String(currentUser.githubId) : "Unavailable"
                }
                mono
              />
            </dl>
          </CardContent>

          <CardFooter>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              <LogOut aria-hidden="true" />
              {logout.isPending ? "Signing out..." : "Sign out"}
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workspace configuration</CardTitle>
            <CardDescription>
              Connection details for this DevPilot instance.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <dl className="space-y-4">
              <InfoRow label="API endpoint" value={getApiBaseUrl()} mono />
              <InfoRow label="Authentication" value="GitHub OAuth2 session" />
              <InfoRow label="Repository source" value="GitHub REST API" />
            </dl>

            <Separator />

            <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-4">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-medium">Encrypted access token</p>
                <p className="text-sm text-muted-foreground">
                  Your GitHub token is encrypted at rest on the backend.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Indexing lifecycle</CardTitle>
          <CardDescription>
            Repository status updates as DevPilot prepares code for retrieval.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Badge variant="secondary">Pending</Badge>
          <Badge>Indexing</Badge>
          <Badge variant="outline">Ready</Badge>
          <Badge variant="destructive">Failed</Badge>
        </CardContent>
      </Card>
    </div>
  );
}

export default SettingsDashboard;
