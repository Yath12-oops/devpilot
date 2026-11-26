import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const LANGUAGE_COLORS: Record<string, string> = {
  C: "bg-slate-500",
  "C#": "bg-purple-500",
  "C++": "bg-pink-500",
  CSS: "bg-sky-500",
  Dart: "bg-cyan-500",
  Go: "bg-teal-500",
  HTML: "bg-orange-500",
  Java: "bg-orange-500",
  JavaScript: "bg-yellow-400",
  Kotlin: "bg-violet-500",
  PHP: "bg-indigo-500",
  Python: "bg-emerald-500",
  Ruby: "bg-red-500",
  Rust: "bg-amber-600",
  Scala: "bg-rose-500",
  Shell: "bg-lime-500",
  Swift: "bg-orange-400",
  TypeScript: "bg-blue-500",
};

function getLanguageColor(language: string) {
  return LANGUAGE_COLORS[language] ?? "bg-muted-foreground";
}

export function LanguageBadge({
  language,
  className,
}: {
  language: string | null;
  className?: string;
}) {
  if (!language) {
    return (
      <Badge variant="outline" className={cn("text-muted-foreground", className)}>
        Unknown language
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={cn("gap-1.5", className)}>
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0 rounded-full", getLanguageColor(language))}
      />
      {language}
    </Badge>
  );
}

export default LanguageBadge;
