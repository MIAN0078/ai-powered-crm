"use client";
import LeadsPanel from "./leads-panel";
import { FormEvent, useEffect, useState } from "react";
import CompaniesContactsPanel from "./companies-contacts-panel";
import DealsPanel from "./deals-panel";
import TasksPanel from "./tasks-panel";
import UsersPanel from "./users-panel";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3003";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Lead = {
  id: string;
  name: string;
  email?: string | null;
  companyName?: string | null;
  status: string;
  priority: string;
};

type DashboardData = {
  totalLeads: number;
  leadsByStatus: { status: string; count: number }[];
  openDealCount: number;
  pipelineValue: number;
  wonDealCount: number;
  wonRevenue: number;
  pendingTasks: number;
  overdueTasks: number;
  salesRepresentatives: {
    id: string;
    name: string;
    totalLeads: number;
    totalDeals: number;
    pendingTasks: number;
  }[];
};

type LeadsResponse = {
  items: Lead[];
  total: number;
  page: number;
  limit: number;
};

async function fetchCrmData(token: string, from = "", to = "") {
  const params = new URLSearchParams();

  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const query = params.toString();
  const headers = { Authorization: `Bearer ${token}` };

  const [dashboardResponse, leadsResponse] = await Promise.all([
    fetch(`${API_URL}/dashboard${query ? `?${query}` : ""}`, { headers }),
    fetch(`${API_URL}/leads?page=1&limit=8`, { headers }),
  ]);

  if (dashboardResponse.status === 401 || leadsResponse.status === 401) {
    throw new Error("SESSION_EXPIRED");
  }

  if (!dashboardResponse.ok || !leadsResponse.ok) {
    throw new Error("CRM data load nahi ho saka. Backend check karein.");
  }

  const dashboard: DashboardData = await dashboardResponse.json();
  const leads: LeadsResponse = await leadsResponse.json();

  return { dashboard, leads };
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function displayText(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function Home() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("admin@crm.local");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [totalLeadRecords, setTotalLeadRecords] = useState(0);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    const savedToken = window.localStorage.getItem("crm_access_token");
    const savedUser = window.localStorage.getItem("crm_user");

    if (savedToken) {
      setToken(savedToken);
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser) as User);
        } catch {
          window.localStorage.removeItem("crm_user");
        }
      }
    } else {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;

    setCheckingAuth(false);
    setLoading(true);
    setError("");

    fetchCrmData(token, from, to)
      .then((data) => {
        setDashboard(data.dashboard);
        setLeads(data.leads.items);
        setTotalLeadRecords(data.leads.total);
      })
      .catch((err: Error) => {
        if (err.message === "SESSION_EXPIRED") {
          window.localStorage.removeItem("crm_access_token");
          window.localStorage.removeItem("crm_user");
          setToken("");
          setUser(null);
          setError("Session expire ho gaya. Dobara login karein.");
        } else {
          setError(err.message);
        }
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Login failed. Details check karein.");
      }

      window.localStorage.setItem("crm_access_token", result.accessToken);
      window.localStorage.setItem("crm_user", JSON.stringify(result.user));

      setUser(result.user);
      setToken(result.accessToken);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login nahi ho saka.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function applyDateFilter() {
    if (!token) return;

    if (from && to && from > to) {
      setError("Start date, end date se pehle honi chahiye.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await fetchCrmData(token, from, to);
      setDashboard(data.dashboard);
      setLeads(data.leads.items);
      setTotalLeadRecords(data.leads.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Data load nahi hua.");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    window.localStorage.removeItem("crm_access_token");
    window.localStorage.removeItem("crm_user");
    setToken("");
    setUser(null);
    setDashboard(null);
    setLeads([]);
    setError("");
  }

  if (checkingAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        Checking your session...
      </main>
    );
  }

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <form onSubmit={handleLogin} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Sales<span className="text-blue-600">Flow</span>
            </h1>
            <p className="mt-2 text-sm text-slate-500">AI-Powered CRM Management</p>
          </div>

          <h2 className="text-xl font-semibold text-slate-900">Welcome back</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">Login to your CRM workspace.</p>

          <label className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            placeholder="admin@example.com"
          />

          <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mb-5 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            placeholder="Enter your password"
          />

          {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loginLoading ? "Signing in..." : "Sign in"}
          </button>

          <p className="mt-5 text-center text-xs text-slate-400">
            Secure access for authorized CRM users
          </p>
        </form>
      </main>
    );
  }

  const stats = [
    { label: "Total Leads", value: dashboard?.totalLeads ?? 0, detail: "Active CRM leads" },
    { label: "Open Deals", value: dashboard?.openDealCount ?? 0, detail: "Active opportunities" },
    { label: "Pipeline Value", value: formatMoney(dashboard?.pipelineValue ?? 0), detail: "Potential revenue" },
    { label: "Pending Tasks", value: dashboard?.pendingTasks ?? 0, detail: `${dashboard?.overdueTasks ?? 0} overdue` },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col bg-slate-950 p-6 text-white md:flex">
          <div className="mb-10">
            <h1 className="text-2xl font-bold tracking-tight">
              Sales<span className="text-blue-400">Flow</span>
            </h1>
            <p className="mt-1 text-xs text-slate-400">AI-Powered CRM</p>
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">Workspace</p>
          <nav className="space-y-2">
            <a href="#" className="block rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium">Dashboard</a>
            <a href="#lead-management" className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-slate-800">Leads</a>
            <a href="#companies-contacts" className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-slate-800">Companies & Contacts</a>
            <a href="#sales-pipeline" className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-slate-800">Deals</a>
            <a href="#tasks-summary" className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-slate-800">Tasks</a>
            {user?.role === "ADMIN" && <a href="#user-management" className="block rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-slate-800">Users</a>}
          </nav>

          <div className="mt-auto rounded-xl border border-slate-700 p-4">
            <p className="text-sm font-semibold">{user?.name || "CRM User"}</p>
            <p className="mt-1 text-xs text-slate-400">{user?.role || "User"}</p>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-5 md:px-8">
            <div>
              <h2 className="text-xl font-bold">Dashboard</h2>
              <p className="mt-1 text-sm text-slate-500">Overview of your sales activities</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold">{user?.name}</p>
                <p className="text-xs text-slate-500">{displayText(user?.role || "User")}</p>
              </div>
              <button onClick={logout} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
                Logout
              </button>
            </div>
          </header>

          <div className="space-y-7 p-5 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">Welcome back, {user?.name || "User"}!</h2>
                <p className="mt-1 text-sm text-slate-500">Your CRM data, directly from the database.</p>
              </div>
              <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-3">
                <label className="text-xs text-slate-500">
                  From
                  <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block rounded-md border border-slate-300 px-2 py-2 text-sm text-slate-800" />
                </label>
                <label className="text-xs text-slate-500">
                  To
                  <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 block rounded-md border border-slate-300 px-2 py-2 text-sm text-slate-800" />
                </label>
                <button onClick={applyDateFilter} disabled={loading} className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                  Apply
                </button>
              </div>
            </div>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
            {loading && <p className="text-sm text-blue-600">Loading CRM data...</p>}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm text-slate-500">{stat.label}</p>
                  <p className="mt-4 text-3xl font-bold">{stat.value}</p>
                  <p className="mt-2 text-xs text-slate-500">{stat.detail}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-sm text-slate-500">Won Revenue (selected date range)</p>
                <p className="mt-3 text-3xl font-bold text-emerald-700">{formatMoney(dashboard?.wonRevenue ?? 0)}</p>
                <p className="mt-2 text-xs text-slate-500">{dashboard?.wonDealCount ?? 0} won deals</p>
              </div>
              <div id="tasks-summary" className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-sm text-slate-500">Task Overview</p>
                <p className="mt-3 text-3xl font-bold">{dashboard?.pendingTasks ?? 0} pending</p>
                <p className="mt-2 text-xs text-red-600">{dashboard?.overdueTasks ?? 0} overdue tasks need attention</p>
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
              <div id="recent-leads" className="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-2">
                <div className="flex items-center justify-between border-b border-slate-200 p-5">
                  <div>
                    <h3 className="font-semibold">Recent Leads</h3>
                    <p className="mt-1 text-xs text-slate-500">{totalLeadRecords} total active leads</p>
                  </div>
                  <span className="text-sm font-medium text-blue-600">Latest 8 records</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Lead</th>
                        <th className="px-5 py-4">Company</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Priority</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leads.map((lead) => (
                        <tr key={lead.id} className="border-t border-slate-100">
                          <td className="px-5 py-4">
                            <p className="font-medium">{lead.name}</p>
                            <p className="mt-1 text-xs text-slate-500">{lead.email || "No email"}</p>
                          </td>
                          <td className="px-5 py-4">{lead.companyName || "—"}</td>
                          <td className="px-5 py-4">
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">{displayText(lead.status)}</span>
                          </td>
                          <td className="px-5 py-4">{displayText(lead.priority)}</td>
                        </tr>
                      ))}
                      {leads.length === 0 && (
                        <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-500">No leads found. Add a lead to see it here.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div id="sales-pipeline" className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="font-semibold">Lead Status Overview</h3>
                <p className="mt-1 text-xs text-slate-500">Current lead distribution</p>
                <div className="mt-6 space-y-5">
                  {(dashboard?.leadsByStatus || []).map((item) => (
                    <div key={item.status}>
                      <div className="flex justify-between text-sm">
                        <span>{displayText(item.status)}</span>
                        <span className="font-semibold">{item.count}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-blue-600" style={{ width: `${dashboard?.totalLeads ? (item.count / dashboard.totalLeads) * 100 : 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 border-t border-slate-100 pt-4">
                  <p className="text-xs text-slate-500">Open pipeline value</p>
                  <p className="mt-1 text-xl font-bold">{formatMoney(dashboard?.pipelineValue ?? 0)}</p>
                  <p className="mt-1 text-xs text-slate-500">{dashboard?.openDealCount ?? 0} active deals</p>
                </div>
              </div>
            </div>

            {user?.role === "ADMIN" && (
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="font-semibold">Sales Representative Summary</h3>
                <p className="mt-1 text-xs text-slate-500">Performance from assigned CRM records</p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Representative</th>
                        <th className="px-4 py-3">Leads</th>
                        <th className="px-4 py-3">Deals</th>
                        <th className="px-4 py-3">Pending Tasks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dashboard?.salesRepresentatives || []).map((rep) => (
                        <tr key={rep.id} className="border-t border-slate-100">
                          <td className="px-4 py-3 font-medium">{rep.name}</td>
                          <td className="px-4 py-3">{rep.totalLeads}</td>
                          <td className="px-4 py-3">{rep.totalDeals}</td>
                          <td className="px-4 py-3">{rep.pendingTasks}</td>
                        </tr>
                      ))}
                      {(dashboard?.salesRepresentatives || []).length === 0 && (
                        <tr><td colSpan={4} className="px-4 py-5 text-center text-slate-500">No active sales representatives found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
              <div id="lead-management" className="scroll-mt-6">
  <LeadsPanel token={token} />
</div>
<div id="companies-contacts" className="scroll-mt-6 mt-6">
  <CompaniesContactsPanel token={token} role={user?.role || ""} />
</div>
<div id="sales-pipeline" className="scroll-mt-6 mt-6">
  <DealsPanel token={token} role={user?.role || ""} />
</div>
<div className="scroll-mt-6 mt-6">
  <TasksPanel token={token} />
</div>
{user?.role === "ADMIN" && (
  <div id="user-management" className="scroll-mt-6 mt-6">
    <UsersPanel token={token} />
  </div>
)}
              <h3 className="font-semibold text-slate-900">AI Sales Assistant</h3>
              <p className="mt-2 text-sm text-slate-600">
                Lead summaries and personalized email drafts are available through the CRM AI API. The AI output must be reviewed before use.
              </p>
              <p className="mt-2 text-xs text-slate-500">
                AI actions will be connected to the lead detail interface in a later step.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}


