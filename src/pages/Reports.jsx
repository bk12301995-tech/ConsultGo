import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import { Search, Download, FileText, RefreshCw } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LabelList, LineChart, Line,
} from "recharts";
import { supabase } from "../supabase";
import "../styles/global.css";

const reportConfig = {
  appointments: {
    title: "Appointment Report",
    description: "View and analyze consultation appointments.",
    columns: [
      { key: "id", label: "Appointment ID" },
      { key: "user", label: "User" },
      { key: "consultant", label: "Consultant" },
      { key: "category", label: "Category" },
      { key: "date", label: "Date" },
      { key: "fee", label: "Fee (Rs.)" },
      { key: "status", label: "Status" },
    ],
  },
  consultants: {
    title: "Consultant Report",
    description: "View registered consultants and their status.",
    columns: [
      { key: "id", label: "Consultant ID" },
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "category", label: "Category" },
      { key: "status", label: "Status" },
    ],
  },
  users: {
    title: "User Report",
    description: "View registered users on ConsultGo.",
    columns: [
      { key: "id", label: "User ID" },
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "role", label: "Role" },
    ],
  },
  payments: {
    title: "Payment Report",
    description:
      "View appointment fees and booking statuses. These are not verified payment transactions.",
    columns: [
      { key: "id", label: "Appointment ID" },
      { key: "users", label: "Users" },
      { key: "consultants", label: "Consultants" },
      { key: "date", label: "Date" },
      { key: "fee", label: "Fee (Rs.)" },
      { key: "status", label: "Status" },
    ],
  },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const STATUS_COLORS = {
  pending: "#f59e0b",
  confirmed: "#16a34a",
  completed: "#2563eb",
  cancelled: "#dc2626",
  approved: "#16a34a",
  rejected: "#dc2626",
};
const CATEGORY_COLORS = {
  Doctor: "#2563eb",
  Tutor: "#16a34a",
  Lawyer: "#9333ea",
  "Visa Consultant": "#ea580c",
};
const PALETTE = ["#2563eb", "#16a34a", "#9333ea", "#ea580c", "#0891b2", "#db2777"];

const ID_PREFIX = { appointments: "BK", payments: "BK", consultants: "CN", users: "US" };

const titleCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

const shortId = (type, id) =>
  `${ID_PREFIX[type] || "ID"}-${String(id ?? "").slice(0, 6).toUpperCase()}`;

const formatCategory = (c) => {
  const v = String(c || "").toLowerCase();
  if (v === "doctor") return "Doctor";
  if (v === "tutor") return "Tutor";
  if (v === "lawyer") return "Lawyer";
  if (v.includes("visa")) return "Visa Consultant";
  return c || "-";
};

const formatMoney = (n) => "Rs. " + Number(n || 0).toLocaleString("en-US");

const countBy = (rows, getKey) => {
  const counts = {};
  rows.forEach((r) => {
    const k = getKey(r);
    counts[k] = (counts[k] || 0) + 1;
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
};

// totals per month, filling empty months between the first and last record
const buildMonthly = (rows, valueOf) => {
  const totals = {};
  rows.forEach((r) => {
    const m = /^(\d{4})-(\d{2})/.exec(String(r.date || ""));
    if (!m) return;
    const key = `${m[1]}-${m[2]}`;
    totals[key] = (totals[key] || 0) + valueOf(r);
  });

  const keys = Object.keys(totals).sort();
  if (keys.length === 0) return [];

  const [startY, startM] = keys[0].split("-").map(Number);
  const [endY, endM] = keys[keys.length - 1].split("-").map(Number);

  const out = [];
  let y = startY;
  let m = startM;
  while (y < endY || (y === endY && m <= endM)) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push({ month: `${MONTHS[m - 1]} ${y}`, value: totals[key] || 0 });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out.slice(-12);
};
// monthly fees for the line chart: all listed fees, and confirmed + completed only
const buildMonthlyRevenue = (rows) => {
  const totals = {};
  rows.forEach((r) => {
    const m = /^(\d{4})-(\d{2})/.exec(String(r.date || ""));
    if (!m) return;
    const key = `${m[1]}-${m[2]}`;
    const fee = Number.isFinite(Number(r.fee)) ? Number(r.fee) : 0;
    if (!totals[key]) totals[key] = { listed: 0, confirmed: 0 };
    totals[key].listed += fee;
    if (r.status === "confirmed" || r.status === "completed") {
      totals[key].confirmed += fee;
    }
  });

  const keys = Object.keys(totals).sort();
  if (keys.length === 0) return [];

  const [startY, startM] = keys[0].split("-").map(Number);
  const [endY, endM] = keys[keys.length - 1].split("-").map(Number);

  const out = [];
  let y = startY;
  let m = startM;
  while (y < endY || (y === endY && m <= endM)) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    const t = totals[key] || { listed: 0, confirmed: 0 };
    out.push({ month: `${MONTHS[m - 1]} ${y}`, listed: t.listed, confirmed: t.confirmed });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out.slice(-12);
};

// ---------- small chart components (outside Reports so they are not re-created on each render) ----------

const ChartCard = ({ title, hasData, children, style }) => (
  <div style={{ ...styles.card, ...style }}>
    <h3 style={styles.cardTitle}>{title}</h3>
    {hasData ? children : <p style={styles.emptyChart}>No data to show for the current search.</p>}
  </div>
);

const axisLabel = (value, extra) => ({
  value,
  fontSize: 12,
  fill: "#64748b",
  ...extra,
});

const MonthlyBar = ({ title, data, name, money, xLabel, yLabel, style }) => (
  <ChartCard title={title} hasData={data.length > 0} style={style}>
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 22, right: 20, left: 20, bottom: 28 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 12 }}
          label={axisLabel(xLabel, { position: "insideBottom", offset: -18 })}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 12 }}
          label={axisLabel(yLabel, { angle: -90, position: "insideLeft", style: { textAnchor: "middle" } })}
        />
        <Tooltip cursor={{ fill: "#f1f5f9" }} formatter={(v) => (money ? formatMoney(v) : v)} />
        <Bar dataKey="value" name={name} fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={56}>
          <LabelList
            dataKey="value"
            position="top"
            formatter={(v) => (money ? formatMoney(v) : v)}
            style={{ fontSize: 12, fontWeight: 600, fill: "#1e2a38" }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </ChartCard>
);

const Donut = ({ title, data, style }) => (
  <ChartCard title={title} hasData={data.length > 0} style={style}>
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} />
          ))}
        </Pie>
        <Tooltip />
        <Legend
          verticalAlign="bottom"
          height={40}
          formatter={(value, entry) =>
            entry?.payload?.value != null ? `${value} (${entry.payload.value})` : value
          }
        />
      </PieChart>
    </ResponsiveContainer>
  </ChartCard>
);

const CategoryBar = ({ title, data, xLabel, yLabel, style }) => (
  <ChartCard title={title} hasData={data.length > 0} style={style}>
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 22, right: 20, left: 20, bottom: 28 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 12 }}
          label={axisLabel(xLabel, { position: "insideBottom", offset: -18 })}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 12 }}
          label={axisLabel(yLabel, { angle: -90, position: "insideLeft", style: { textAnchor: "middle" } })}
        />
        <Tooltip cursor={{ fill: "#f1f5f9" }} />
        <Bar dataKey="value" name="Records" radius={[6, 6, 0, 0]} maxBarSize={56}>
          {data.map((d) => (
            <Cell key={d.name} fill={CATEGORY_COLORS[d.name] || "#94a3b8"} />
          ))}
          <LabelList
            dataKey="value"
            position="top"
            style={{ fontSize: 12, fontWeight: 600, fill: "#1e2a38" }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </ChartCard>
);
const MonthlyLine = ({ title, data, xLabel, yLabel, style }) => (
  <ChartCard title={title} hasData={data.length > 0} style={style}>
    <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 8, right: 20, left: 20, bottom: 28 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis
          dataKey="month"
          tick={{ fontSize: 12 }}
          label={axisLabel(xLabel, { position: "insideBottom", offset: -18 })}
        />
        <YAxis
          tick={{ fontSize: 12 }}
          tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
          label={axisLabel(yLabel, { angle: -90, position: "insideLeft", style: { textAnchor: "middle" } })}
        />
        <Tooltip formatter={(v) => formatMoney(v)} />
        <Legend verticalAlign="top" align="right" height={36} />
        <Line
          type="monotone"
          dataKey="listed"
          name="All listed fees"
          stroke="#2563eb"
          strokeWidth={2.5}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
        <Line
          type="monotone"
          dataKey="confirmed"
          name="Confirmed & completed"
          stroke="#16a34a"
          strokeWidth={2.5}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  </ChartCard>
);
const Reports = () => {
  const location = useLocation();

  const reportType = location.pathname.split("/")[2] || "appointments";
  const config = reportConfig[reportType] || reportConfig.appointments;
  // the ID prefix and charts follow the report that is really shown
  const activeType = reportConfig[reportType] ? reportType : "appointments";

  const [rows, setRows] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // ignores answers from older requests (for example when you switch reports quickly)
  const requestId = useRef(0);

  const fetchReport = async () => {
    const id = ++requestId.current;
    setLoading(true);
    setErrorMessage("");

    try {
      let mapped = [];

      if (reportType === "users") {
        const result = await supabase.from("users").select("*");
        if (result.error) throw result.error;

        mapped = (result.data || []).map((u) => ({
          id: u.id,
          name: u.full_name || u.name || "-",
          email: u.email || "-",
          role: u.role || "users",
        }));
      } else if (reportType === "consultants") {
        const result = await supabase.from("consultants").select("*");
        if (result.error) throw result.error;
        const data = result.data || [];

        const userIds = [...new Set(data.map((c) => c.user_id).filter(Boolean))];

        let users = [];
        if (userIds.length > 0) {
          const userResult = await supabase.from("users").select("*").in("id", userIds);
          if (userResult.error) throw userResult.error;
          users = userResult.data || [];
        }

        mapped = data.map((c) => {
          const profile = users.find((u) => u.id === c.user_id);
          return {
            id: c.id,
            name: profile?.full_name || profile?.name || c.full_name || c.name || "-",
            email: profile?.email || c.email || "-",
            category: c.category || "-",
            status: c.status || "pending",
          };
        });
      } else {
        // Appointment report and payment-related report
        const result = await supabase
          .from("bookings")
          .select("*")
          .order("created_at", { ascending: false });
        if (result.error) throw result.error;
        const data = result.data || [];

        const userIds = [...new Set(data.map((a) => a.user_id).filter(Boolean))];
        const consultantIds = [...new Set(data.map((a) => a.consultant_id).filter(Boolean))];

        let users = [];
        let consultants = [];

        if (userIds.length > 0) {
          const userResult = await supabase.from("users").select("*").in("id", userIds);
          if (userResult.error) throw userResult.error;
          users = userResult.data || [];
        }

        if (consultantIds.length > 0) {
          const consultantResult = await supabase
            .from("consultants")
            .select("*")
            .in("id", consultantIds);
          if (consultantResult.error) throw consultantResult.error;
          consultants = consultantResult.data || [];
        }

        const consultantUserIds = [...new Set(consultants.map((c) => c.user_id).filter(Boolean))];

        let consultantUsers = [];
        if (consultantUserIds.length > 0) {
          const profileResult = await supabase
            .from("users")
            .select("*")
            .in("id", consultantUserIds);
          if (profileResult.error) throw profileResult.error;
          consultantUsers = profileResult.data || [];
        }

        mapped = data.map((a) => {
          const user = users.find((u) => u.id === a.user_id);
          const consultant = consultants.find((c) => c.id === a.consultant_id);
          const consultantUser = consultantUsers.find((u) => u.id === consultant?.user_id);

          const userName = user?.full_name || user?.name || "-";
          const consultantName =
            consultantUser?.full_name ||
            consultantUser?.name ||
            consultant?.full_name ||
            consultant?.name ||
            "-";

          return {
            id: a.id,
            user: userName,
            consultant: consultantName,
            // the payments report uses the keys "users" and "consultants"
            users: userName,
            consultants: consultantName,
            category: consultant?.category || "-",
            date: a.booking_date || a.appointment_date || "-",
            fee: a.fee ?? "-",
            status: a.status || "pending",
          };
        });
      }

      if (id !== requestId.current) return;
      setRows(mapped);
    } catch (error) {
      if (id !== requestId.current) return;
      console.error("Error fetching report:", error.message);
      setRows([]);
      setErrorMessage(error.message || "Could not load report data.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    setSearchTerm("");
    fetchReport();
  }, [reportType]);

  const search = searchTerm.trim().toLowerCase();

  const filteredRows = rows.filter(
    (row) =>
      shortId(activeType, row.id).toLowerCase().includes(search) ||
      config.columns.some((column) =>
        String(row[column.key] ?? "").toLowerCase().includes(search)
      )
  );

  const totalFees = rows.reduce((sum, row) => {
    const fee = Number(row.fee);
    return Number.isFinite(fee) ? sum + fee : sum;
  }, 0);

  // ---------- CHART DATA (follows the search box) ----------
  const feeOf = (r) => (Number.isFinite(Number(r.fee)) ? Number(r.fee) : 0);

  const statusData = countBy(filteredRows, (r) => r.status).map((d) => ({
    name: titleCase(String(d.name)),
    value: d.value,
    color: STATUS_COLORS[d.name] || "#94a3b8",
  }));

  const categoryData = countBy(filteredRows, (r) => formatCategory(r.category));

  const roleData = countBy(filteredRows, (r) => r.role).map((d, i) => ({
    name: titleCase(String(d.name)),
    value: d.value,
    color: PALETTE[i % PALETTE.length],
  }));

  const renderCharts = () => {
    const wide = { flex: "2 1 420px", minWidth: 0 };
    const narrow = { flex: "1 1 280px", minWidth: "260px" };

    if (activeType === "appointments") {
      return (
        <>
          <MonthlyBar title="Appointments per month" name="Appointments" data={buildMonthly(filteredRows, () => 1)} style={wide} />
          <Donut title="Appointments by status" data={statusData} style={narrow} />
          <CategoryBar title="Appointments by category" data={categoryData} style={{ flex: "1 1 100%", minWidth: 0 }} />
        </>
      );
    }
    if (activeType === "payments") {
      return (
        <>
          <MonthlyBar title="Listed fees per month" name="Listed fees" money xLabel="Month" yLabel="Fees (Rs.)" data={buildMonthly(filteredRows, feeOf)} style={wide} />
          <Donut title="Appointments by status" data={statusData} style={narrow} />
          <MonthlyLine title="Monthly revenue trend" xLabel="Month" yLabel="Fees (Rs.)" data={buildMonthlyRevenue(filteredRows)} style={{ flex: "1 1 100%", minWidth: 0 }} />
        </>
      );
    }
    if (activeType === "consultants") {
      return (
        <>
          <CategoryBar title="Consultants by category" xLabel="Category" yLabel="Consultants" data={categoryData} style={wide} />
          <Donut title="Consultants by status" data={statusData} style={narrow} />
        </>
      );
    }
    return <Donut title="Users by role" data={roleData} style={{ flex: "1 1 320px", minWidth: "260px", maxWidth: "520px" }} />;
  };

  const renderCell = (row, column) => {
    const value = row[column.key];
    if (column.key === "id") {
      return <span title={String(value)}>{shortId(activeType, value)}</span>;
    }
    if (column.key === "status") {
      return <span className={`status ${value}`}>{titleCase(String(value ?? "-"))}</span>;
    }
    if (column.key === "category") {
      return formatCategory(value);
    }
    return value ?? "-";
  };

  const exportCSV = () => {
    const escapeCSV = (value) => {
      let text = String(value ?? "");
      if (/^[=+\-@]/.test(text)) text = "'" + text; // blocks spreadsheet formulas
      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = config.columns.map((column) => column.label);

    // the export keeps the full IDs
    const csvRows = filteredRows.map((row) =>
      config.columns.map((column) => row[column.key])
    );

    const csvContent = [headers, ...csvRows]
      .map((r) => r.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${activeType}-report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="main">
        <Navbar />

        <div className="users-page">
          <div className="page-header report-header">
            <div>
              <h1>{config.title}</h1>
              <p>{config.description}</p>
            </div>

            <div className="report-actions">
              <button
                type="button"
                onClick={fetchReport}
                disabled={loading}
                className="report-button secondary"
              >
                <RefreshCw size={16} />
                Refresh
              </button>

              <button
                type="button"
                onClick={exportCSV}
                disabled={loading || filteredRows.length === 0}
                className="report-button"
              >
                <Download size={16} />
                Export CSV
              </button>
            </div>
          </div>

          <div className="stats-container">
            <div className="stat-card">
              <div className="card-icon blue">
                <FileText size={28} />
              </div>
              <div>
                <h3>{loading ? "..." : rows.length}</h3>
                <p>Total Records</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="card-icon green">
                <FileText size={28} />
              </div>
              <div>
                <h3>{loading ? "..." : filteredRows.length}</h3>
                <p>Matching Records</p>
              </div>
            </div>

            {(reportType === "appointments" || reportType === "payments") && (
              <div className="stat-card">
                <div className="card-icon purple">
                  <FileText size={28} />
                </div>
                <div>
                  <h3>{loading ? "..." : `Rs. ${totalFees.toLocaleString()}`}</h3>
                  <p>Total Listed Fees</p>
                </div>
              </div>
            )}
          </div>

          {/* CHARTS */}
          {!loading && !errorMessage && (
            <div style={styles.chartRow}>{renderCharts()}</div>
          )}

          <div className="table-container">
            <div className="table-header">
              <div className="table-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search report records..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {reportType === "payments" && (
              <p className="report-notice">
                Listed appointment fees are not proof of received payments. Payment
                verification requires actual payment records or verified transaction
                information.
              </p>
            )}

            {errorMessage && (
              <div className="report-error">
                <p>Could not load this report: {errorMessage}</p>
                <button type="button" onClick={fetchReport} className="report-button">
                  Try Again
                </button>
              </div>
            )}

            <div className="report-table-wrapper">
              <table className="report-table">
                <thead>
                  <tr>
                    {config.columns.map((column) => (
                      <th key={column.key} style={styles.cell}>
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={config.columns.length} className="report-empty">
                        Loading report...
                      </td>
                    </tr>
                  ) : errorMessage ? (
                    <tr>
                      <td colSpan={config.columns.length} className="report-empty">
                        Report data could not be loaded.
                      </td>
                    </tr>
                  ) : filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={config.columns.length} className="report-empty">
                        No records found.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row, index) => (
                      <tr key={`${row.id}-${index}`}>
                        {config.columns.map((column) => (
                          <td key={column.key} style={styles.cell}>
                            {renderCell(row, column)}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  chartRow: {
    display: "flex",
    gap: "20px",
    flexWrap: "wrap",
    alignItems: "stretch",
    margin: "20px 0",
  },
  card: {
    backgroundColor: "white",
    borderRadius: "15px",
    padding: "25px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
    boxSizing: "border-box",
  },
  cardTitle: {
    fontSize: "16px",
    fontWeight: "700",
    color: "#1e2a38",
    margin: "0 0 18px 0",
  },
  emptyChart: {
    color: "gray",
    fontSize: "14px",
    textAlign: "center",
    padding: "40px 0",
    margin: 0,
  },
    cell: {
    whiteSpace: "nowrap",
  },
};

export default Reports;
