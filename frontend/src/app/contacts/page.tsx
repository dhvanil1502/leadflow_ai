

// "use client";
// import { useEffect, useMemo, useState } from "react";

// type Contact = {
//   id: number;
//   name: string;
//   email: string;
//   phone: string;
//   company: string;
//   designation: string;
//   industry: string;
//   notes: string;
//   address: string;
//   city: string;
//   province: string;
//   zip: string;
//   country: string;
//   countryCode: string;
//   whatsappName: string;
//   sourceUrl: string;
//   verificationDate: string;
// };

// const emptyContact: Omit<Contact, "id"> = {
//   name: "",
//   email: "",
//   phone: "",
//   company: "",
//   designation: "",
//   industry: "",
//   notes: "",
//   address: "",
//   city: "",
//   province: "",
//   zip: "",
//   country: "",
//   countryCode: "",
//   whatsappName: "",
//   sourceUrl: "",
//   verificationDate: "",
// };

// const inputClass =
//   "w-full rounded-lg border border-gray-700 bg-[#151923] px-3 py-2.5 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500";

// export default function ContactsPage() {
//   const [contacts, setContacts] = useState<Contact[]>([]);
//   const [search, setSearch] = useState("");
//   const [showForm, setShowForm] = useState(false);
//   const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
//   const [editingId, setEditingId] = useState<number | null>(null);
//   const [form, setForm] = useState(emptyContact);

//   const filteredContacts = useMemo(() => {
//     const query = search.toLowerCase();

//     return contacts.filter((contact) =>
//       [
//         contact.name,
//         contact.email,
//         contact.phone,
//         contact.company,
//         contact.designation,
//         contact.industry,
//       ].some((value) => value.toLowerCase().includes(query))
//     );
//   }, [contacts, search]);

//   function updateField(field: keyof typeof emptyContact, value: string) {
//     setForm((previous) => ({ ...previous, [field]: value }));
//   }

//   function saveContact(e: React.FormEvent<HTMLFormElement>) {
//     e.preventDefault();

//     if (!form.name.trim()) {
//       alert("Contact name is required.");
//       return;
//     }

//     if (editingId !== null) {
//       setContacts((previous) =>
//         previous.map((contact) =>
//           contact.id === editingId
//             ? { ...form, id: editingId }
//             : contact
//         )
//       );
//     } else {
//       setContacts((previous) => [
//         { ...form, id: Date.now() },
//         ...previous,
//       ]);
//     }

//     closeForm();
//   }

//   function closeForm() {
//     setShowForm(false);
//     setEditingId(null);
//     setForm(emptyContact);
//   }

//   function editContact(contact: Contact) {
//     setForm({
//       name: contact.name,
//       email: contact.email,
//       phone: contact.phone,
//       company: contact.company,
//       designation: contact.designation,
//       industry: contact.industry,
//       notes: contact.notes,
//       address: contact.address,
//       city: contact.city,
//       province: contact.province,
//       zip: contact.zip,
//       country: contact.country,
//       countryCode: contact.countryCode,
//       whatsappName: contact.whatsappName,
//       sourceUrl: contact.sourceUrl,
//       verificationDate: contact.verificationDate,
//     });

//     setEditingId(contact.id);
//     setSelectedContact(null);
//     setShowForm(true);
//   }

//   function deleteContact(id: number) {
//     if (!confirm("Are you sure you want to delete this contact?")) return;

//     setContacts((previous) =>
//       previous.filter((contact) => contact.id !== id)
//     );

//     setSelectedContact(null);
//   }

//   const sections = [
//     {
//       title: "Basic Information",
//       fields: [
//         ["name", "Full Name", true],
//         ["email", "Email Address", false],
//         ["phone", "Phone Number", false],
//         ["company", "Company", false],
//         ["designation", "Designation", false],
//         ["industry", "Industry", false],
//       ],
//     },
//     {
//       title: "Address Information",
//       fields: [
//         ["address", "Street Address", false],
//         ["city", "City", false],
//         ["province", "Province / State", false],
//         ["zip", "ZIP / Postal Code", false],
//         ["country", "Country", false],
//         ["countryCode", "Country Code", false],
//       ],
//     },
//     {
//       title: "Additional Information",
//       fields: [
//         ["whatsappName", "WhatsApp Name", false],
//         ["sourceUrl", "Source URL", false],
//         ["verificationDate", "Verification Date", false],
//       ],
//     },
//   ] as const;

//   return (
//     <main className="min-h-screen bg-[#0c1018] p-6 text-white md:p-10">
//       <div className="mx-auto max-w-7xl">

//         {/* Header */}
//         <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
//           <div>
//             <p className="mb-2 text-sm text-blue-400">
//               LEADFLOW AI / CONTACTS
//             </p>
//             <h1 className="text-3xl font-bold">Contact Book</h1>
//             <p className="mt-2 text-sm text-gray-400">
//               Manage and organize all your business contacts in one place.
//             </p>
//           </div>

//           <button
//             onClick={() => setShowForm(true)}
//             className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
//           >
//             + Add Contact
//           </button>
//         </div>

//         {/* Stats */}
//         <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
//           <StatCard title="Total Contacts" value={contacts.length} />
//           <StatCard
//             title="Companies"
//             value={new Set(contacts.map((c) => c.company).filter(Boolean)).size}
//           />
//           <StatCard
//             title="Verified Contacts"
//             value={contacts.filter((c) => c.verificationDate).length}
//           />
//         </div>

//         {/* Search */}
//         <div className="mb-5 rounded-xl border border-gray-800 bg-[#111722] p-4">
//           <input
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             placeholder="Search by name, email, company, phone..."
//             className={inputClass}
//           />
//         </div>

//         {/* Contact Table */}
//         <div className="overflow-hidden rounded-xl border border-gray-800 bg-[#111722]">
//           <div className="border-b border-gray-800 px-5 py-4">
//             <h2 className="font-semibold">All Contacts</h2>
//             <p className="mt-1 text-xs text-gray-400">
//               {filteredContacts.length} contacts found
//             </p>
//           </div>

//           {filteredContacts.length === 0 ? (
//             <div className="px-5 py-20 text-center">
//               <div className="mb-3 text-4xl">👥</div>
//               <h3 className="font-semibold">No contacts found</h3>
//               <p className="mt-2 text-sm text-gray-400">
//                 Add your first contact to get started.
//               </p>
//             </div>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="w-full text-left text-sm">
//                 <thead className="bg-[#151d2a] text-xs uppercase text-gray-400">
//                   <tr>
//                     <th className="px-5 py-4">Contact</th>
//                     <th className="px-5 py-4">Company</th>
//                     <th className="px-5 py-4">Designation</th>
//                     <th className="px-5 py-4">Industry</th>
//                     <th className="px-5 py-4">Phone</th>
//                     <th className="px-5 py-4">Verified</th>
//                     <th className="px-5 py-4">Action</th>
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {filteredContacts.map((contact) => (
//                     <tr
//                       key={contact.id}
//                       className="border-t border-gray-800 hover:bg-[#182130]"
//                     >
//                       <td className="px-5 py-4">
//                         <button
//                           onClick={() => setSelectedContact(contact)}
//                           className="text-left"
//                         >
//                           <p className="font-medium hover:text-blue-400">
//                             {contact.name}
//                           </p>
//                           <p className="mt-1 text-xs text-gray-400">
//                             {contact.email}
//                           </p>
//                         </button>
//                       </td>

//                       <td className="px-5 py-4 text-gray-300">
//                         {contact.company || "—"}
//                       </td>
//                       <td className="px-5 py-4 text-gray-300">
//                         {contact.designation || "—"}
//                       </td>
//                       <td className="px-5 py-4 text-gray-300">
//                         {contact.industry || "—"}
//                       </td>
//                       <td className="px-5 py-4 text-gray-300">
//                         {contact.phone || "—"}
//                       </td>
//                       <td className="px-5 py-4">
//                         {contact.verificationDate ? (
//                           <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
//                             Verified
//                           </span>
//                         ) : (
//                           <span className="text-xs text-gray-500">
//                             Pending
//                           </span>
//                         )}
//                       </td>

//                       <td className="px-5 py-4">
//                         <button
//                           onClick={() => editContact(contact)}
//                           className="text-blue-400 hover:text-blue-300"
//                         >
//                           Edit
//                         </button>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Add / Edit Contact Modal */}
//       {showForm && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
//           <div className="my-auto w-full max-w-3xl rounded-2xl border border-gray-700 bg-[#111722] p-6">
//             <div className="mb-6 flex items-center justify-between">
//               <div>
//                 <h2 className="text-xl font-bold">
//                   {editingId !== null ? "Edit Contact" : "Add New Contact"}
//                 </h2>
//                 <p className="mt-1 text-sm text-gray-400">
//                   Enter the contact's details below.
//                 </p>
//               </div>

//               <button
//                 onClick={closeForm}
//                 className="text-xl text-gray-400 hover:text-white"
//               >
//                 ✕
//               </button>
//             </div>

//             <form onSubmit={saveContact}>
//               <div className="max-h-[65vh] space-y-7 overflow-y-auto pr-2">
//                 {sections.map((section) => (
//                   <section key={section.title}>
//                     <h3 className="mb-4 border-b border-gray-800 pb-2 text-sm font-semibold text-blue-400">
//                       {section.title}
//                     </h3>

//                     <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//                       {section.fields.map(([field, label, required]) => (
//                         <label key={field} className="space-y-2">
//                           <span className="text-xs text-gray-300">
//                             {label}
//                             {required && (
//                               <span className="text-red-400"> *</span>
//                             )}
//                           </span>

//                           <input
//                             required={required}
//                             type={
//                               field === "email"
//                                 ? "email"
//                                 : field === "verificationDate"
//                                   ? "date"
//                                   : field === "sourceUrl"
//                                     ? "url"
//                                     : "text"
//                             }
//                             value={form[field]}
//                             onChange={(e) =>
//                               updateField(field, e.target.value)
//                             }
//                             placeholder={`Enter ${label.toLowerCase()}`}
//                             className={inputClass}
//                           />
//                         </label>
//                       ))}
//                     </div>
//                   </section>
//                 ))}

//                 <section>
//                   <h3 className="mb-4 border-b border-gray-800 pb-2 text-sm font-semibold text-blue-400">
//                     Notes
//                   </h3>
//                   <textarea
//                     value={form.notes}
//                     onChange={(e) => updateField("notes", e.target.value)}
//                     placeholder="Add additional information about this contact..."
//                     rows={4}
//                     className={inputClass}
//                   />
//                 </section>
//               </div>

//               <div className="mt-6 flex justify-end gap-3 border-t border-gray-800 pt-5">
//                 <button
//                   type="button"
//                   onClick={closeForm}
//                   className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm hover:bg-gray-800"
//                 >
//                   Cancel
//                 </button>

//                 <button
//                   type="submit"
//                   className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold hover:bg-blue-500"
//                 >
//                   {editingId !== null ? "Save Changes" : "Add Contact"}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}

//       {/* Contact Details Modal */}
//       {selectedContact && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
//           <div className="my-auto w-full max-w-2xl rounded-2xl border border-gray-700 bg-[#111722] p-6">
//             <div className="mb-6 flex justify-between">
//               <div>
//                 <h2 className="text-xl font-bold">
//                   {selectedContact.name}
//                 </h2>
//                 <p className="mt-1 text-sm text-gray-400">
//                   {selectedContact.designation}
//                   {selectedContact.company
//                     ? ` at ${selectedContact.company}`
//                     : ""}
//                 </p>
//               </div>

//               <button
//                 onClick={() => setSelectedContact(null)}
//                 className="text-xl text-gray-400"
//               >
//                 ✕
//               </button>
//             </div>

//             <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//               {(Object.keys(emptyContact) as Array<keyof typeof emptyContact>).map(
//                 (key) => {
//                   const value = selectedContact[key];

//                   if (!value) return null;

//                   const label = key
//                     .replace(/([A-Z])/g, " $1")
//                     .replace(/^./, (s) => s.toUpperCase());

//                   return (
//                     <div
//                       key={key}
//                       className="rounded-lg border border-gray-800 bg-[#151d2a] p-3"
//                     >
//                       <p className="mb-1 text-xs text-gray-500">{label}</p>
//                       <p className="break-words text-sm text-gray-200">
//                         {value}
//                       </p>
//                     </div>
//                   );
//                 }
//               )}
//             </div>

//             <div className="mt-6 flex flex-wrap justify-end gap-3">
//               <button
//                 onClick={() => deleteContact(selectedContact.id)}
//                 className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
//               >
//                 Delete
//               </button>

//               <button
//                 onClick={() => editContact(selectedContact)}
//                 className="rounded-lg bg-blue-600 px-4 py-2 text-sm hover:bg-blue-500"
//               >
//                 Edit Contact
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </main>
//   );
// }

// function StatCard({
//   title,
//   value,
// }: {
//   title: string;
//   value: number;
// }) {
//   return (
//     <div className="rounded-xl border border-gray-800 bg-[#111722] p-5">
//       <p className="text-sm text-gray-400">{title}</p>
//       <p className="mt-3 text-3xl font-bold">{value}</p>
//     </div>
//   );
// }


"use client";

import { useEffect, useMemo, useState } from "react";

type Contact = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  designation: string;
  industry: string;
  notes: string;
  address: string;
  city: string;
  province: string;
  zip: string;
  country: string;
  countryCode: string;
  whatsappName: string;
  sourceUrl: string;
  verificationDate: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const emptyContact: Omit<Contact, "id"> = {
  name: "",
  email: "",
  phone: "",
  company: "",
  designation: "",
  industry: "",
  notes: "",
  address: "",
  city: "",
  province: "",
  zip: "",
  country: "",
  countryCode: "",
  whatsappName: "",
  sourceUrl: "",
  verificationDate: "",
};

const inputClass =
  "w-full rounded-lg border border-gray-700 bg-[#151923] px-3 py-2.5 text-sm text-white outline-none placeholder:text-gray-500 focus:border-blue-500";

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedContact, setSelectedContact] =
    useState<Contact | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyContact);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // GET: Fetch contacts from backend
  useEffect(() => {
    async function fetchContacts() {
      try {
        const response = await fetch(`${API_URL}/api/contacts`);

        if (!response.ok) {
          throw new Error("Failed to fetch contacts");
        }

        const data = await response.json();

        if (data.success) {
          const formattedContacts = data.contacts.map(
            (contact: Contact) => ({
              ...emptyContact,
              ...contact,
              verificationDate: contact.verificationDate
                ? contact.verificationDate.slice(0, 10)
                : "",
            })
          );

          setContacts(formattedContacts);
        }
      } catch (error) {
        console.error("Error fetching contacts:", error);
        alert("Could not load contacts.");
      } finally {
        setLoading(false);
      }
    }

    fetchContacts();
  }, []);

  // Search contacts
  const filteredContacts = useMemo(() => {
    const query = search.toLowerCase();

    return contacts.filter((contact) =>
      [
        contact.name,
        contact.email,
        contact.phone,
        contact.company,
        contact.designation,
        contact.industry,
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [contacts, search]);

  // Update form fields
  function updateField(field: keyof typeof emptyContact, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // POST / PUT: Save contact
  async function saveContact(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Contact name is required.");
      return;
    }

    setSaving(true);

    try {
      const url = editingId
        ? `${API_URL}/api/contacts/${editingId}`
        : `${API_URL}/api/contacts`;

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to save contact");
      }

      const savedContact: Contact = {
        ...emptyContact,
        ...data.contact,
        verificationDate: data.contact.verificationDate
          ? data.contact.verificationDate.slice(0, 10)
          : "",
      };

      if (editingId) {
        setContacts((previous) =>
          previous.map((contact) =>
            contact.id === editingId ? savedContact : contact
          )
        );
      } else {
        setContacts((previous) => [savedContact, ...previous]);
      }

      closeForm();
      alert(data.message);
    } catch (error) {
      console.error("Error saving contact:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to save contact."
      );
    } finally {
      setSaving(false);
    }
  }

  // Close form
  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyContact);
  }

  // Edit contact
  function editContact(contact: Contact) {
    setForm({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      company: contact.company,
      designation: contact.designation,
      industry: contact.industry,
      notes: contact.notes,
      address: contact.address,
      city: contact.city,
      province: contact.province,
      zip: contact.zip,
      country: contact.country,
      countryCode: contact.countryCode,
      whatsappName: contact.whatsappName,
      sourceUrl: contact.sourceUrl,
      verificationDate: contact.verificationDate,
    });

    setEditingId(contact.id);
    setSelectedContact(null);
    setShowForm(true);
  }

  // DELETE: Delete contact
  async function deleteContact(id: string) {
    if (!confirm("Are you sure you want to delete this contact?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/contacts/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete contact");
      }

      setContacts((previous) =>
        previous.filter((contact) => contact.id !== id)
      );

      setSelectedContact(null);
      alert("Contact deleted successfully.");
    } catch (error) {
      console.error("Error deleting contact:", error);
      alert("Failed to delete contact.");
    }
  }

  // Form sections
  const sections = [
    {
      title: "Basic Information",
      fields: [
        ["name", "Full Name", true],
        ["email", "Email Address", false],
        ["phone", "Phone Number", false],
        ["company", "Company", false],
        ["designation", "Designation", false],
        ["industry", "Industry", false],
      ],
    },
    {
      title: "Address Information",
      fields: [
        ["address", "Street Address", false],
        ["city", "City", false],
        ["province", "Province / State", false],
        ["zip", "ZIP / Postal Code", false],
        ["country", "Country", false],
        ["countryCode", "Country Code", false],
      ],
    },
    {
      title: "Additional Information",
      fields: [
        ["whatsappName", "WhatsApp Name", false],
        ["sourceUrl", "Source URL", false],
        ["verificationDate", "Verification Date", false],
      ],
    },
  ] as const;

  return (
    <main className="min-h-screen bg-[#0c1018] p-6 text-white md:p-10">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm text-blue-400">
              LEADFLOW AI / CONTACTS
            </p>

            <h1 className="text-3xl font-bold">Contact Book</h1>

            <p className="mt-2 text-sm text-gray-400">
              Manage and organize all your business contacts in one place.
            </p>
          </div>

          <button
            onClick={() => setShowForm(true)}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500"
          >
            + Add Contact
          </button>
        </div>

        {/* Stats */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Contacts" value={contacts.length} />

          <StatCard
            title="Companies"
            value={
              new Set(
                contacts.map((c) => c.company).filter(Boolean)
              ).size
            }
          />

          <StatCard
            title="Verified Contacts"
            value={
              contacts.filter((c) => c.verificationDate).length
            }
          />
        </div>

        {/* Search */}
        <div className="mb-5 rounded-xl border border-gray-800 bg-[#111722] p-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, company, phone..."
            className={inputClass}
          />
        </div>

        {/* Contact Table */}
        <div className="overflow-hidden rounded-xl border border-gray-800 bg-[#111722]">
          <div className="border-b border-gray-800 px-5 py-4">
            <h2 className="font-semibold">All Contacts</h2>

            <p className="mt-1 text-xs text-gray-400">
              {filteredContacts.length} contacts found
            </p>
          </div>

          {loading ? (
            <div className="px-5 py-20 text-center text-gray-400">
              Loading contacts...
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="px-5 py-20 text-center">
              <div className="mb-3 text-4xl">👥</div>

              <h3 className="font-semibold">No contacts found</h3>

              <p className="mt-2 text-sm text-gray-400">
                Add your first contact to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#151d2a] text-xs uppercase text-gray-400">
                  <tr>
                    <th className="px-5 py-4">Contact</th>
                    <th className="px-5 py-4">Company</th>
                    <th className="px-5 py-4">Designation</th>
                    <th className="px-5 py-4">Industry</th>
                    <th className="px-5 py-4">Phone</th>
                    <th className="px-5 py-4">Verified</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredContacts.map((contact) => (
                    <tr
                      key={contact.id}
                      className="border-t border-gray-800 hover:bg-[#182130]"
                    >
                      <td className="px-5 py-4">
                        <button
                          onClick={() => setSelectedContact(contact)}
                          className="text-left"
                        >
                          <p className="font-medium hover:text-blue-400">
                            {contact.name}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {contact.email}
                          </p>
                        </button>
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {contact.company || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {contact.designation || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {contact.industry || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-300">
                        {contact.phone || "—"}
                      </td>

                      <td className="px-5 py-4">
                        {contact.verificationDate ? (
                          <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
                            Verified
                          </span>
                        ) : (
                          <span className="text-xs text-gray-500">
                            Pending
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => editContact(contact)}
                          className="text-blue-400 hover:text-blue-300"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Contact Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-auto w-full max-w-3xl rounded-2xl border border-gray-700 bg-[#111722] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  {editingId !== null ? "Edit Contact" : "Add New Contact"}
                </h2>

                <p className="mt-1 text-sm text-gray-400">
                  Enter the contact&apos;s details below.
                </p>
              </div>

              <button
                onClick={closeForm}
                className="text-xl text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={saveContact}>
              <div className="max-h-[65vh] space-y-7 overflow-y-auto pr-2">
                {sections.map((section) => (
                  <section key={section.title}>
                    <h3 className="mb-4 border-b border-gray-800 pb-2 text-sm font-semibold text-blue-400">
                      {section.title}
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {section.fields.map(([field, label, required]) => (
                        <label key={field} className="space-y-2">
                          <span className="text-xs text-gray-300">
                            {label}

                            {required && (
                              <span className="text-red-400"> *</span>
                            )}
                          </span>

                          <input
                            required={required}
                            type={
                              field === "email"
                                ? "email"
                                : field === "verificationDate"
                                  ? "date"
                                  : field === "sourceUrl"
                                    ? "url"
                                    : "text"
                            }
                            value={form[field]}
                            onChange={(e) =>
                              updateField(field, e.target.value)
                            }
                            placeholder={`Enter ${label.toLowerCase()}`}
                            className={inputClass}
                          />
                        </label>
                      ))}
                    </div>
                  </section>
                ))}

                <section>
                  <h3 className="mb-4 border-b border-gray-800 pb-2 text-sm font-semibold text-blue-400">
                    Notes
                  </h3>

                  <textarea
                    value={form.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    placeholder="Add additional information about this contact..."
                    rows={4}
                    className={inputClass}
                  />
                </section>
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-gray-800 pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm hover:bg-gray-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                      ? "Save Changes"
                      : "Add Contact"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contact Details Modal */}
      {selectedContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-gray-700 bg-[#111722] p-6">
            <div className="mb-6 flex justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  {selectedContact.name}
                </h2>

                <p className="mt-1 text-sm text-gray-400">
                  {selectedContact.designation}
                  {selectedContact.company
                    ? ` at ${selectedContact.company}`
                    : ""}
                </p>
              </div>

              <button
                onClick={() => setSelectedContact(null)}
                className="text-xl text-gray-400"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(
                Object.keys(emptyContact) as Array<
                  keyof typeof emptyContact
                >
              ).map((key) => {
                const value = selectedContact[key];

                if (!value) return null;

                const label = key
                  .replace(/([A-Z])/g, " $1")
                  .replace(/^./, (s) => s.toUpperCase());

                return (
                  <div
                    key={key}
                    className="rounded-lg border border-gray-800 bg-[#151d2a] p-3"
                  >
                    <p className="mb-1 text-xs text-gray-500">{label}</p>

                    <p className="break-words text-sm text-gray-200">
                      {value}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                onClick={() => deleteContact(selectedContact.id)}
                className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
              >
                Delete
              </button>

              <button
                onClick={() => editContact(selectedContact)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm hover:bg-blue-500"
              >
                Edit Contact
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-gray-800 bg-[#111722] p-5">
      <p className="text-sm text-gray-400">{title}</p>

      <p className="mt-3 text-3xl font-bold">{value}</p>
    </div>
  );
}
