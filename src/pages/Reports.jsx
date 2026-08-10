import { useState } from "react";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import {
  BarChart2, TrendingUp, DollarSign, Users, Calendar,
  Download, FileText, Briefcase, XCircle, Clock,
  ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";

const monthlyRevenue = [
  { month: "Jan", revenue: 42000, bookings: 210 },
  { month: "Feb", revenue: 38000, bookings: 185 },
  { month: "Mar", revenue: 51000, bookings: 260 },
  { month: "Apr", revenue: 47000, bookings: 235 },
  { month: "May", revenue: 63000, bookings: 310 },
  { month: "Jun", revenue: 58000, bookings: 290 },
  { month: "Jul", revenue: 71000, bookings: 355 },
  { month: "Aug", revenue: 68000, bookings: 340 },
  { month: "Sep", revenue: 75000, bookings: 375 },
  { month: "Oct", revenue: 82000, bookings: 410 },
  { month: "Nov", revenue: 79000, bookings: 395 },
  { month: "Dec", revenue: 91000, bookings: 455 },
];

const categoryData = [
  { name: "Doctor", value: 38, color: "#2563eb" },
  { name: "Tutor", value: 24, color: "#16a34a" },
  { name: "Lawyer", value: 22, color: "#9333ea" },
  { name: "Visa Consultant", value: 16, color: "#ea580c" },
];

const topConsultants = [
  { name: "Dr. John Davis", category: "Doctor", bookings: 142, revenue: "Rs. 3,55,000", rating: "4.9" },
  { name: "James Wilson", category: "Lawyer", bookings: 118, revenue: "Rs. 3,54,000", rating: "4.7" },
  { name: "Hassan Khan", category: "Visa Consultant", bookings: 104, revenue: "Rs. 5,20,000", rating: "4.4" },
  { name: "Dr. Sarah Ali", category: "Doctor", bookings: 98, revenue: "Rs. 1,96,000", rating: "4.8" },
  { name: "Alex Brown", category: "Tutor", bookings: 87, revenue: "Rs. 87,000", rating: "4.5" },
];

const recentReports = [
  { id: 1, name: "Monthly Revenue Report – Nov 2025", type: "Revenue", date: "2025-11-30", size: "2.4 MB" },
  { id: 2, name: "Consultant Performance Q3 2025", type: "Performance", date: "2025-09-30", size: "1.8 MB" },
  { id: 3, name: "User Acquisition Report – Oct 2025", type: "Users", date: "2025-10-31", size: "1.2 MB" },
  { id: 4, name: "Booking Summary – Oct 2025", type: "Bookings", date: "2025-10-31", size: "980 KB" },
  { id: 5, name: "Monthly Revenue Report – Oct 2025", type: "Revenue", date: "2025-10-31", size: "2.1 MB" },
];

const appointmentStatusData = [
  { month: "Aug", completed: 210, cancelled: 30, upcoming: 115 },
  { month: "Sep", completed: 245, cancelled: 22, upcoming: 108 },
  { month: "Oct", completed: 280, cancelled: 18, upcoming: 112 },
  { month: "Nov", completed: 265, cancelled: 25, upcoming: 105 },
  { month: "Dec", completed: 310, cancelled: 15, upcoming: 130 },
];

const Reports = () => {
  const [dateRange, setDateRange] = useState("This Year");
  const [activeReportTab, setActiveReportTab] = useState("Revenue");

  const reportTabs = ["Revenue", "Bookings", "Users", "Performance"];

  const statCards = [
    { title: "Total Revenue", value: "Rs. 7,65,000", change: "+14.2%", positive: true, icon: DollarSign, color: "green" },
    { title: "Total Bookings", value: "3,820", change: "+8.5%", positive: true, icon: Calendar, color: "blue" },
    { title: "Active Consultants", value: "94", change: "+5.1%", positive: true, icon: Briefcase, color: "orange" },
    { title: "Cancelled Bookings", value: "143", change: "-3.2%", positive: false, icon: XCircle, color: "purple" },
  ];

  const filteredReports = recentReports.filter((r) => r.type === activeReportTab);

  return (
    <div className="dashboard">
      <Sidebar />
      <div className="main">
        <Navbar />
        <div className="users-page">

          {/* PAGE HEADER */}
          <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h1>Reports & Analytics</h1>
              <p>Track performance, revenue, and platform insights</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                style={{ padding: "9px 16px", borderRadius: "8px", border: "1.5px solid #e2e8f0", fontSize: "14px", fontWeight: "600", color: "#1e2a38", cursor: "pointer", outline: "none", backgroundColor: "white" }}
              >
                <option>This Week</option>
                <option>This Month</option>
                <option>This Quarter</option>
                <option>This Year</option>
              </select>
              <button style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 18px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "8px", fontSize: "14px", fontWeight: "700", cursor: "pointer" }}>
                <Download size={16} /> Export Report
              </button>
            </div>
          </div>

          {/* STAT CARDS */}
          <div className="stats-container">
            {statCards.map((card) => (
              <div className="stat-card" key={card.title}>
                <div className={`card-icon ${card.color}`}>
                  <card.icon size={28} />
                </div>
                <div>
                  <h3>{card.value}</h3>
                  <p>{card.title}</p>
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: "3px",
                    padding: "3px 8px", borderRadius: "20px", fontSize: "12px", fontWeight: "700", marginTop: "4px",
                    color: card.positive ? "#16a34a" : "#dc2626",
                    backgroundColor: card.positive ? "#dcfce7" : "#fee2e2",
                  }}>
                    {card.positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                    {card.change}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* CHARTS ROW 1 — Revenue Line + Pie */}
          <div style={{ display: "flex", gap: "20px", marginBottom: "20px", flexWrap: "wrap" }}>

            {/* LINE CHART */}
            <div style={cardStyle}>
              <div style={chartHeaderStyle}>
                <h3 style={chartTitleStyle}><TrendingUp size={18} color="#2563eb" /> Revenue Overview</h3>
                <span style={badgeStyle}>Monthly</span>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v / 1000}k`} />
                  <Tooltip formatter={(v) => `Rs. ${v.toLocaleString()}`} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} name="Revenue (Rs.)" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* PIE CHART */}
            <div style={{ ...cardStyle, flex: "0 0 300px" }}>
              <div style={chartHeaderStyle}>
                <h3 style={chartTitleStyle}><BarChart2 size={18} color="#2563eb" /> Bookings by Category</h3>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" paddingAngle={3}>
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
                {categoryData.map((item) => (
                  <div key={item.name} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: item.color, flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: "13px", color: "#475569" }}>{item.name}</span>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#1e2a38" }}>{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* BAR CHART — Appointment Status */}
          <div style={{ ...cardStyle, marginBottom: "20px" }}>
            <div style={chartHeaderStyle}>
              <h3 style={chartTitleStyle}><Clock size={18} color="#2563eb" /> Appointment Status Breakdown</h3>
              <span style={badgeStyle}>Last 5 Months</span>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={appointmentStatusData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" fill="#16a34a" name="Completed" radius={[4, 4, 0, 0]} />
                <Bar dataKey="upcoming" fill="#2563eb" name="Upcoming" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cancelled" fill="#dc2626" name="Cancelled" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* BOTTOM ROW */}
          <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>

            {/* TOP CONSULTANTS TABLE */}
            <div style={{ ...cardStyle, flex: 1 }}>
              <div style={chartHeaderStyle}>
                <h3 style={chartTitleStyle}><Users size={18} color="#2563eb" /> Top Performing Consultants</h3>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f8fafc" }}>
                    {["#", "Name", "Category", "Bookings", "Revenue", "Rating"].map((h) => (
                      <th key={h} style={{ padding: "12px 14px", fontSize: "13px", fontWeight: "700", color: "#64748b", textAlign: "left", borderBottom: "1px solid #f0f4f8" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {topConsultants.map((c, i) => (
                    <tr key={c.name} style={{ borderBottom: "1px solid #f8fafc" }}>
                      <td style={tdStyle}>
                        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "24px", height: "24px", borderRadius: "50%", backgroundColor: "#dbeafe", color: "#2563eb", fontSize: "12px", fontWeight: "700" }}>{i + 1}</span>
                      </td>
                      <td style={{ ...tdStyle, fontWeight: "600", color: "#1e2a38" }}>{c.name}</td>
                      <td style={tdStyle}>
                        <span style={{
                          padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: "600",
                          backgroundColor: c.category === "Doctor" ? "#dbeafe" : c.category === "Tutor" ? "#dcfce7" : c.category === "Lawyer" ? "#f3e8ff" : "#ffedd5",
                          color: c.category === "Doctor" ? "#2563eb" : c.category === "Tutor" ? "#16a34a" : c.category === "Lawyer" ? "#9333ea" : "#ea580c",
                        }}>{c.category}</span>
                      </td>
                      <td style={tdStyle}>{c.bookings}</td>
                      <td style={{ ...tdStyle, color: "#16a34a", fontWeight: "600" }}>{c.revenue}</td>
                      <td style={tdStyle}>⭐ {c.rating}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* RECENT REPORTS PANEL */}
            <div style={{ ...cardStyle, flex: "0 0 340px" }}>
              <div style={chartHeaderStyle}>
                <h3 style={chartTitleStyle}><FileText size={18} color="#2563eb" /> Recent Reports</h3>
              </div>

              {/* TABS */}
              <div style={{ display: "flex", gap: "6px", marginBottom: "16px", flexWrap: "wrap" }}>
                {reportTabs.map((tab) => (
                  <button key={tab} onClick={() => setActiveReportTab(tab)} style={{
                    padding: "6px 14px", borderRadius: "6px", border: "none", cursor: "pointer",
                    fontWeight: "600", fontSize: "13px", transition: "0.2s",
                    backgroundColor: activeReportTab === tab ? "#2563eb" : "transparent",
                    color: activeReportTab === tab ? "white" : "#64748b",
                  }}>
                    {tab}
                  </button>
                ))}
              </div>

              {/* REPORT ITEMS */}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px" }}>
                {filteredReports.length > 0 ? filteredReports.map((report) => (
                  <div key={report.id} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "11px 14px", backgroundColor: "#f8fafc", borderRadius: "10px", border: "1px solid #f0f4f8" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "8px", backgroundColor: "#dbeafe", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <FileText size={18} color="#2563eb" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: "13px", fontWeight: "600", color: "#1e2a38", margin: "0 0 3px 0", lineHeight: "1.3" }}>{report.name}</p>
                      <p style={{ fontSize: "12px", color: "#94a3b8", margin: 0 }}>{report.date} · {report.size}</p>
                    </div>
                    <button style={{ background: "transparent", border: "none", cursor: "pointer", padding: "6px", borderRadius: "6px", display: "flex", alignItems: "center" }}>
                      <Download size={15} color="#2563eb" />
                    </button>
                  </div>
                )) : (
                  <p style={{ textAlign: "center", color: "gray", padding: "20px 0" }}>No reports found</p>
                )}
              </div>

              <button style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "11px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "10px", fontWeight: "700", fontSize: "14px", cursor: "pointer" }}>
                <BarChart2 size={16} /> Generate New Report
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

const cardStyle = {
  flex: 1,
  backgroundColor: "white",
  borderRadius: "14px",
  padding: "20px 24px",
  boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  border: "1px solid #f0f4f8",
};

const chartHeaderStyle = {
  display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px",
};

const chartTitleStyle = {
  display: "flex", alignItems: "center", gap: "8px",
  fontSize: "15px", fontWeight: "700", color: "#1e2a38", margin: 0,
};

const badgeStyle = {
  backgroundColor: "#f1f5f9", color: "#64748b",
  fontSize: "12px", fontWeight: "600", padding: "4px 10px", borderRadius: "20px",
};

const tdStyle = {
  padding: "13px 14px", fontSize: "14px", color: "#475569",
};

export default Reports;