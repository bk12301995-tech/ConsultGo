import { useEffect, useState } from 'react';
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import {
  Search,
  Eye,
  Pencil,
  Trash2,
  UsersIcon,
  UserCheck,
  UserPlus,
  UserX,
  X
} from "lucide-react";
import "./Users.css";
// import { SupabaseClient } from '@supabase/supabase-js';


import { supabase } from "../supabase";


const Users = () => {

  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({ fullName: "", email: "", password: "" });
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalMode, setModalMode] = useState(null); // "view" | "edit"
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [userBookings, setUserBookings] = useState([]);

  const getFunctionError = async (error) => {
    try {
      const body = await error.context.json();
      if (body?.error) return body.error;
    } catch { }
    return error.message;
  };

  const handleDelete = async (user) => {
    if (user.role === "admin") {
      alert("Admin accounts cannot be deleted from here.");
      return;
    }
    const label = user.full_name || user.name || user.email;
    if (!window.confirm(`Delete ${label} permanently? Their login account will be removed too.`)) return;

    const { error } = await supabase.functions.invoke("deleteUser", {
      body: { userId: user.id },
    });

    if (error) {
      alert("Could not delete user: " + (await getFunctionError(error)));
      return;
    }

    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    closeUserModal();
  };

  const getUserData = async () => {
    const { data, error } = await supabase.functions.invoke('getUsers');

    if (error) {
      console.error("Error fetching users:", error.message);
      return;
    }

    console.log("Users:", data);

    setUsers(data.users || []);
  };


  useEffect(() => {
    getUserData()


  }, [])
  const closeAddModal = () => {
    setShowAddModal(false);
    setNewUser({ fullName: "", email: "", password: "" });
    setAddError("");
  };

  const handleAddUser = async () => {
    setAddError("");

    if (!newUser.fullName.trim() || !newUser.email.trim() || !newUser.password) {
      setAddError("Please fill in all fields.");
      return;
    }
    if (newUser.password.length < 6) {
      setAddError("Password must be at least 6 characters.");
      return;
    }

    setAdding(true);
    const { error } = await supabase.functions.invoke("createUser", {
      body: {
        fullName: newUser.fullName,
        email: newUser.email,
        password: newUser.password,
      },
    });
    setAdding(false);

    if (error) {
      let message = error.message;
      try {
        const body = await error.context.json();
        if (body?.error) message = body.error;
      } catch { }
      setAddError(message);
      return;
    }

    closeAddModal();
    getUserData(); // reload the list so the new user appears
    alert("User created. Share the email and password with the user.");
  };
    const closeUserModal = () => {
    setSelectedUser(null);
    setModalMode(null);
    setModalError("");
    setUserBookings([]);
  };

  const openView = async (user) => {
    setSelectedUser(user);
    setModalMode("view");
    setModalError("");
    setUserBookings([]);

    const { data } = await supabase
      .from("bookings")
      .select("id, booking_date, status, fee")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setUserBookings(data || []);
  };

  const openEdit = (user) => {
    setSelectedUser(user);
    setModalMode("edit");
    setModalError("");
    setEditName(user.full_name || user.name || "");
  };

  const saveEdit = async () => {
    const name = editName.trim();
    if (!name) {
      setModalError("Name cannot be empty.");
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from("users")
      .update({ full_name: name })
      .eq("id", selectedUser.id)
      .select();
    setSaving(false);

    if (error || !data || data.length === 0) {
      console.error("Update failed:", error?.message || "Blocked by RLS or no matching row");
      setModalError("Could not save. Check the admin update policy, or this user has no row in the users table.");
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === selectedUser.id ? { ...u, full_name: name, name } : u))
    );
    closeUserModal();
  };

  const q = searchTerm.toLowerCase();
  const filteredUsers = users.filter(
    (u) =>
      (u.full_name || u.name || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q)
  );

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="main">
        <Navbar />
        <div className='users-page'>
          {/* PAGE HEADER */}
          <div className='page-header' style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h1>Users</h1>
              <p>Manage all registered users</p>
            </div>
            <button style={styles.addButton} onClick={() => setShowAddModal(true)}>
              <UserPlus size={18} />
              Add User
            </button>
          </div>
          {/*statics card*/}
          <div className='stats-container'>
            <div className='stat-card'>
              <div className='card-icon blue'>
                <UsersIcon size={28} />
              </div>
              <div>
                <h3>{users.length}</h3>
                <p>Total Users</p>
              </div>
            </div>
            <div className='stat-card'>
              <div className='card-icon green'>
                <UserCheck size={28} />
              </div>

              <div>
                <h3>{users.length}</h3>
                <p>Active Users</p>
              </div>
            </div>
            <div className='stat-card'>
              <div className='card-icon orange'>
                <UserPlus size={28} />
              </div>

              <div>
                <h3>12</h3>
                <p>New Users</p>
              </div>
            </div>
            <div className='stat-card'>
              <div className='card-icon purple'>
                <UserX size={28} />
              </div>

              <div>
                <h3>2</h3>
                <p>Blocked Users</p>
              </div>
            </div>
          </div>
          { /*Tabel Container*/}

          <div className='table-container'>

            <div className='table-header'>

              <div className='table-search'>
                <Search size={18} />
                <input
                  type='text'
                  placeholder='Search by name or email'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />

              </div>
            </div>
            {/*USERS TABEL */}

            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.full_name || user.name || "-"}</td>
                    <td>{user.email || "-"}</td>
                    <td>{user.role || "-"}</td>
                    <td>
                      <span className='status active'>
                        Active
                      </span>
                    </td>
                    <td>
                      <div className='actions'>
                        <button className='view' onClick={() => openView(user)}>
                          <Eye size={16} />
                        </button>
                        <button className="edit" onClick={() => openEdit(user)}>
                          <Pencil size={16} />
                        </button>
                        <button className="delete" onClick={() => handleDelete(user)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ADD USER MODAL */}
      {showAddModal && (
        <div style={styles.overlay}>
          <div style={styles.modalBox}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Add New User</h2>
              <button onClick={closeAddModal} style={styles.closeButton}>
                <X size={20} />
              </button>
            </div>

            <div style={styles.modalBody}>
              {addError && <p style={styles.errorText}>{addError}</p>}

              <label style={styles.label}>Full Name</label>
              <input
                type="text"
                placeholder="Enter full name"
                style={styles.input}
                value={newUser.fullName}
                onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
              />

              <label style={styles.label}>Email</label>
              <input
                type="email"
                placeholder="Enter email"
                style={styles.input}
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              />

              <label style={styles.label}>Temporary Password</label>
              <input
                type="text"
                placeholder="At least 6 characters"
                style={styles.input}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              />
              <p style={styles.hint}>The user can change this password later in the app.</p>

              <button
                style={{ ...styles.submitButton, opacity: adding ? 0.6 : 1 }}
                disabled={adding}
                onClick={handleAddUser}
              >
                {adding ? "Creating..." : "Create User"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* VIEW / EDIT USER MODAL */}
      {selectedUser && (
        <div style={styles.overlay}>
          <div style={styles.modalBox}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>
                {modalMode === "edit" ? "Edit User" : "User Details"}
              </h2>
              <button onClick={closeUserModal} style={styles.closeButton}>
                <X size={20} />
              </button>
            </div>

            <div style={styles.modalBody}>
              {modalError && <p style={styles.errorText}>{modalError}</p>}

              {modalMode === "view" ? (
                <>
                  <div style={styles.infoItem}>
                    <p style={styles.infoLabel}>Full Name</p>
                    <p style={styles.infoValue}>{selectedUser.full_name || selectedUser.name || "-"}</p>
                  </div>
                  <div style={styles.infoItem}>
                    <p style={styles.infoLabel}>Email</p>
                    <p style={styles.infoValue}>{selectedUser.email || "-"}</p>
                  </div>
                  <div style={styles.infoItem}>
                    <p style={styles.infoLabel}>Role</p>
                    <p style={styles.infoValue}>{selectedUser.role || "-"}</p>
                  </div>
                  <div style={styles.infoItem}>
                    <p style={styles.infoLabel}>User ID</p>
                    <p style={{ ...styles.infoValue, fontSize: "12px", wordBreak: "break-all" }}>
                      {selectedUser.id}
                    </p>
                  </div>

                  <h3 style={styles.sectionTitle}>Bookings ({userBookings.length})</h3>
                  {userBookings.length > 0 ? (
                    userBookings.slice(0, 5).map((b) => (
                      <div key={b.id} style={styles.infoItem}>
                        <p style={styles.infoValue}>
                          {b.booking_date || "-"} · {b.status || "pending"} · Fee: {b.fee ?? "-"}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p style={styles.hint}>No bookings found for this user.</p>
                  )}
                </>
              ) : (
                <>
                  <label style={styles.label}>Full Name</label>
                  <input
                    type="text"
                    style={styles.input}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />

                  <label style={styles.label}>Email (cannot be changed here)</label>
                  <input type="text" style={{ ...styles.input, backgroundColor: "#f1f5f9" }} value={selectedUser.email || ""} disabled />

                  <label style={styles.label}>Role (cannot be changed here)</label>
                  <input type="text" style={{ ...styles.input, backgroundColor: "#f1f5f9" }} value={selectedUser.role || ""} disabled />

                  <button
                    style={{ ...styles.submitButton, opacity: saving ? 0.6 : 1 }}
                    disabled={saving}
                    onClick={saveEdit}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
const styles = {
  addButton: {
    backgroundColor: "#2563eb",
    color: "white",
    border: "none",
    padding: "10px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalBox: {
    backgroundColor: "white",
    borderRadius: "15px",
    width: "450px",
    maxWidth: "95%",
    boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px 25px",
    borderBottom: "1px solid #eee",
  },
  modalTitle: { fontSize: "20px", fontWeight: "700", color: "#1e2a38", margin: 0 },
  closeButton: {
    background: "#f1f5f9",
    border: "none",
    borderRadius: "8px",
    padding: "8px",
    cursor: "pointer",
    display: "flex",
  },
  modalBody: { padding: "25px", display: "flex", flexDirection: "column" },
  label: { fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "6px" },
  input: {
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
    fontSize: "14px",
    marginBottom: "16px",
    outline: "none",
  },
  hint: { fontSize: "12px", color: "#94a3b8", margin: "-8px 0 16px 0" },
  errorText: {
    backgroundColor: "#fee2e2",
    color: "#dc2626",
    padding: "10px 12px",
    borderRadius: "8px",
    fontSize: "13px",
    marginBottom: "16px",
  },
  submitButton: {
    backgroundColor: "#2563eb",
    color: "white",
    border: "none",
    padding: "12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px",
  },
    infoItem: {
    backgroundColor: "#f8fafc",
    padding: "10px 14px",
    borderRadius: "10px",
    marginBottom: "10px",
  },
  infoLabel: { fontSize: "12px", color: "gray", margin: "0 0 3px 0" },
  infoValue: { fontSize: "14px", fontWeight: "600", color: "#1e2a38", margin: 0 },
  sectionTitle: {
    fontSize: "15px",
    fontWeight: "700",
    color: "#2563eb",
    margin: "15px 0 10px 0",
    paddingBottom: "8px",
    borderBottom: "2px solid #dbeafe",
  },
};
export default Users;
