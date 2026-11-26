import { Loader2, RefreshCw, TriangleAlert } from "lucide-react";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type IndexErrorAlertProps = {
  message: string | null | undefined;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
};

export function IndexErrorAlert({
  message,
  onRetry,
  isRetrying = false,
  className,
}: IndexErrorAlertProps) {
  if (!message?.trim()) {
    return null;
  }

  return (
    <Alert variant="destructive" className={cn(className)}>
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>Indexing failed</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
      {onRetry ? (
        <AlertAction>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={onRetry}
            disabled={isRetrying}
          >
            {isRetrying ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            {isRetrying ? "Retrying" : "Retry"}
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  );
}

export default IndexErrorAlert;
