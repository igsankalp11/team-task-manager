import type { TaskStatus, TaskPriority } from "@prisma/client";

const STATUS_STYLES: Record<TaskStatus, string> = {
  TODO: "bg-white text-muted border-line",
  IN_PROGRESS: "bg-amber-50 text-amber-900 border-amber-200",
  DONE: "bg-emerald-50 text-emerald-900 border-emerald-200",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "text-muted",
  MEDIUM: "text-ink",
  HIGH: "text-accent",
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span className={`text-[11px] font-medium uppercase tracking-wider ${PRIORITY_STYLES[priority]}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
