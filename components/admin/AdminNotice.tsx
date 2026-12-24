import { cn } from "@/lib/utils";

export interface AdminNoticeProps {
  message: string | null;
  tone?: "success" | "error";
}

/** The result line after an admin action ("Saved", "Wrong password"). */
export default function AdminNotice({ message, tone = "success" }: AdminNoticeProps) {
  if (!message) return null;
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cn("rounded-xl p-4 text-small font-semibold", tone === "error" ? "bg-accent-pink/15" : "bg-primary/40")}>
      {message}
    </p>
  );
}
