import { useState } from "react";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import { Search, Eye, Trash2, UserCheck, Users, UserX, Clock, X, CheckCircle, XCircle, FileText } from "lucide-react";

const Consultants = () => {
  const [activeTab, setActiveTab] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedConsultant, setSelectedConsultant] = useState(null);

  const [consultants, setConsultants] = useState([
    // PENDING CONSULTANTS
    {
      id: 1,
      name: "Dr. Sarah Ali",
      email: "sarah@gmail.com",
      phone: "0301-1234567",
      category: "Doctor",
      specialization: "Cardiology",
      experience: "8 years",
      fee: "Rs. 2000",
      city: "Lahore",
      rating: "4.8",
      documents: {
        degree: "MBBS_Degree.pdf",
        certificate: "PMDC_Certificate.pdf",
        cnic: "CNIC_Sarah.pdf"
      },
      status: "pending"
    },
    {
      id: 2,
      name: "James Wilson",
      email: "james@gmail.com",
      phone: "0302-2345678",
      category: "Lawyer",
      specialization: "Criminal Law",
      experience: "12 years",
      fee: "Rs. 3000",
      city: "Karachi",
      rating: "4.7",
      documents: {
        degree: "Law_Degree.pdf",
        certificate: "Bar_Council_Certificate.pdf",
        cnic: "CNIC_James.pdf"
      },
      status: "pending"
    },
    // APPROVED CONSULTANTS
    {
      id: 3,
      name: "Alex Brown",
      email: "alex@gmail.com",
      phone: "0303-3456789",
      category: "Tutor",
      specialization: "Mathematics",
      experience: "5 years",
      fee: "Rs. 1000",
      city: "Islamabad",
      rating: "4.5",
      documents: {
        degree: "BS_Mathematics.pdf",
        certificate: "Teaching_Certificate.pdf",
        cnic: "CNIC_Alex.pdf"
      },
      status: "approved"
    },
    {
      id: 4,
      name: "Dr. John Davis",
      email: "john@gmail.com",
      phone: "0304-4567890",
      category: "Doctor",
      specialization: "Neurology",
      experience: "10 years",
      fee: "Rs. 2500",
      city: "Lahore",
      rating: "4.9",
      documents: {
        degree: "MBBS_Degree.pdf",
        certificate: "PMDC_Certificate.pdf",
        cnic: "CNIC_John.pdf"
      },
      status: "approved"
    },
    {
      id: 5,
      name: "Hassan Khan",
      email: "hassan@gmail.com",
      phone: "0305-5678901",
      category: "Visa Consultant",
      specialization: "USA Visa",
      experience: "6 years",
      fee: "Rs. 5000",
      city: "Rawalpindi",
      rating: "4.4",
      documents: {
        degree: "Certification.pdf",
        certificate: "License.pdf",
        cnic: "CNIC_Hassan.pdf"
      },
      status: "approved"
    },
    // REJECTED CONSULTANT
    {
      id: 6,
      name: "Lisa Patel",
      email: "lisa@gmail.com",
      phone: "0306-6789012",
      category: "Tutor",
      specialization: "Physics",
      experience: "2 years",
      fee: "Rs. 800",
      city: "Faisalabad",
      rating: "3.5",
      documents: {
        degree: "BS_Physics.pdf",
        certificate: "Certificate.pdf",
        cnic: "CNIC_Lisa.pdf"
      },
      status: "rejected"
    },
  ]);

  // APPROVE FUNCTION
  const handleApprove = (id) => {
    setConsultants(consultants.map((c) =>
      c.id === id ? { ...c, status: "approved" } : c
    ));
    // Update selected consultant in modal too
    setSelectedConsultant((prev) =>
      prev && prev.id === id ? { ...prev, status: "approved" } : prev
    );
  };

  // REJECT FUNCTION
  const handleReject = (id) => {
    setConsultants(consultants.map((c) =>
      c.id === id ? { ...c, status: "rejected" } : c
    ));
    // Update selected consultant in modal too
    setSelectedConsultant((prev) =>
      prev && prev.id === id ? { ...prev, status: "rejected" } : prev
    );
  };

  // DELETE FUNCTION
  const handleDelete = (id) => {
    setConsultants(consultants.filter((c) => c.id !== id));
    setSelectedConsultant(null);
  };

  // FILTER BY TAB AND SEARCH
  const filteredConsultants = consultants.filter((c) => {
    const matchesTab =
      activeTab === "All" ||
      activeTab === "Pending" ? c.status === "pending" :
      activeTab === "Approved" ? c.status === "approved" :
      activeTab === "Rejected" ? c.status === "rejected" :
      c.category === activeTab;
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.specialization.toLowerCase().includes(searchTerm.toLowerCase());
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
          <div className="page-header">
            <div>
              <h1>Consultants</h1>
              <p>Manage and approve consultant requests</p>
            </div>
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
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Category</th>
                  <th>Specialization</th>
                  <th>City</th>
                  <th>Fee</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredConsultants.length > 0 ? (
                  filteredConsultants.map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{c.email}</td>
                      <td>{c.phone}</td>
                      <td>
                        <span style={{
                          ...styles.categoryBadge,
                          backgroundColor:
                            c.category === "Doctor" ? "#dbeafe" :
                            c.category === "Tutor" ? "#dcfce7" :
                            c.category === "Lawyer" ? "#f3e8ff" :
                            "#ffedd5",
                          color:
                            c.category === "Doctor" ? "#2563eb" :
                            c.category === "Tutor" ? "#16a34a" :
                            c.category === "Lawyer" ? "#9333ea" :
                            "#ea580c",
                        }}>
                          {c.category}
                        </span>
                      </td>
                      <td>{c.specialization}</td>
                      <td>{c.city}</td>
                      <td>{c.fee}</td>
                      <td>
                        <span className={`status ${c.status}`}>
                          {c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                        </span>
                      </td>
                      <td className="actions">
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
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="9" style={{ textAlign: "center", padding: "30px", color: "gray" }}>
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
                  <p style={styles.infoValue}>{selectedConsultant.name}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Email</p>
                  <p style={styles.infoValue}>{selectedConsultant.email}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Phone</p>
                  <p style={styles.infoValue}>{selectedConsultant.phone}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>City</p>
                  <p style={styles.infoValue}>{selectedConsultant.city}</p>
                </div>
              </div>

              {/* PROFESSIONAL INFORMATION */}
              <h3 style={styles.sectionTitle}>Professional Information</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Category</p>
                  <p style={styles.infoValue}>{selectedConsultant.category}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Specialization</p>
                  <p style={styles.infoValue}>{selectedConsultant.specialization}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Experience</p>
                  <p style={styles.infoValue}>{selectedConsultant.experience}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Consultation Fee</p>
                  <p style={styles.infoValue}>{selectedConsultant.fee}</p>
                </div>
                <div style={styles.infoItem}>
                  <p style={styles.infoLabel}>Rating</p>
                  <p style={styles.infoValue}>⭐ {selectedConsultant.rating}</p>
                </div>
              </div>

              {/* SUBMITTED DOCUMENTS */}
              <h3 style={styles.sectionTitle}>Submitted Documents</h3>
              <div style={styles.documentsContainer}>
                <div style={styles.documentItem}>
                  <FileText size={20} color="#2563eb" />
                  <span style={styles.documentName}>
                    {selectedConsultant.documents.degree}
                  </span>
                  <button style={styles.viewDocButton}>View</button>
                </div>
                <div style={styles.documentItem}>
                  <FileText size={20} color="#2563eb" />
                  <span style={styles.documentName}>
                    {selectedConsultant.documents.certificate}
                  </span>
                  <button style={styles.viewDocButton}>View</button>
                </div>
                <div style={styles.documentItem}>
                  <FileText size={20} color="#2563eb" />
                  <span style={styles.documentName}>
                    {selectedConsultant.documents.cnic}
                  </span>
                  <button style={styles.viewDocButton}>View</button>
                </div>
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
};

export default Consultants;