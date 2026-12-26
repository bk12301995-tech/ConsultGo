import { useEffect, useState } from "react";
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
import { supabase } from "../supabase";

const titleCase = (s) =>
  s ? String(s).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "-";

const rs = (n) => "Rs. " + Number(n || 0).toLocaleString("en-US");

const Dashboard = () => {
  const [stats, setStats] = useState({
    users: 0, consultants: 0, bookings: 0, revenue: 0, pending: 0,
  });
  const [activeConsultations, setActiveConsultations] = useState([]);
  const [bookingRequests, setBookingRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [loading, setLoading] = useState(true);

  const timeAgo = (iso) => {
    if (!iso) return "";
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hr ago`;
    return `${Math.floor(hrs / 24)} day(s) ago`;
  };

  const getDashboardData = async () => {
    setLoading(true);

    const { data: usersData, error: usersError } = await supabase
      .from("users")
      .select("id, full_name, role");
    const { data: consultantsData, error: consultantsError } = await supabase
      .from("consultants")
      .select("id, user_id, status");
    const { data: bookingsData, error: bookingsError } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (usersError || consultantsError || bookingsError) {
      console.error("Dashboard fetch error:",
        usersError?.message || consultantsError?.message || bookingsError?.message);
      setLoading(false);
      return;
    }

    // revenue comes from the customer payments an admin has approved
    const { data: paymentsData, error: paymentsError } = await supabase
      .from("payments")
      .select("amount, status, created_at, reviewed_at");
    if (paymentsError) {
      console.error("Could not read payments for revenue:", paymentsError.message);
    }

    const users = usersData || [];
    const consultants = consultantsData || [];
    const bookings = bookingsData || [];
    const approvedPayments = (paymentsData || []).filter(
      (p) => String(p.status || "").toLowerCase() === "approved"
    );

    const nameOf = (id) => users.find((u) => u.id === id)?.full_name || "-";

    // STAT CARDS
    setStats({
      users: users.filter((u) => u.role === "user" || u.role === "customer").length,
      consultants: consultants.filter((c) => c.status === "approved").length,
      bookings: bookings.length,
      revenue: paymentsError
        ? null
        : approvedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
      pending: consultants.filter((c) => c.status === "pending").length,
    });

    // LATEST BOOKINGS (latest 5)
    setActiveConsultations(
      bookings.slice(0, 5).map((b) => {
        const consultant = consultants.find((c) => c.id === b.consultant_id);
        return {
          id: b.id,
          user: nameOf(b.user_id),
          consultant: nameOf(consultant?.user_id),
          status: b.status || "pending",
        };
      })
    );

    // CONSULTANT REQUESTS (pending consultant applications)
    setBookingRequests(
      consultants
        .filter((c) => c.status === "pending")
        .map((c) => ({ id: c.id, name: nameOf(c.user_id) }))
    );

    // REVENUE PER MONTH (last 6 months, approved customer payments)
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, month: monthNames[d.getMonth()], revenue: 0 });
    }
    approvedPayments.forEach((p) => {
      const when = p.reviewed_at || p.created_at;
      if (!when) return;
      const d = new Date(when);
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.revenue += Number(p.amount || 0);
    });
    setRevenueData(months.map(({ month, revenue }) => ({ month, revenue })));

    // NOTIFICATIONS (latest bookings)
    const notificationText = (b) => {
      const who = nameOf(b.user_id);
      switch (b.status) {
        case "confirmed": return `Payment approved, booking confirmed for ${who}`;
        case "cancelled": return `Booking cancelled for ${who}`;
        case "accepted": return `Consultant accepted the booking of ${who}`;
        case "payment_review": return `Payment submitted by ${who} for review`;
        case "completed": return `Consultation completed for ${who}`;
        default: return `New booking from ${who}`;
      }
    };
    setNotifications(
      bookings.slice(0, 5).map((b) => ({
        id: b.id,
        text: notificationText(b),
        time: timeAgo(b.created_at),
      }))
    );

    setLoading(false);
  };

  useEffect(() => {
    getDashboardData();
  }, []);

  const updateConsultant = async (id, status) => {
    const { error } = await supabase.functions.invoke("updateConsultantStatus", {
      body: { consultantId: id, status },
    });
    if (error) {
      console.error("Error updating consultant:", error.message);
      alert("Could not update request.");
      return;
    }
    setBookingRequests((prev) => prev.filter((r) => r.id !== id));
    setStats((prev) => ({
      ...prev,
      pending: Math.max(prev.pending - 1, 0),
      consultants: status === "approved" ? prev.consultants + 1 : prev.consultants,
    }));
  };

  const handleApprove = (id) => updateConsultant(id, "approved");
  const handleReject = (id) => updateConsultant(id, "rejected");

  const statsData = [
    { title: "Total Users", value: stats.users, icon: Users, color: "blue" },
    { title: "Total Consultants", value: stats.consultants, icon: Briefcase, color: "purple" },
    { title: "Total Bookings", value: stats.bookings, icon: Calendar, color: "blue" },
    { title: "Total Revenue", value: stats.revenue === null ? "-" : rs(stats.revenue), icon: DollarSign, color: "green" },
    { title: "Pending Requests", value: stats.pending, icon: Clock, color: "orange" },
  ];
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

              {/* LATEST BOOKINGS TABLE */}
              <div className="table-container" style={{ marginBottom: "20px" }}>
                <div style={styles.panelHeader}>
                  <h3 style={styles.panelTitle}>Latest Bookings</h3>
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
                    {activeConsultations.length > 0 ? activeConsultations.map((c) => (
                      <tr key={c.id}>
                        <td>{c.user}</td>
                        <td>{c.consultant}</td>
                        <td>
                          <span className={`status ${c.status}`}>
                            {titleCase(c.status)}
                          </span>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="3" style={{ textAlign: "center", padding: "20px", color: "gray" }}>
                          {loading ? "Loading..." : "No bookings yet"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* REVENUE CHART */}
              <div style={styles.cardStyle}>
                <div style={styles.panelHeader}>
                  <h3 style={styles.panelTitle}>
                    <DollarSign size={18} color="#2563eb" style={{ verticalAlign: "middle", marginRight: "6px" }} />
                    Revenue (approved customer payments)
                  </h3>
                </div>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      width={70}
                      tickFormatter={(v) => Number(v).toLocaleString("en-US")}
                    />
                    <Tooltip formatter={(v) => [rs(v), "Revenue"]} />
                    <Bar dataKey="revenue" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div style={styles.rightCol}>

              {/* Consultant Requests */}
              <div style={{ ...styles.cardStyle, marginBottom: "20px" }}>
                <div style={styles.panelHeader}>
                  <h3 style={styles.panelTitle}>
                    <UserPlus size={18} color="#2563eb" style={{ verticalAlign: "middle", marginRight: "6px" }} />
                    Consultant Requests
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