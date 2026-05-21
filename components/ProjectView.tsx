"use client";

import { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Role, TaskStatus, TaskPriority } from "@prisma/client";
import { StatusBadge, PriorityBadge } from "./StatusBadge";
import { TaskModal } from "./TaskModal";
import { MemberModal } from "./MemberModal";

type UserMini = { id: string; name: string; email: string };
type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeId: string | null;
  createdById: string;
  assignee: UserMini | null;
  createdBy: UserMini;
};
type Member = {
  id: string;
  userId: string;
  role: Role;
  user: UserMini;
};
type Project = {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  owner: UserMini;
  members: Member[];
  tasks: Task[];
};

const STATUS_COLS: { key: TaskStatus; label: string }[] = [
  { key: "TODO", label: "To do" },
  { key: "IN_PROGRESS", label: "In progress" },
  { key: "DONE", label: "Done" },
];

function fmt(d: string | null) {
  if (!d) return null;
  const date = new Date(d);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function isOverdue(d: string | null, status: TaskStatus) {
  if (!d || status === "DONE") return false;
  return new Date(d).getTime() < Date.now();
}

export function ProjectView({
  initialProject,
  currentUserId,
  myRole,
}: {
  initialProject: Project;
  currentUserId: string;
  myRole: Role;
}) {
  const router = useRouter();
  const [project, setProject] = useState<Project>(initialProject);
  const [pending, startTransition] = useTransition();
  const [taskModal, setTaskModal] = useState<{ open: boolean; task: Task | null }>({
    open: false,
    task: null,
  });
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = myRole === "ADMIN";
  const isOwner = project.ownerId === currentUserId;

  const tasksByStatus = useMemo(() => {
    const groups: Record<TaskStatus, Task[]> = { TODO: [], IN_PROGRESS: [], DONE: [] };
    for (const t of project.tasks) groups[t.status].push(t);
    return groups;
  }, [project.tasks]);

  function canEditTask(t: Task) {
    return isAdmin || t.createdById === currentUserId || t.assigneeId === currentUserId;
  }

  async function refreshProject() {
    const res = await fetch(`/api/projects/${project.id}`);
    if (res.ok) {
      const data = await res.json();
      setProject(data.project);
    }
  }

  async function updateTaskStatus(task: Task, status: TaskStatus) {
    setError(null);
    // optimistic
    setProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) => (t.id === task.id ? { ...t, status } : t)),
    }));
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Could not update task");
      await refreshProject();
    } else {
      router.refresh();
    }
  }

  async function deleteTask(task: Task) {
    if (!confirm(`Delete task "${task.title}"?`)) return;
    const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    if (res.ok) {
      setProject((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== task.id) }));
      router.refresh();
    } else {
      const d = await res.json();
      setError(d.error || "Could not delete task");
    }
  }

  async function changeRole(member: Member, role: Role) {
    const res = await fetch(`/api/projects/${project.id}/members/${member.userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      const data = await res.json();
      setProject((p) => ({
        ...p,
        members: p.members.map((m) => (m.id === member.id ? data.member : m)),
      }));
    } else {
      const d = await res.json();
      setError(d.error || "Could not change role");
    }
  }

  async function removeMember(member: Member) {
    if (!confirm(`Remove ${member.user.name} from this project?`)) return;
    const res = await fetch(`/api/projects/${project.id}/members/${member.userId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProject((p) => ({ ...p, members: p.members.filter((m) => m.id !== member.id) }));
    } else {
      const d = await res.json();
      setError(d.error || "Could not remove member");
    }
  }

  async function deleteProject() {
    if (!confirm(`Delete project "${project.name}"? This removes ALL tasks and members.`))
      return;
    const res = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/projects");
      router.refresh();
    } else {
      const d = await res.json();
      setError(d.error || "Could not delete project");
    }
  }

  return (
    <div className="mt-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-2">
        <div>
          <h1 className="serif text-4xl">{project.name}</h1>
          <p className="text-sm text-muted mt-1">
            Owned by {project.owner.name}
            <span className="mx-2">·</span>
            You are{" "}
            <span className={isAdmin ? "text-accent font-medium" : ""}>
              {myRole.toLowerCase()}
            </span>
          </p>
        </div>
        <button onClick={() => setTaskModal({ open: true, task: null })} className="btn-primary">
          + New task
        </button>
      </div>
      {project.description && (
        <p className="text-muted max-w-2xl mt-3">{project.description}</p>
      )}

      {error && (
        <div className="mt-4 text-sm text-accent border border-accent/30 bg-accent/5 rounded-md px-3 py-2">
          {error}
        </div>
      )}

      {/* Kanban */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
        {STATUS_COLS.map((col) => (
          <div key={col.key} className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium uppercase tracking-wider text-muted">
                {col.label}
              </h3>
              <span className="text-xs text-muted">{tasksByStatus[col.key].length}</span>
            </div>
            <div className="space-y-2 min-h-[40px]">
              {tasksByStatus[col.key].length === 0 ? (
                <p className="text-xs text-muted italic py-2">Nothing here.</p>
              ) : (
                tasksByStatus[col.key].map((task) => (
                  <article
                    key={task.id}
                    className="bg-paper border border-line rounded-md p-3 hover:border-ink transition group"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <button
                        onClick={() =>
                          canEditTask(task) && setTaskModal({ open: true, task })
                        }
                        className="text-left font-medium text-ink hover:text-accent text-sm flex-1"
                        disabled={!canEditTask(task)}
                      >
                        {task.title}
                      </button>
                      <PriorityBadge priority={task.priority} />
                    </div>
                    {task.description && (
                      <p className="text-xs text-muted line-clamp-2 mb-2">{task.description}</p>
                    )}
                    <div className="flex items-center justify-between text-xs text-muted mt-2">
                      <div className="flex items-center gap-2">
                        {task.assignee ? (
                          <span title={task.assignee.email}>{task.assignee.name}</span>
                        ) : (
                          <span className="italic">Unassigned</span>
                        )}
                        {task.dueDate && (
                          <>
                            <span>·</span>
                            <span className={isOverdue(task.dueDate, task.status) ? "text-accent font-medium" : ""}>
                              {fmt(task.dueDate)}
                            </span>
                          </>
                        )}
                      </div>
                      {canEditTask(task) && (
                        <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-1">
                          <select
                            value={task.status}
                            onChange={(e) =>
                              updateTaskStatus(task, e.target.value as TaskStatus)
                            }
                            onClick={(e) => e.stopPropagation()}
                            className="text-[10px] bg-white border border-line rounded px-1 py-0.5"
                            disabled={pending}
                          >
                            <option value="TODO">To do</option>
                            <option value="IN_PROGRESS">In progress</option>
                            <option value="DONE">Done</option>
                          </select>
                          <button
                            onClick={() => deleteTask(task)}
                            className="text-accent hover:text-accent-hover text-xs px-1"
                            title="Delete task"
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Members */}
      <section className="card p-6 mt-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="serif text-2xl">Team</h2>
          {isAdmin && (
            <button onClick={() => setMemberModalOpen(true)} className="btn-secondary text-xs !py-1.5">
              + Add member
            </button>
          )}
        </div>
        <ul className="divide-y divide-line -mx-6">
          {project.members.map((m) => {
            const isProjectOwner = m.userId === project.ownerId;
            const isMe = m.userId === currentUserId;
            return (
              <li key={m.id} className="px-6 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-ink">
                    {m.user.name}
                    {isMe && <span className="text-xs text-muted ml-2">(you)</span>}
                    {isProjectOwner && (
                      <span className="text-[10px] uppercase tracking-wider text-accent ml-2 border border-accent/30 px-1.5 py-0.5 rounded">
                        owner
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted">{m.user.email}</div>
                </div>
                <div className="flex items-center gap-3">
                  {isAdmin && !isProjectOwner ? (
                    <select
                      value={m.role}
                      onChange={(e) => changeRole(m, e.target.value as Role)}
                      className="text-xs bg-white border border-line rounded px-2 py-1"
                    >
                      <option value="MEMBER">Member</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  ) : (
                    <span className="text-xs uppercase tracking-wider text-muted">
                      {m.role.toLowerCase()}
                    </span>
                  )}
                  {isAdmin && !isProjectOwner && (
                    <button
                      onClick={() => removeMember(m)}
                      className="text-xs text-muted hover:text-accent"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Danger zone — only project owner */}
      {isOwner && (
        <section className="card p-6 mt-6 border-accent/30">
          <h2 className="serif text-xl mb-2">Danger zone</h2>
          <p className="text-sm text-muted mb-3">
            Deleting the project removes all tasks and member assignments. This can't be undone.
          </p>
          <button onClick={deleteProject} className="btn-danger">
            Delete project
          </button>
        </section>
      )}

      {/* Modals */}
      {taskModal.open && (
        <TaskModal
          projectId={project.id}
          members={project.members}
          task={taskModal.task}
          onClose={() => setTaskModal({ open: false, task: null })}
          onSaved={async () => {
            setTaskModal({ open: false, task: null });
            await refreshProject();
            router.refresh();
          }}
        />
      )}
      {memberModalOpen && (
        <MemberModal
          projectId={project.id}
          existingMemberIds={project.members.map((m) => m.userId)}
          onClose={() => setMemberModalOpen(false)}
          onAdded={async () => {
            setMemberModalOpen(false);
            await refreshProject();
          }}
        />
      )}
    </div>
  );
}
