import { useState } from "react";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import { Search, Eye, Pencil, Trash2, Calendar, Clock, CheckCircle, XCircle } from "lucide-react";

const Appointments = () => {
  const [activeTab, setActiveTab] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const [appointments, setAppointments] = useState([
    // DOCTORS
    { id: 1, user: "John Smith", consultant: "Dr. Sarah Ali", category: "Doctor", date: "2025-06-01", time: "10:00 AM", status: "upcoming" },
    { id: 2, user: "Emma Davis", consultant: "Dr. John Davis", category: "Doctor", date: "2025-05-30", time: "02:00 PM", status: "completed" },
    // TUTORS
    { id: 3, user: "Michael Brown", consultant: "Alex Brown", category: "Tutor", date: "2025-05-28", time: "11:00 AM", status: "ongoing" },
    { id: 4, user: "Sara Khan", consultant: "Lisa Patel", category: "Tutor", date: "2025-05-27", time: "09:00 AM", status: "cancelled" },
    // LAWYERS
    { id: 5, user: "Ali Ahmed", consultant: "James Wilson", category: "Lawyer", date: "2025-05-26", time: "03:00 PM", status: "upcoming" },
    { id: 6, user: "Zara Malik", consultant: "Emma Davis", category: "Lawyer", date: "2025-05-25", time: "01:00 PM", status: "completed" },
    // VISA CONSULTANTS
    { id: 7, user: "Hassan Khan", consultant: "Hassan Khan", category: "Visa Consultant", date: "2025-05-24", time: "12:00 PM", status: "upcoming" },
    { id: 8, user: "Ayesha Raza", consultant: "Sara Ahmed", category: "Visa Consultant", date: "2025-05-23", time: "04:00 PM", status: "cancelled" },
  ]);

  const handleDelete = (id) => {
    setAppointments(appointments.filter((a) => a.id !== id));
  };

  // FILTER BY TAB AND SEARCH
  const filteredAppointments = appointments.filter((a) => {
    const matchesTab = activeTab === "All" || a.category === activeTab;
    const matchesSearch =
      a.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.consultant.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesTab && matchesSearch;
  });

  // STAT CARD COUNTS
  const total = appointments.length;
  const upcoming = appointments.filter((a) => a.status === "upcoming").length;
  const completed = appointments.filter((a) => a.status === "completed").length;
  const cancelled = appointments.filter((a) => a.status === "cancelled").length;

  const tabs = ["All", "Doctor", "Tutor", "Lawyer", "Visa Consultant"];

  return (
    <div className="dashboard">
      <Sidebar />
      <div className="main">
        <Navbar />
        <div className="users-page">

          {/* PAGE HEADER */}
          <div className="page-header">
            <div>
              <h1>Appointments</h1>
              <p>Manage all scheduled appointments</p>
            </div>
          </div>

          {/* STAT CARDS */}
          <div className="stats-container">
            <div className="stat-card">
              <div className="card-icon blue"><Calendar size={28} /></div>
              <div><h3>{total}</h3><p>Total</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon orange"><Clock size={28} /></div>
              <div><h3>{upcoming}</h3><p>Upcoming</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon green"><CheckCircle size={28} /></div>
              <div><h3>{completed}</h3><p>Completed</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon purple"><XCircle size={28} /></div>
              <div><h3>{cancelled}</h3><p>Cancelled</p></div>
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
                  placeholder="Search by user or consultant"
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
                </button>
              ))}
            </div>

            {/* TABLE */}
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Consultant</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.length > 0 ? (
                  filteredAppointments.map((appt) => (
                    <tr key={appt.id}>
                      <td>{appt.user}</td>
                      <td>{appt.consultant}</td>
                      <td>
                        <span style={{
                          ...styles.categoryBadge,
                          backgroundColor:
                            appt.category === "Doctor" ? "#dbeafe" :
                            appt.category === "Tutor" ? "#dcfce7" :
                            appt.category === "Lawyer" ? "#f3e8ff" :
                            "#ffedd5",
                          color:
                            appt.category === "Doctor" ? "#2563eb" :
                            appt.category === "Tutor" ? "#16a34a" :
                            appt.category === "Lawyer" ? "#9333ea" :
                            "#ea580c",
                        }}>
                          {appt.category}
                        </span>
                      </td>
                      <td>{appt.date}</td>
                      <td>{appt.time}</td>
                      <td>
                        <span className={`status ${appt.status}`}>
                          {appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}
                        </span>
                      </td>
                      <td className="actions">
                        <button className="view"><Eye size={16} /></button>
                        <button className="edit"><Pencil size={16} /></button>
                        <button className="delete" onClick={() => handleDelete(appt.id)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center", padding: "30px", color: "gray" }}>
                      No appointments found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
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
  },
  categoryBadge: {
    padding: "5px 10px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: "600",
  },
};

export default Appointments;
