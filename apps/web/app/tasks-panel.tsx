
"use client";

import { useCallback, useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3003";

type RelatedRecord = {
  id: string;
  name?: string;
  title?: string;
};

type Task = {
  id: string;
  title: string;
  description?: string | null;
  dueDate: string;
  status: "PENDING" | "COMPLETED" | "CANCELLED";
  lead?: RelatedRecord | null;
  contact?: RelatedRecord | null;
  deal?: RelatedRecord | null;
  assignedTo?: { name?: string; email?: string } | null;
};

type Lead = { id: string; name: string };
type Contact = { id: string; name: string };
type Deal = { id: string; title: string };

export default function TasksPanel({ token }: { token: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [leadId, setLeadId] = useState("");
  const [contactId, setContactId] = useState("");
  const [dealId, setDealId] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const loadTasks = useCallback(async () => {
    try {
      const responses = await Promise.all([
        fetch(`${API_URL}/tasks`, { headers }),
        fetch(`${API_URL}/leads?page=1&limit=100`, { headers }),
        fetch(`${API_URL}/contacts`, { headers }),
        fetch(`${API_URL}/deals`, { headers }),
      ]);

      const [taskRes, leadRes, contactRes, dealRes] = responses;

      for (const response of responses) {
        if (!response.ok) {
          throw new Error("Unable to load CRM records.");
        }
      }

      const taskData = await taskRes.json();
      const leadData = await leadRes.json();
      const contactData = await contactRes.json();
      const dealData = await dealRes.json();

      setTasks(Array.isArray(taskData) ? taskData : []);
      setLeads(Array.isArray(leadData.items) ? leadData.items : []);
      setContacts(Array.isArray(contactData) ? contactData : []);
      setDeals(Array.isArray(dealData) ? dealData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load tasks.");
    }
  }, [token]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  async function createTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!leadId && !contactId && !dealId) {
      setError("Please link this task to a Lead, Contact, or Deal.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/tasks`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          title,
          description: description || undefined,
          dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
          leadId: leadId || undefined,
          contactId: contactId || undefined,
          dealId: dealId || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Task creation failed.");
      }

      setTitle("");
      setDescription("");
      setDueDate("");
      setLeadId("");
      setContactId("");
      setDealId("");
      setMessage("Task created successfully.");

      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Task creation failed.");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id: string, status: Task["status"]) {
    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/tasks/${id}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Status update failed.");
      }

      setMessage("Task status updated successfully.");
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    }
  }

  const pendingCount = tasks.filter((task) => task.status === "PENDING").length;
  const completedCount = tasks.filter(
    (task) => task.status === "COMPLETED"
  ).length;

  const overdueCount = tasks.filter(
    (task) =>
      task.status === "PENDING" &&
      new Date(task.dueDate).getTime() < Date.now()
  ).length;

  function linkedRecord(task: Task) {
    return (
      task.lead?.name ||
      task.contact?.name ||
      task.deal?.title ||
      "CRM Record"
    );
  }

  return (
    <section id="tasks-summary" className="mt-6 space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Tasks & Follow-ups
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Create follow-up tasks and track their progress.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-blue-50 p-4">
          <p className="text-sm text-slate-600">Pending Tasks</p>
          <p className="mt-1 text-2xl font-bold text-blue-700">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-lg bg-green-50 p-4">
          <p className="text-sm text-slate-600">Completed Tasks</p>
          <p className="mt-1 text-2xl font-bold text-green-700">
            {completedCount}
          </p>
        </div>

        <div className="rounded-lg bg-red-50 p-4">
          <p className="text-sm text-slate-600">Overdue Tasks</p>
          <p className="mt-1 text-2xl font-bold text-red-700">
            {overdueCount}
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 p-5">
        <h3 className="mb-4 text-lg font-semibold text-slate-900">
          Create Follow-up Task
        </h3>

        <form onSubmit={createTask} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Task Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Call customer for project update"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add task details..."
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Due Date
            </label>
            <input
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Link Lead
              </label>
              <select
                value={leadId}
                onChange={(e) => setLeadId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">No Lead</option>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Link Contact
              </label>
              <select
                value={contactId}
                onChange={(e) => setContactId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">No Contact</option>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Link Deal
              </label>
              <select
                value={dealId}
                onChange={(e) => setDealId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">No Deal</option>
                {deals.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    {deal.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Select at least one Lead, Contact, or Deal.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Task"}
          </button>
        </form>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </p>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            All Tasks ({tasks.length})
          </h3>

          <button
            type="button"
            onClick={loadTasks}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {tasks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No tasks available yet.
          </p>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <h4 className="font-semibold text-slate-900">
                    {task.title}
                  </h4>

                  {task.description && (
                    <p className="mt-1 text-sm text-slate-600">
                      {task.description}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-slate-500">
                    Linked to: {linkedRecord(task)}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Due: {new Date(task.dueDate).toLocaleString()}
                  </p>

                  {task.assignedTo?.email && (
                    <p className="mt-1 text-xs text-slate-500">
                      Assigned to: {task.assignedTo.email}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    Status
                  </span>

                  <select
                    value={task.status}
                    onChange={(e) =>
                      updateStatus(task.id, e.target.value as Task["status"])
                    }
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
