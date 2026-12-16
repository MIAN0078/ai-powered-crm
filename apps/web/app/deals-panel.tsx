
"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3003";

const STAGES = [
  "NEW_OPPORTUNITY",
  "IN_DISCUSSION",
  "PROPOSAL",
  "NEGOTIATION",
  "WON",
  "LOST",
];

type Deal = {
  id: string;
  title: string;
  value: string | number;
  stage: string;
  expectedCloseDate?: string | null;
  lead?: { name: string } | null;
  company?: { name: string } | null;
  contact?: { name: string } | null;
  assignedTo?: { name: string } | null;
  stageHistory?: {
    id: string;
    fromStage?: string | null;
    toStage: string;
    changedAt: string;
  }[];
};

type Option = {
  id: string;
  name: string;
};

type Props = {
  token: string;
  role: string;
};

export default function DealsPanel({ token, role }: Props) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [leads, setLeads] = useState<Option[]>([]);
  const [companies, setCompanies] = useState<Option[]>([]);
  const [contacts, setContacts] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [value, setValue] = useState("");
  const [expectedCloseDate, setExpectedCloseDate] = useState("");
  const [leadId, setLeadId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [contactId, setContactId] = useState("");

  async function loadDeals() {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      const [dealRes, leadRes, companyRes, contactRes] = await Promise.all([
        fetch(`${API_URL}/deals`, { headers }),
        fetch(`${API_URL}/leads?page=1&limit=100`, { headers }),
        fetch(`${API_URL}/companies`, { headers }),
        fetch(`${API_URL}/contacts`, { headers }),
      ]);

      if (![dealRes, leadRes, companyRes, contactRes].every((r) => r.ok)) {
        throw new Error("CRM data load nahi ho saka.");
      }

      const [dealData, leadData, companyData, contactData] =
        await Promise.all([
          dealRes.json(),
          leadRes.json(),
          companyRes.json(),
          contactRes.json(),
        ]);

      setDeals(Array.isArray(dealData) ? dealData : []);
      setLeads(leadData.items || []);
      setCompanies(Array.isArray(companyData) ? companyData : []);
      setContacts(Array.isArray(contactData) ? contactData : []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Data load error.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadDeals();
  }, [token]);

  async function createDeal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!leadId && !companyId && !contactId) {
      setMessage("Deal ko Lead, Company ya Contact se link karein.");
      return;
    }

    if (!title.trim() || value === "" || !Number.isFinite(Number(value)) || Number(value) < 0) {
      setMessage("Valid deal title aur value enter karein.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/deals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          value: Number(value),
          expectedCloseDate: expectedCloseDate || undefined,
          leadId: leadId || undefined,
          companyId: companyId || undefined,
          contactId: contactId || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Deal create nahi hui.");
      }

      setTitle("");
      setValue("");
      setExpectedCloseDate("");
      setLeadId("");
      setCompanyId("");
      setContactId("");
      setMessage("Deal created successfully.");
      await loadDeals();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Create error.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStage(id: string, stage: string) {
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/deals/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ stage }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Stage update nahi hui.");
      }

      setMessage("Deal stage update ho gayi.");
      await loadDeals();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Update error.");
    }
  }

  const totalPipeline = deals
    .filter((deal) => !["WON", "LOST"].includes(deal.stage))
    .reduce((sum, deal) => sum + Number(deal.value), 0);

  function formatStage(stage: string) {
    return stage.replaceAll("_", " ");
  }

  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Deals Management</h2>
          <p className="mt-1 text-sm text-slate-500">
            Create deals, track values and manage sales stages.
          </p>
        </div>
        <div className="rounded-lg bg-blue-50 px-4 py-3">
          <p className="text-xs text-slate-500">Open Pipeline Value</p>
          <p className="text-lg font-bold text-blue-700">
            {totalPipeline.toLocaleString()}
          </p>
        </div>
      </div>

      {message && (
        <p className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          {message}
        </p>
      )}

      <form onSubmit={createDeal} className="mb-7 grid gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-2">
        <h3 className="font-semibold text-slate-800 md:col-span-2">Create New Deal</h3>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Deal title"
          className="rounded-lg border p-3 text-sm"
        />

        <input
          required
          type="number"
          min="0"
          step="0.01"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Estimated value"
          className="rounded-lg border p-3 text-sm"
        />

        <input
          type="date"
          value={expectedCloseDate}
          onChange={(e) => setExpectedCloseDate(e.target.value)}
          className="rounded-lg border p-3 text-sm"
        />

        <select value={leadId} onChange={(e) => setLeadId(e.target.value)} className="rounded-lg border p-3 text-sm">
          <option value="">Select Lead (optional)</option>
          {leads.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>

        <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className="rounded-lg border p-3 text-sm">
          <option value="">Select Company (optional)</option>
          {companies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>

        <select value={contactId} onChange={(e) => setContactId(e.target.value)} className="rounded-lg border p-3 text-sm">
          <option value="">Select Contact (optional)</option>
          {contacts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>

        <p className="text-xs text-slate-500 md:col-span-2">
          Please select at least one Lead, Company, or Contact.
        </p>

        <button
          disabled={saving}
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 md:col-span-2"
        >
          {saving ? "Saving..." : "Create Deal"}
        </button>
      </form>

      <h3 className="mb-3 font-semibold text-slate-800">All Deals</h3>

      {loading ? (
        <p className="text-sm text-slate-500">Loading deals...</p>
      ) : deals.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">
          No deals are available yet.
        </p>
      ) : (
        <div className="space-y-4">
          {deals.map((deal) => (
            <article key={deal.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-slate-900">{deal.title}</h4>
                  <p className="mt-1 text-sm text-slate-600">
                    Value: {Number(deal.value).toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Lead: {deal.lead?.name || "—"} | Company: {deal.company?.name || "—"} | Contact: {deal.contact?.name || "—"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Assigned to: {deal.assignedTo?.name || "—"}
                  </p>
                  {deal.expectedCloseDate && (
                    <p className="mt-1 text-xs text-slate-500">
                      Expected close: {new Date(deal.expectedCloseDate).toLocaleDateString()}
                    </p>
                  )}
                </div>

                <select
                  value={deal.stage}
                  onChange={(e) => updateStage(deal.id, e.target.value)}
                  className="rounded-lg border p-2 text-sm"
                  aria-label={`Stage for ${deal.title}`}
                >
                  {STAGES.map((stage) => (
                    <option key={stage} value={stage}>{formatStage(stage)}</option>
                  ))}
                </select>
              </div>

              {deal.stageHistory && deal.stageHistory.length > 0 && (
                <details className="mt-3 border-t pt-3">
                  <summary className="cursor-pointer text-sm font-medium text-blue-700">
                    View Stage History ({deal.stageHistory.length})
                  </summary>
                  <div className="mt-2 space-y-2">
                    {deal.stageHistory.map((history) => (
                      <p key={history.id} className="text-xs text-slate-500">
                        {history.fromStage ? `${formatStage(history.fromStage)} → ` : ""}
                        {formatStage(history.toStage)} — {new Date(history.changedAt).toLocaleString()}
                      </p>
                    ))}
                  </div>
                </details>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}



