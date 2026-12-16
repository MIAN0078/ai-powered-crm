
"use client";

import { FormEvent, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3003";

type Company = {
  id: string;
  name: string;
  website?: string | null;
  industry?: string | null;
  _count?: { contacts: number; leads: number; deals: number };
};

type Contact = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  companyId?: string | null;
  company?: { id: string; name: string } | null;
};

const fieldClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500";

export default function CompaniesContactsPanel({
  token,
  role,
}: {
  token: string;
  role: string;
}) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [tab, setTab] = useState<"companies" | "contacts">("companies");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [companyForm, setCompanyForm] = useState({
    name: "",
    website: "",
    industry: "",
  });
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    phone: "",
    companyId: "",
  });

  const [editingCompany, setEditingCompany] = useState("");
  const [editingContact, setEditingContact] = useState("");

  async function request(path: string, method = "GET", body?: object) {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(", ")
          : result.message || "Request failed."
      );
    }

    return result;
  }

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [companyData, contactData] = await Promise.all([
        request("/companies"),
        request("/contacts"),
      ]);

      setCompanies(companyData);
      setContacts(contactData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Data load failed.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [token]);

  async function saveCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const path = editingCompany
        ? `/companies/${editingCompany}`
        : "/companies";

      await request(path, editingCompany ? "PATCH" : "POST", companyForm);

      setCompanyForm({ name: "", website: "", industry: "" });
      setEditingCompany("");
      setMessage(editingCompany ? "Company updated." : "Company created.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Company save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function saveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const body = {
        ...contactForm,
        companyId: contactForm.companyId || null,
      };

      const path = editingContact
        ? `/contacts/${editingContact}`
        : "/contacts";

      await request(path, editingContact ? "PATCH" : "POST", body);

      setContactForm({ name: "", email: "", phone: "", companyId: "" });
      setEditingContact("");
      setMessage(editingContact ? "Contact updated." : "Contact created.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Contact save failed.");
    } finally {
      setSaving(false);
    }
  }

  function editCompany(company: Company) {
    setEditingCompany(company.id);
    setCompanyForm({
      name: company.name,
      website: company.website || "",
      industry: company.industry || "",
    });
    setMessage("");
    setError("");
  }

  function editContact(contact: Contact) {
    setEditingContact(contact.id);
    setContactForm({
      name: contact.name,
      email: contact.email || "",
      phone: contact.phone || "",
      companyId: contact.companyId || "",
    });
    setMessage("");
    setError("");
  }

  const isAdmin = role === "ADMIN";

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Companies & Contacts
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage your business organizations and their contacts.
        </p>
      </div>

      <div className="mt-5 flex gap-2 border-b border-slate-200">
        <button
          onClick={() => {
            setTab("companies");
            setMessage("");
            setError("");
          }}
          className={`px-4 py-3 text-sm font-medium ${
            tab === "companies"
              ? "border-b-2 border-blue-600 text-blue-600"
              : "text-slate-500"
          }`}
        >
          Companies ({companies.length})
        </button>

        <button
          onClick={() => {
            setTab("contacts");
            setMessage("");
            setError("");
          }}
          className={`px-4 py-3 text-sm font-medium ${
            tab === "contacts"
              ? "border-b-2 border-blue-600 text-blue-600"
              : "text-slate-500"
          }`}
        >
          Contacts ({contacts.length})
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

      {loading && (
        <p className="mt-4 text-sm text-blue-600">Loading records...</p>
      )}

      {tab === "companies" && (
        <div className="mt-5">
          {isAdmin && (
            <form
              onSubmit={saveCompany}
              className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <h3 className="mb-3 font-semibold">
                {editingCompany ? "Edit Company" : "Add Company"}
              </h3>

              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  className={fieldClass}
                  placeholder="Company name *"
                  value={companyForm.name}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, name: e.target.value })
                  }
                />
                <input
                  className={fieldClass}
                  placeholder="Website"
                  value={companyForm.website}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, website: e.target.value })
                  }
                />
                <input
                  className={fieldClass}
                  placeholder="Industry"
                  value={companyForm.industry}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, industry: e.target.value })
                  }
                />
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingCompany ? "Update Company" : "Create Company"}
                </button>

                {editingCompany && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCompany("");
                      setCompanyForm({ name: "", website: "", industry: "" });
                    }}
                    className="rounded-lg border px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-3">Company</th>
                  <th className="px-3 py-3">Website</th>
                  <th className="px-3 py-3">Industry</th>
                  <th className="px-3 py-3">Contacts</th>
                  {isAdmin && <th className="px-3 py-3">Action</th>}
                </tr>
              </thead>
              <tbody>
                {companies.map((company) => (
                  <tr key={company.id} className="border-t border-slate-100">
                    <td className="px-3 py-3 font-medium">{company.name}</td>
                    <td className="px-3 py-3">{company.website || "—"}</td>
                    <td className="px-3 py-3">{company.industry || "—"}</td>
                    <td className="px-3 py-3">{company._count?.contacts ?? 0}</td>
                    {isAdmin && (
                      <td className="px-3 py-3">
                        <button
                          onClick={() => editCompany(company)}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {!loading && companies.length === 0 && (
                  <tr>
                    <td colSpan={isAdmin ? 5 : 4} className="px-3 py-6 text-center text-slate-500">
                      No companies found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "contacts" && (
        <div className="mt-5">
          {isAdmin && (
            <form
              onSubmit={saveContact}
              className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <h3 className="mb-3 font-semibold">
                {editingContact ? "Edit Contact" : "Add Contact"}
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  className={fieldClass}
                  placeholder="Contact name *"
                  value={contactForm.name}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, name: e.target.value })
                  }
                />
                <input
                  type="email"
                  className={fieldClass}
                  placeholder="Email"
                  value={contactForm.email}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, email: e.target.value })
                  }
                />
                <input
                  className={fieldClass}
                  placeholder="Phone"
                  value={contactForm.phone}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, phone: e.target.value })
                  }
                />
                <select
                  className={fieldClass}
                  value={contactForm.companyId}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, companyId: e.target.value })
                  }
                >
                  <option value="">No company linked</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingContact ? "Update Contact" : "Create Contact"}
                </button>

                {editingContact && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingContact("");
                      setContactForm({ name: "", email: "", phone: "", companyId: "" });
                    }}
                    className="rounded-lg border px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-3">Contact</th>
                  <th className="px-3 py-3">Email</th>
                  <th className="px-3 py-3">Phone</th>
                  <th className="px-3 py-3">Company</th>
                  {isAdmin && <th className="px-3 py-3">Action</th>}
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <tr key={contact.id} className="border-t border-slate-100">
                    <td className="px-3 py-3 font-medium">{contact.name}</td>
                    <td className="px-3 py-3">{contact.email || "—"}</td>
                    <td className="px-3 py-3">{contact.phone || "—"}</td>
                    <td className="px-3 py-3">{contact.company?.name || "—"}</td>
                    {isAdmin && (
                      <td className="px-3 py-3">
                        <button
                          onClick={() => editContact(contact)}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {!loading && contacts.length === 0 && (
                  <tr>
                    <td colSpan={isAdmin ? 5 : 4} className="px-3 py-6 text-center text-slate-500">
                      No contacts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
