"use client";

import { FormEvent, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3003";

type SalesUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
};

export default function UsersPanel({ token }: { token: string }) {
  const [users, setUsers] = useState<SalesUser[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadUsers() {
    try {
      const response = await fetch(`${API_URL}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Users load nahi ho sake.");
      }

      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Users load nahi ho sake.");
    }
  }

  useEffect(() => {
    loadUsers();
  }, [token]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "User create nahi ho saka."
        );
      }

      setName("");
      setEmail("");
      setPassword("");
      setMessage("Sales representative successfully created.");
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "User create nahi ho saka.");
    } finally {
      setLoading(false);
    }
  }

  async function changeStatus(user: SalesUser) {
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/users/${user.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive: !user.isActive }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "User status update nahi hua.");
      }

      setMessage(`${user.name} account status updated.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update nahi hua.");
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900">Sales User Management</h2>
        <p className="mt-1 text-sm text-slate-500">
          Create and manage sales representative accounts.
        </p>
      </div>

      <form onSubmit={createUser} className="mb-7 grid gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-2">
        <input
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Full name"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <input
          required
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <input
          required
          minLength={8}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Temporary password (minimum 8 characters)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2"
        />
        <button
          disabled={loading}
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 md:col-span-2"
        >
          {loading ? "Creating..." : "Create Sales Representative"}
        </button>
      </form>

      {message && <p className="mb-4 text-sm text-green-700">{message}</p>}
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <h3 className="mb-3 font-semibold text-slate-800">Sales Representatives</h3>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-3">Name</th>
              <th className="px-3 py-3">Email</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-slate-100">
                <td className="px-3 py-3 font-medium">{user.name}</td>
                <td className="px-3 py-3">{user.email}</td>
                <td className="px-3 py-3">
                  <span className={user.isActive ? "text-green-700" : "text-red-600"}>
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => changeStatus(user)}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                  >
                    {user.isActive ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-5 text-center text-slate-500">
                  No sales representatives found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
