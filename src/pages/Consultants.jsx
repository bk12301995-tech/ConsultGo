import { useEffect, useState } from "react";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import { Search, Eye, Trash2, UserCheck, Users, UserX, Clock, X, CheckCircle, XCircle, FileText, UserPlus } from "lucide-react";
import { supabase } from "../supabase";

const Consultants = () => {
  const [activeTab, setActiveTab] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedConsultant, setSelectedConsultant] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const [consultants, setConsultants] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [newConsultant, setNewConsultant] = useState({ fullName: "", email: "", password: "" });

  const getConsultantData = async () => {
    const { data: consultantsData, error: consultantsError } = await supabase
      .from("consultants")
      .select("*");

    if (consultantsError) {
      console.error("Error fetching consultants:", consultantsError.message);
      return;
    }

    const { data: usersData, error: usersError } = await supabase
      .from("users")
      .select("id, full_name, email");

    if (usersError) {
      console.error("Error fetching users:", usersError.message);
      return;
    }

    const merged = (consultantsData || []).map((c) => {
      const matchedUser = (usersData || []).find((u) => u.id === c.user_id);
      return { ...c, users: matchedUser || null };
    });


    setConsultants(merged);
  };
  useEffect(() => {
    getConsultantData();
  }, []);

  // APPROVE FUNCTION — saves to database, then updates the screen
  const handleApprove = async (id) => {
    const { error } = await supabase.functions.invoke("updateConsultantStatus", {
      body: { consultantId: id, status: "approved" },
    });

    if (error) {
      console.error("Error approving consultant:", error.message);
      return;
    }

    setConsultants(consultants.map((c) =>
      c.id === id ? { ...c, status: "approved" } : c
    ));
    // Update selected consultant in modal too
    setSelectedConsultant((prev) =>
      prev && prev.id === id ? { ...prev, status: "approved" } : prev
    );
  };

  // REJECT FUNCTION — saves to database, then updates the screen
  const handleReject = async (id) => {
    const { error } = await supabase.functions.invoke("updateConsultantStatus", {
      body: { consultantId: id, status: "rejected" },
    });

    if (error) {
      console.error("Error rejecting consultant:", error.message);
      return;
    }

    setConsultants(consultants.map((c) =>
      c.id === id ? { ...c, status: "rejected" } : c
    ));
    // Update selected consultant in modal too
    setSelectedConsultant((prev) =>
      prev && prev.id === id ? { ...prev, status: "rejected" } : prev
    );
  };

  // DELETE FUNCTION
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this consultant permanently?")) return;

    const { data, error } = await supabase
      .from("consultants")
      .delete()
      .eq("id", id)
      .select();

    if (error || !data || data.length === 0) {
      console.error("Delete failed:", error?.message || "Blocked by RLS policy");
      alert("Could not delete consultant.");
      return;
    }

    setConsultants((prev) => prev.filter((c) => c.id !== id));
    setSelectedConsultant(null);
  };
  // ADD CONSULTANT ACCOUNT
  const closeAddModal = () => {
    setShowAddModal(false);
    setNewConsultant({ fullName: "", email: "", password: "" });
    setAddError("");
  };

  const handleAddConsultant = async () => {
    setAddError("");
    const f = newConsultant;

    if (!f.fullName.trim() || !f.email.trim() || !f.password) {
      setAddError("Please fill in all fields.");
      return;
    }
    if (f.password.length < 6) {
      setAddError("Password must be at least 6 characters.");
      return;
    }

    setAdding(true);
    const { error } = await supabase.functions.invoke("createUser", {
      body: { fullName: f.fullName, email: f.email, password: f.password, role: "consultant" },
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
    alert(
      "Consultant account created. Share the email and password with them. " +
      "They must log in to the app and complete their profile and documents. " +
      "They will then appear here as Pending for your approval."
    );
  };

  // VIEW DOCUMENT
  const DOCUMENT_BUCKETS = {
    lawyer: "lawyer-documents",
    doctor: "doctor-documents",
    tutor: "tutor-documents",
    visa: "visa-documents",
  };

  const bucketFor = (category) => {
    const v = String(category || "").toLowerCase();
    if (v.includes("visa")) return DOCUMENT_BUCKETS.visa;
    return DOCUMENT_BUCKETS[v] || "consultant-documents";
  };

  const handleViewDocument = async (name, value, category) => {
    const doc = typeof value === "string" ? { path: value } : (value || {});
    const ref = doc.path || doc.url || doc.uri || "";

    if (!ref) {
      alert("No file found for this document.");
      return;
    }

    // temporary phone links can never be opened from the dashboard
    if (/^(blob|file|content):/i.test(ref)) {
      alert("This file was never uploaded to the server. The consultant needs to upload it again.");
      return;
    }

    let url = ref;

    // a storage path: ask Supabase for a temporary link
    if (!/^(https?:|data:)/i.test(ref)) {
      const { data, error } = await supabase.storage
        .from(bucketFor(category))
        .createSignedUrl(ref, 600);

      if (error || !data?.signedUrl) {
        console.error("Could not open document:", error?.message);
        alert("Could not open this document.");
        return;
      }
      url = data.signedUrl;
    }

    const isImage =
      (doc.mimeType || "").startsWith("image/") ||
      /^data:image/i.test(url) ||
      /\.(png|jpe?g|gif|webp)(\?|$)/i.test(url);

    if (isImage) {
      setPreviewImage({ name, url });
    } else {
      window.open(url, "_blank", "noopener,noreferrer"); // PDFs and other files
    }
  };
  // FILTER BY TAB AND SEARCH
  const filteredConsultants = consultants.filter((c) => {
    const matchesTab =
      activeTab === "All"
        ? true
        : activeTab === "Pending"
          ? c.status === "pending"
          : activeTab === "Approved"
            ? c.status === "approved"
            : activeTab === "Rejected"
              ? c.status === "rejected"
              : (c.category || "").toLowerCase() === activeTab.toLowerCase();

    const matchesSearch =
      (c.users?.full_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.users?.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.category || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.city || "").toLowerCase().includes(searchTerm.toLowerCase());

    return matchesTab && matchesSearch;
  });

  // STAT CARD COUNTS
  const total = consultants.length;
  const pending = consultants.filter((c) => c.status === "pending").length;
  const approved = consultants.filter((c) => c.status === "approved").length;
  const rejected = consultants.filter((c) => c.status === "rejected").length;

  const tabs = ["All", "Pending", "Approved", "Rejected", "Doctor", "Tutor", "Lawyer", "Visa Consultant"];

  return (
    <div className="dashboard">
      <Sidebar />
      <div className="main">
        <Navbar />
        <div className="users-page">

          {/* PAGE HEADER */}
          <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h1>Consultants</h1>
              <p>Manage and approve consultant requests</p>
            </div>
            <button style={styles.addButton} onClick={() => setShowAddModal(true)}>
              <UserPlus size={18} />
              Add Consultant
            </button>
          </div>

          {/* STAT CARDS */}
          <div className="stats-container" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
            <div className="stat-card">
              <div className="card-icon blue"><Users size={28} /></div>
              <div><h3>{total}</h3><p>Total Consultants</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon orange"><Clock size={28} /></div>
              <div><h3>{pending}</h3><p>Pending Approval</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon green"><UserCheck size={28} /></div>
              <div><h3>{approved}</h3><p>Approved</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon purple"><UserX size={28} /></div>
              <div><h3>{rejected}</h3><p>Rejected</p></div>
            </div>
          </div>

          {/* TABLE CONTAINER */}
          <div className="table-container">

            {/* SEARCH */}
            <div className="table-header">
              <div className="table-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search by name, email or specialization"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* FILTER TABS */}
            <div style={styles.tabContainer}>
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    ...styles.tabButton,
                    backgroundColor: activeTab === tab ? "#2563eb" : "#f1f5f9",
                    color: activeTab === tab ? "white" : "#64748b",
                  }}
                >
                  {tab}
                  {tab === "Pending" && pending > 0 && (
                    <span style={styles.badge}>{pending}</span>
                  )}
                </button>
              ))}
            </div>

            {/* TABLE */}
            <table className="consultants-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Category</th>
                  <th>City</th>
                  <th>CNIC</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredConsultants.length > 0 ? (
                  filteredConsultants.map((c) => (
                    <tr key={c.id}>
                      <td>{c.users?.full_name || "-"}</td>
                      <td>{c.users?.email || "-"}</td>
                      <td>
                        <span style={{
                          ...styles.categoryBadge,
                          backgroundColor:
                            c.category === "doctor" ? "#dbeafe" :
                              c.category === "tutor" ? "#dcfce7" :
                                c.category === "lawyer" ? "#f3e8ff" :
                                  "#ffedd5",
                          color:
                            c.category === "doctor" ? "#2563eb" :
                              c.category === "tutor" ? "#16a34a" :
                                c.category === "lawyer" ? "#9333ea" :
                                  "#ea580c",
                        }}>
                          {c.category}
                        </span>
                      </td>
                      <td>{c.city}</td>
                      <td>{c.cnic}</td>
                      <td>
                        <span className={`status ${c.status}`}>
                          {c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                        </span>
                      </td>
                      <td>
                        <div className="consultant-actions">
                          <button
                            className="view"
                            onClick={() => setSelectedConsultant(c)}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            className="delete"
                            onClick={() => handleDelete(c.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center", padding: "30px", color: "gray" }}>
                      No consultants found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* VIEW MODAL */}
      {selectedConsultant && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalBox}>

            {/* MODAL HEADER */}
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Consultant Profile</h2>
              <button
                onClick={() => setSelectedConsultant(null)}
                style={styles.closeButton}
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL BODY */}
            <div style={styles.modalBody}>

              {/* STATUS BADGE */}
              <div style={{ marginBottom: "20px" }}>
                <span className={`status ${selectedConsultant.status}`}>
                  {selectedConsultant.status.charAt(0).toUpperCase() + selectedConsultant.status.slice(1)}
                </span>
              </div>

              {/* PERSONAL INFORMATION */}
              <h3 style={styles.sectionTitle}>Personal Information</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Full Name</p>
                  <p style={styles.infoValue}>{selectedConsultant.users?.full_name || "-"}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Email</p>
                  <p style={styles.infoValue}>{selectedConsultant.users?.email || "-"}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>City</p>
                  <p style={styles.infoValue}>{selectedConsultant.city}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Address</p>
                  <p style={styles.infoValue}>{selectedConsultant.address}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Gender</p>
                  <p style={styles.infoValue}>{selectedConsultant.gender}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>CNIC</p>
                  <p style={styles.infoValue}>{selectedConsultant.cnic}</p>
                </div>
              </div>

              {/* PROFESSIONAL INFORMATION */}
              <h3 style={styles.sectionTitle}>Professional Information</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Category</p>
                  <p style={styles.infoValue}>{selectedConsultant.category}</p>
                </div>
                {selectedConsultant.professional_info &&
                  Object.entries(selectedConsultant.professional_info).map(([key, value]) => (
                    <div style={styles.infoItem} key={key}>
                      <p style={styles.infoLabel}>{key}</p>
                      <p style={styles.infoValue}>{String(value)}</p>
                    </div>
                  ))}
              </div>

              {/* SUBMITTED DOCUMENTS */}
              <h3 style={styles.sectionTitle}>Submitted Documents</h3>
              <div style={styles.documentsContainer}>
                {selectedConsultant.documents &&
                  Object.entries(selectedConsultant.documents).map(([key, value]) => {
                    return (
                      <div style={styles.documentItem} key={key}>
                        <FileText size={20} color="#2563eb" />
                        <span style={styles.documentName}>{key}</span>
                        <button
                          style={styles.viewDocButton}
                          onClick={() => handleViewDocument(key, value, selectedConsultant.category)}
                        >
                          View
                        </button>
                      </div>
                    );
                  })}
              </div>

              {/* APPROVE / REJECT BUTTONS */}
              {selectedConsultant.status === "pending" && (
                <div style={styles.actionButtons}>
                  <button
                    style={styles.approveButton}
                    onClick={() => handleApprove(selectedConsultant.id)}
                  >
                    <CheckCircle size={18} />
                    Approve Consultant
                  </button>
                  <button
                    style={styles.rejectButton}
                    onClick={() => handleReject(selectedConsultant.id)}
                  >
                    <XCircle size={18} />
                    Reject Consultant
                  </button>
                </div>
              )}

              {/* ALREADY APPROVED MESSAGE */}
              {selectedConsultant.status === "approved" && (
                <div style={styles.approvedMessage}>
                  <CheckCircle size={18} color="#16a34a" />
                  <span>This consultant has been approved and can use the app.</span>
                </div>
              )}

              {/* ALREADY REJECTED MESSAGE */}
              {selectedConsultant.status === "rejected" && (
                <div style={styles.rejectedMessage}>
                  <XCircle size={18} color="#dc2626" />
                  <span>This consultant has been rejected and cannot use the app.</span>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* IMAGE PREVIEW */}
      {previewImage && (
        <div style={styles.previewOverlay} onClick={() => setPreviewImage(null)}>
          <div style={styles.previewBox} onClick={(e) => e.stopPropagation()}>
            <div style={styles.previewHeader}>
              <h3 style={{ margin: 0, fontSize: "16px" }}>{previewImage.name}</h3>
              <button
                onClick={() => setPreviewImage(null)}
                style={styles.closeButton}
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={previewImage.url}
              alt={previewImage.name}
              style={styles.previewImg}
            />
          </div>
        </div>
      )}
      {/* ADD CONSULTANT MODAL */}
      {showAddModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalBox, width: "450px", maxWidth: "95%" }}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Add Consultant Account</h2>
              <button onClick={closeAddModal} style={styles.closeButton}>
                <X size={20} />
              </button>
            </div>

            <div style={styles.modalBody}>
              {addError && <p style={styles.errorText}>{addError}</p>}

              <label style={styles.label}>Full Name</label>
              <input
                type="text" style={styles.input} placeholder="Enter full name"
                value={newConsultant.fullName}
                onChange={(e) => setNewConsultant({ ...newConsultant, fullName: e.target.value })}
              />

              <label style={styles.label}>Email</label>
              <input
                type="email" style={styles.input} placeholder="Enter email"
                value={newConsultant.email}
                onChange={(e) => setNewConsultant({ ...newConsultant, email: e.target.value })}
              />

              <label style={styles.label}>Temporary Password</label>
              <input
                type="text" style={styles.input} placeholder="At least 6 characters"
                value={newConsultant.password}
                onChange={(e) => setNewConsultant({ ...newConsultant, password: e.target.value })}
              />

              <p style={styles.hint}>
                The consultant logs in to the app with these details, completes their profile
                and documents, and then waits for your approval. They can change the password later.
              </p>

              <button
                style={{ ...styles.submitButton, opacity: adding ? 0.6 : 1 }}
                disabled={adding}
                onClick={handleAddConsultant}
              >
                {adding ? "Creating..." : "Create Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  tabContainer: {
    display: "flex",
    gap: "10px",
    marginBottom: "20px",
    flexWrap: "wrap",
  },
  tabButton: {
    padding: "8px 20px",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px",
    transition: "0.3s",
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  badge: {
    backgroundColor: "#dc2626",
    color: "white",
    borderRadius: "50%",
    width: "18px",
    height: "18px",
    fontSize: "11px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  categoryBadge: {
    padding: "5px 10px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: "600",
  },
  // MODAL STYLES
  modalOverlay: {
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
    width: "650px",
    maxHeight: "85vh",
    overflowY: "auto",
    boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px 25px",
    borderBottom: "1px solid #eee",
    position: "sticky",
    top: 0,
    backgroundColor: "white",
    zIndex: 1,
  },
  modalTitle: {
    fontSize: "20px",
    fontWeight: "700",
    color: "#1e2a38",
    margin: 0,
  },
  closeButton: {
    background: "#f1f5f9",
    border: "none",
    borderRadius: "8px",
    padding: "8px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  modalBody: {
    padding: "25px",
  },
  sectionTitle: {
    fontSize: "15px",
    fontWeight: "700",
    color: "#2563eb",
    marginBottom: "15px",
    marginTop: "20px",
    paddingBottom: "8px",
    borderBottom: "2px solid #dbeafe",
  },
  infoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "15px",
    marginBottom: "10px",
  },
  infoItem: {
    backgroundColor: "#f8fafc",
    padding: "12px 15px",
    borderRadius: "10px",
  },
  infoLabel: {
    fontSize: "12px",
    color: "gray",
    margin: "0 0 4px 0",
  },
  infoValue: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#1e2a38",
    margin: 0,
  },
  documentsContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginBottom: "20px",
  },
  documentItem: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    backgroundColor: "#f8fafc",
    padding: "12px 15px",
    borderRadius: "10px",
    border: "1px solid #e2e8f0",
  },
  documentName: {
    flex: 1,
    fontSize: "14px",
    color: "#1e2a38",
    fontWeight: "500",
  },
  viewDocButton: {
    backgroundColor: "#dbeafe",
    color: "#2563eb",
    border: "none",
    padding: "6px 14px",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "13px",
  },
  actionButtons: {
    display: "flex",
    gap: "15px",
    marginTop: "25px",
  },
  approveButton: {
    flex: 1,
    backgroundColor: "#16a34a",
    color: "white",
    border: "none",
    padding: "12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
  },
  rejectButton: {
    flex: 1,
    backgroundColor: "#dc2626",
    color: "white",
    border: "none",
    padding: "12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
  },
  approvedMessage: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    backgroundColor: "#dcfce7",
    padding: "15px",
    borderRadius: "10px",
    marginTop: "20px",
    color: "#16a34a",
    fontWeight: "600",
  },
  rejectedMessage: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    backgroundColor: "#fee2e2",
    padding: "15px",
    borderRadius: "10px",
    marginTop: "20px",
    color: "#dc2626",
    fontWeight: "600",
  },
  previewOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.7)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1100,
  },
  previewBox: {
    backgroundColor: "white",
    borderRadius: "15px",
    padding: "20px",
    maxWidth: "90vw",
    maxHeight: "90vh",
    display: "flex",
    flexDirection: "column",
    gap: "15px",
  },
  previewHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  previewImg: {
    maxWidth: "100%",
    maxHeight: "70vh",
    objectFit: "contain",
    borderRadius: "10px",
  },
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
  label: { display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "6px" },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
    fontSize: "14px",
    marginBottom: "16px",
    outline: "none",
    backgroundColor: "white",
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
    width: "100%",
    backgroundColor: "#2563eb",
    color: "white",
    border: "none",
    padding: "12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px",
  },
};
export default Consultants;