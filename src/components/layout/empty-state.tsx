import { Inbox, type LucideIcon } from "lucide-react";

/** Friendly placeholder for "no data": muted icon and one line of text. */
export function EmptyState({
  message,
  icon: Icon = Inbox,
}: {
  message: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex h-full min-h-32 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
      <Icon className="size-6 opacity-60" aria-hidden />
      <p>{message}</p>
    </div>
  );
}
