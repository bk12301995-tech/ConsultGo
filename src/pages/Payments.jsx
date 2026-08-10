import { useState } from "react";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import {
  DollarSign, TrendingUp, CreditCard, XCircle,
  Search, Eye, Trash2, Download, ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";

const monthlyEarnings = [
  { month: "Jan", amount: 42000 },
  { month: "Feb", amount: 38000 },
  { month: "Mar", amount: 51000 },
  { month: "Apr", amount: 47000 },
  { month: "May", amount: 63000 },
  { month: "Jun", amount: 58000 },
  { month: "Jul", amount: 71000 },
  { month: "Aug", amount: 68000 },
  { month: "Sep", amount: 75000 },
  { month: "Oct", amount: 82000 },
  { month: "Nov", amount: 79000 },
  { month: "Dec", amount: 91000 },
];

const Payments = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("All");

  const [payments, setPayments] = useState([
    { id: 1, paymentId: "PAY-001", user: "John Smith", consultant: "Dr. Sarah Ali", category: "Doctor", date: "2025-06-01", amount: "Rs. 2,000", method: "JazzCash", status: "completed" },
    { id: 2, paymentId: "PAY-002", user: "Emma Davis", consultant: "Alex Brown", category: "Tutor", date: "2025-05-30", amount: "Rs. 1,000", method: "EasyPaisa", status: "completed" },
    { id: 3, paymentId: "PAY-003", user: "Michael Brown", consultant: "James Wilson", category: "Lawyer", date: "2025-05-28", amount: "Rs. 3,000", method: "Bank Transfer", status: "pending" },
    { id: 4, paymentId: "PAY-004", user: "Sara Khan", consultant: "Hassan Khan", category: "Visa Consultant", date: "2025-05-27", amount: "Rs. 5,000", method: "JazzCash", status: "completed" },
    { id: 5, paymentId: "PAY-005", user: "Ali Ahmed", consultant: "Dr. John Davis", category: "Doctor", date: "2025-05-26", amount: "Rs. 2,500", method: "EasyPaisa", status: "failed" },
    { id: 6, paymentId: "PAY-006", user: "Zara Malik", consultant: "Lisa Patel", category: "Tutor", date: "2025-05-25", amount: "Rs. 800", method: "Bank Transfer", status: "pending" },
    { id: 7, paymentId: "PAY-007", user: "Hassan Ali", consultant: "Dr. Sarah Ali", category: "Doctor", date: "2025-05-24", amount: "Rs. 2,000", method: "JazzCash", status: "refunded" },
    { id: 8, paymentId: "PAY-008", user: "Ayesha Raza", consultant: "James Wilson", category: "Lawyer", date: "2025-05-23", amount: "Rs. 3,000", method: "EasyPaisa", status: "completed" },
  ]);

  const tabs = ["All", "completed", "pending", "failed", "refunded"];

  const handleDelete = (id) => {
    setPayments(payments.filter((p) => p.id !== id));
  };

  // EXPORT PAYMENTS AS CSV
  const handleExport = () => {
    const headers = ["Payment ID", "User", "Consultant", "Category", "Date", "Amount", "Method", "Status"];

    const rows = payments.map((p) => [
      p.paymentId, p.user, p.consultant, p.category,
      p.date, p.amount, p.method, p.status
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "payments_report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredPayments = payments.filter((p) => {
    const matchesTab = activeTab === "All" || p.status === activeTab;
    const matchesSearch =
      p.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.consultant.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.paymentId.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const total = payments.length;
  const completed = payments.filter((p) => p.status === "completed").length;
  const pending = payments.filter((p) => p.status === "pending").length;
  const failed = payments.filter((p) => p.status === "failed").length;

  const statCards = [
    { title: "Total Revenue", value: "Rs. 7,65,000", change: "+14.2%", positive: true, icon: DollarSign, color: "green" },
    { title: "Completed", value: completed, change: "+8.5%", positive: true, icon: TrendingUp, color: "blue" },
    { title: "Pending", value: pending, change: "-2.1%", positive: false, icon: CreditCard, color: "orange" },
    { title: "Failed / Refunded", value: failed, change: "-1.3%", positive: false, icon: XCircle, color: "purple" },
  ];

  const statusColors = {
    completed: { bg: "#dcfce7", color: "#16a34a" },
    pending: { bg: "#fef9c3", color: "#ca8a04" },
    failed: { bg: "#fee2e2", color: "#dc2626" },
    refunded: { bg: "#f3e8ff", color: "#9333ea" },
  };

  const methodColors = {
    JazzCash: { bg: "#ffedd5", color: "#ea580c" },
    EasyPaisa: { bg: "#dcfce7", color: "#16a34a" },
    "Bank Transfer": { bg: "#dbeafe", color: "#2563eb" },
  };

  return (
    <div className="dashboard">
      <Sidebar />
      <div className="main">
        <Navbar />
        <div className="users-page">

          {/* PAGE HEADER */}
          <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h1>Payments</h1>
              <p>Track all transactions and revenue</p>
            </div>
            <button onClick={handleExport} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 18px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "8px", fontSize: "14px", fontWeight: "700", cursor: "pointer" }}>
              <Download size={16} /> Export
            </button>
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

          {/* LINE CHART */}
          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "15px", fontWeight: "700", color: "#1e2a38", margin: 0 }}>
                <TrendingUp size={18} color="#2563eb" /> Monthly Revenue
              </h3>
              <span style={{ backgroundColor: "#f1f5f9", color: "#64748b", fontSize: "12px", fontWeight: "600", padding: "4px 10px", borderRadius: "20px" }}>
                2025
              </span>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={monthlyEarnings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip formatter={(v) => `Rs. ${v.toLocaleString()}`} />
                <Legend />
                <Line type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} name="Revenue (Rs.)" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* TABLE */}
          <div className="table-container">
            <div className="table-header">
              <div className="table-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search by user, consultant or payment ID"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* FILTER TABS */}
            <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" }}>
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    padding: "8px 20px", borderRadius: "8px", border: "none",
                    cursor: "pointer", fontWeight: "600", fontSize: "14px", transition: "0.3s",
                    backgroundColor: activeTab === tab ? "#2563eb" : "#f1f5f9",
                    color: activeTab === tab ? "white" : "#64748b",
                    textTransform: "capitalize",
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* PAYMENTS TABLE */}
            <table>
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>User</th>
                  <th>Consultant</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.length > 0 ? filteredPayments.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: "600", color: "#2563eb" }}>{p.paymentId}</td>
                    <td>{p.user}</td>
                    <td>{p.consultant}</td>
                    <td>
                      <span style={{
                        padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: "600",
                        backgroundColor: p.category === "Doctor" ? "#dbeafe" : p.category === "Tutor" ? "#dcfce7" : p.category === "Lawyer" ? "#f3e8ff" : "#ffedd5",
                        color: p.category === "Doctor" ? "#2563eb" : p.category === "Tutor" ? "#16a34a" : p.category === "Lawyer" ? "#9333ea" : "#ea580c",
                      }}>
                        {p.category}
                      </span>
                    </td>
                    <td>{p.date}</td>
                    <td style={{ fontWeight: "700", color: "#1e2a38" }}>{p.amount}</td>
                    <td>
                      <span style={{
                        padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: "600",
                        backgroundColor: methodColors[p.method]?.bg,
                        color: methodColors[p.method]?.color,
                      }}>
                        {p.method}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        padding: "5px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "700",
                        backgroundColor: statusColors[p.status]?.bg,
                        color: statusColors[p.status]?.color,
                      }}>
                        {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                      </span>
                    </td>
                    <td className="actions">
                      <button className="view"><Eye size={16} /></button>
                      <button className="delete" onClick={() => handleDelete(p.id)}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="9" style={{ textAlign: "center", padding: "30px", color: "gray" }}>
                      No payments found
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

const cardStyle = {
  backgroundColor: "white",
  borderRadius: "14px",
  padding: "20px 24px",
  boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  border: "1px solid #f0f4f8",
  marginBottom: "20px",
};

export default Payments;