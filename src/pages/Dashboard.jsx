import { useState } from "react";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import "../styles/global.css";
import {
  Users, Briefcase, Calendar, DollarSign, Clock,
  Bell, CheckCircle2, UserPlus,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";

const revenueData = [
  { month: "Jan", revenue: 320 },
  { month: "Feb", revenue: 260 },
  { month: "Mar", revenue: 400 },
  { month: "Apr", revenue: 310 },
  { month: "May", revenue: 380 },
  { month: "Jun", revenue: 290 },
];

const Dashboard = () => {
  const statsData = [
    { title: "Total Users", value: "12,500", icon: Users, color: "blue" },
    { title: "Total Consultants", value: "850", icon: Briefcase, color: "purple" },
    { title: "Total Bookings", value: "3,275", icon: Calendar, color: "blue" },
    { title: "Total Revenue", value: "$12,000", icon: DollarSign, color: "green" },
    { title: "Pending Requests", value: "12", icon: Clock, color: "orange" },
  ];

  const [activeConsultations] = useState([
    { id: 1, user: "John Smith", consultant: "Dr. Sarah Ali", status: "ongoing" },
    { id: 2, user: "Emma Davis", consultant: "Alex Brown", status: "upcoming" },
    { id: 3, user: "Michael Brown", consultant: "Lisa Patel", status: "completed" },
  ]);

  const [bookingRequests, setBookingRequests] = useState([
    { id: 1, name: "Mark Wilson" },
    { id: 2, name: "Sara Khan" },
    { id: 3, name: "Ali Ahmed" },
  ]);

  const [notifications] = useState([
    { id: 1, text: "New booking received", time: "2 min ago" },
    { id: 2, text: "User registered", time: "10 min ago" },
  ]);

  const handleApprove = (id) => {
    setBookingRequests((prev) => prev.filter((r) => r.id !== id));
  };

  const handleReject = (id) => {
    setBookingRequests((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="dashboard">
      <Sidebar />
      <div className="main">
        <Navbar />
        <div className="users-page">

          {/* PAGE HEADER */}
          <div className="page-header">
            <div>
              <h1>Dashboard</h1>
              <p>Overview of your platform's performance</p>
            </div>
          </div>

          {/* STAT CARDS */}
          <div className="stats-container" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
            {statsData.map((item) => (
              <div className="stat-card" key={item.title}>
                <div className={`card-icon ${item.color}`}>
                  <item.icon size={28} />
                </div>
                <div>
                  <h3>{item.value}</h3>
                  <p>{item.title}</p>
                </div>
              </div>
            ))}
          </div>

          {/* MAIN CONTENT: LEFT + RIGHT */}
          <div style={styles.contentRow}>

            {/* LEFT COLUMN */}
            <div style={styles.leftCol}>

              {/* ACTIVE CONSULTATIONS TABLE */}
              <div className="table-container" style={{ marginBottom: "20px" }}>
                <div style={styles.panelHeader}>
                  <h3 style={styles.panelTitle}>Active Consultations</h3>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Consultant</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeConsultations.map((c) => (
                      <tr key={c.id}>
                        <td>{c.user}</td>
                        <td>{c.consultant}</td>
                        <td>
                          <span className={`status ${c.status}`}>
                            {c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* REVENUE CHART */}
              <div style={styles.cardStyle}>
                <div style={styles.panelHeader}>
                  <h3 style={styles.panelTitle}>
                    <DollarSign size={18} color="#2563eb" style={{ verticalAlign: "middle", marginRight: "6px" }} />
                    Revenue
                  </h3>
                </div>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="revenue" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div style={styles.rightCol}>

              {/* BOOKING REQUESTS */}
              <div style={{ ...styles.cardStyle, marginBottom: "20px" }}>
                <div style={styles.panelHeader}>
                  <h3 style={styles.panelTitle}>
                    <UserPlus size={18} color="#2563eb" style={{ verticalAlign: "middle", marginRight: "6px" }} />
                    Booking Requests
                  </h3>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {bookingRequests.length > 0 ? bookingRequests.map((r) => (
                    <div key={r.id} style={styles.requestRow}>
                      <span style={styles.requestName}>{r.name}</span>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button style={styles.approveBtn} onClick={() => handleApprove(r.id)}>
                          Approve
                        </button>
                        <button style={styles.rejectBtn} onClick={() => handleReject(r.id)}>
                          Reject
                        </button>
                      </div>
                    </div>
                  )) : (
                    <p style={{ color: "gray", fontSize: "14px", textAlign: "center", padding: "10px 0" }}>
                      No pending requests
                    </p>
                  )}
                </div>
              </div>

              {/* NOTIFICATIONS */}
              <div style={styles.cardStyle}>
                <div style={styles.panelHeader}>
                  <h3 style={styles.panelTitle}>
                    <Bell size={18} color="#2563eb" style={{ verticalAlign: "middle", marginRight: "6px" }} />
                    Notifications
                  </h3>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {notifications.map((n) => (
                    <div key={n.id} style={styles.notificationRow}>
                      <CheckCircle2 size={16} color="#16a34a" style={{ flexShrink: 0, marginTop: "2px" }} />
                      <div>
                        <p style={{ margin: 0, fontSize: "14px", color: "#1e2a38", fontWeight: "500" }}>
                          {n.text}
                        </p>
                        <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#94a3b8" }}>
                          {n.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  contentRow: {
    display: "flex",
    gap: "20px",
    flexWrap: "wrap",
    alignItems: "flex-start",
  },
  leftCol: {
    flex: "2 1 500px",
    minWidth: 0,
  },
  rightCol: {
    flex: "1 1 300px",
    minWidth: "280px",
  },
  cardStyle: {
    backgroundColor: "white",
    borderRadius: "15px",
    padding: "25px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
  },
  panelHeader: {
    marginBottom: "18px",
  },
  panelTitle: {
    fontSize: "16px",
    fontWeight: "700",
    color: "#1e2a38",
    margin: 0,
    display: "flex",
    alignItems: "center",
  },
  requestRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 12px",
    backgroundColor: "#f8fafc",
    borderRadius: "10px",
  },
  requestName: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#1e2a38",
  },
  approveBtn: {
    backgroundColor: "#2563eb",
    color: "white",
    border: "none",
    padding: "7px 14px",
    borderRadius: "7px",
    fontSize: "13px",
    fontWeight: "600",
    cursor: "pointer",
  },
  rejectBtn: {
    backgroundColor: "#dc2626",
    color: "white",
    border: "none",
    padding: "7px 14px",
    borderRadius: "7px",
    fontSize: "13px",
    fontWeight: "600",
    cursor: "pointer",
  },
  notificationRow: {
    display: "flex",
    gap: "10px",
    padding: "10px 12px",
    backgroundColor: "#f8fafc",
    borderRadius: "10px",
  },
};

export default Dashboard;