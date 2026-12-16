
"use client";

import { FormEvent, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3003";

type Lead = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  companyName?: string | null;
  source: string;
  status: string;
  priority: string;
  notes?: string | null;
};

const initialForm = {
  name: "",
  email: "",
  phone: "",
  companyName: "",
  source: "WEBSITE",
  status: "NEW",
  priority: "MEDIUM",
  notes: "",
};

const fieldClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500";

export default function LeadsPanel({ token }: { token: string }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [aiLeadId, setAiLeadId] = useState("");
  const [aiLoading, setAiLoading] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiSummary, setAiSummary] = useState("");
  const [emailRecipient, setEmailRecipient] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");

  async function generateAiSummary(lead: Lead) {
    setAiLeadId(lead.id);
    setAiLoading("summary");
    setAiError("");
    setAiSummary("");

    try {
      const response = await fetch(`${API_URL}/ai/leads/${lead.id}/summary`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "AI summary generation failed.");
      }

      setAiSummary(result.summary || "");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "AI summary failed.");
    } finally {
      setAiLoading("");
    }
  }

  async function generateEmailDraft(lead: Lead) {
    setAiLeadId(lead.id);
    setAiLoading("email");
    setAiError("");
    setEmailRecipient("");
    setEmailSubject("");
    setEmailBody("");

    try {
      const response = await fetch(`${API_URL}/ai/leads/${lead.id}/email-draft`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Email draft generation failed.");
      }

      setEmailRecipient(result.recipient || lead.email || "");
      setEmailSubject(result.subject || "");
      setEmailBody(result.body || "");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Email draft failed.");
    } finally {
      setAiLoading("");
    }
  }

  async function loadLeads() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "8",
      });

      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (sourceFilter) params.set("source", sourceFilter);

      const response = await fetch(`${API_URL}/leads?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Leads load nahi ho sakin.");
      }

      setLeads(result.items || []);
      setTotal(result.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading leads.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLeads();
  }, [token, page, search, statusFilter, sourceFilter]);

  function openCreateForm() {
    setEditingId("");
    setForm(initialForm);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(lead: Lead) {
    setEditingId(lead.id);
    setForm({
      name: lead.name || "",
      email: lead.email || "",
      phone: lead.phone || "",
      companyName: lead.companyName || "",
      source: lead.source || "OTHER",
      status: lead.status || "NEW",
      priority: lead.priority || "MEDIUM",
      notes: lead.notes || "",
    });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  async function saveLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const url = editingId
        ? `${API_URL}/leads/${editingId}`
        : `${API_URL}/leads`;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(", ")
            : result.message || "Lead save nahi hui."
        );
      }

      setShowForm(false);
      setForm(initialForm);
      setEditingId("");
      setMessage(editingId ? "Lead successfully updated." : "Lead successfully created.");
      setPage(1);
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function archiveLead(id: string) {
    if (!window.confirm("Kya aap is lead ko archive karna chahte hain?")) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/leads/${id}/archive`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Lead archive nahi hui.");
      }

      setMessage("Lead successfully archived.");
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Archive failed.");
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 8));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Lead Management</h2>
          <p className="mt-1 text-sm text-slate-500">
            Create, search, update and archive CRM leads.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + Add Lead
        </button>
      </div>

      {message && (
        <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {showForm && (
        <form onSubmit={saveLead} className="mt-5 rounded-xl border border-blue-200 bg-blue-50/50 p-5">
          <h3 className="mb-4 font-semibold text-slate-900">
            {editingId ? "Edit Lead" : "Create New Lead"}
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Lead Name *
              <input
                required
                className={fieldClass + " mt-1"}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter full name"
              />
            </label>

            <label className="text-sm font-medium">
              Email
              <input
                type="email"
                className={fieldClass + " mt-1"}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
              />
            </label>

            <label className="text-sm font-medium">
              Phone
              <input
                className={fieldClass + " mt-1"}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Phone number"
              />
            </label>

            <label className="text-sm font-medium">
              Company
              <input
                className={fieldClass + " mt-1"}
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="Company name"
              />
            </label>

            <label className="text-sm font-medium">
              Source *
              <select
                required
                className={fieldClass + " mt-1"}
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              >
                <option value="WEBSITE">Website</option>
                <option value="REFERRAL">Referral</option>
                <option value="SOCIAL_MEDIA">Social Media</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label className="text-sm font-medium">
              Status
              <select
                className={fieldClass + " mt-1"}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="CONVERTED">Converted</option>
                <option value="LOST">Lost</option>
              </select>
            </label>

            <label className="text-sm font-medium">
              Priority
              <select
                className={fieldClass + " mt-1"}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </label>

            <label className="text-sm font-medium sm:col-span-2">
              Notes
              <textarea
                rows={3}
                className={fieldClass + " mt-1"}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Additional lead information"
              />
            </label>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Update Lead" : "Create Lead"}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <input
          className={fieldClass}
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        <select
          className={fieldClass}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="NEW">New</option>
          <option value="CONTACTED">Contacted</option>
          <option value="QUALIFIED">Qualified</option>
          <option value="CONVERTED">Converted</option>
          <option value="LOST">Lost</option>
        </select>

        <select
          className={fieldClass}
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Sources</option>
          <option value="WEBSITE">Website</option>
          <option value="REFERRAL">Referral</option>
          <option value="SOCIAL_MEDIA">Social Media</option>
          <option value="OTHER">Other</option>
        </select>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-3">Lead</th>
              <th className="px-3 py-3">Company</th>
              <th className="px-3 py-3">Source</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Priority</th>
              <th className="px-3 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id} className="border-t border-slate-100">
                <td className="px-3 py-3">
                  <p className="font-medium">{lead.name}</p>
                  <p className="text-xs text-slate-500">{lead.email || "No email"}</p>
                </td>
                <td className="px-3 py-3">{lead.companyName || "â€”"}</td>
                <td className="px-3 py-3">{lead.source.replaceAll("_", " ")}</td>
                <td className="px-3 py-3">{lead.status.replaceAll("_", " ")}</td>
                <td className="px-3 py-3">{lead.priority}</td>
                <td className="px-3 py-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditForm(lead)}
                      className="text-blue-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => generateAiSummary(lead)}
                      disabled={aiLoading !== ""}
                      className="text-purple-600 hover:underline disabled:opacity-50"
                    >
                      AI Summary
                    </button>
                    <button
                      onClick={() => generateEmailDraft(lead)}
                      disabled={aiLoading !== ""}
                      className="text-indigo-600 hover:underline disabled:opacity-50"
                    >
                      Email Draft
                    </button>
                    <button
                      onClick={() => archiveLead(lead.id)}
                      className="text-red-600 hover:underline"
                    >
                      Archive
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {!loading && leads.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                  No leads found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {aiError && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{aiError}</p>
      )}

      {aiLoading && (
        <p className="mt-4 text-sm text-purple-600">Generating AI content...</p>
      )}

      {aiSummary && (
        <div className="mt-5 rounded-xl border border-purple-200 bg-purple-50 p-5">
          <h3 className="font-semibold text-purple-900">AI Lead Summary</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{aiSummary}</p>
        </div>
      )}

      {emailBody && (
        <div className="mt-5 space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-5">
          <h3 className="font-semibold text-indigo-900">AI Email Draft (Editable)</h3>
          <label className="block text-sm font-medium">Recipient
            <input className={fieldClass + " mt-1"} value={emailRecipient} readOnly />
          </label>
          <label className="block text-sm font-medium">Subject
            <input className={fieldClass + " mt-1"} value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
          </label>
          <label className="block text-sm font-medium">Email Body
            <textarea rows={7} className={fieldClass + " mt-1"} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} />
          </label>
          <p className="text-xs text-slate-500">Review and edit this draft before using it. This CRM does not send emails automatically.</p>
        </div>
      )}
      {loading && <p className="mt-3 text-sm text-blue-600">Loading leads...</p>}

      <div className="mt-4 flex items-center justify-between text-sm">
        <p className="text-slate-500">
          {total} total leads Â· Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage(page - 1)}
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            disabled={page >= totalPages || loading}
            onClick={() => setPage(page + 1)}
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}


