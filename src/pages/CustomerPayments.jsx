import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import {
  FileText, Clock, DollarSign, AlertTriangle, TrendingUp,
  Search, Eye, RefreshCw, X, ArrowLeft,
} from "lucide-react";
import { supabase } from "../supabase";

const PAGE_SIZE = 10;
const PROOF_BUCKET = "payment-proofs";
const COMMISSION_PERCENT = 10; // used only when a booking has no payout record yet

const titleCase = (s) =>
  s ? String(s).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "-";

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

const hasValue = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));

const money = (v) => "Rs. " + num(v).toLocaleString("en-US");

const shortId = (prefix, id) => `${prefix}-${String(id ?? "").slice(0, 6).toUpperCase()}`;

const formatDateTime = (v) => (v ? new Date(v).toLocaleString() : "-");

const getFunctionError = async (error) => {
  try {
    const body = await error.context.json();
    if (body?.error) return body.error;
  } catch { }
  return error.message;
};

const STATUS_STYLE = {
  pending: { bg: "#fef9c3", color: "#ca8a04" },
  approved: { bg: "#dcfce7", color: "#16a34a" },
  verified: { bg: "#dcfce7", color: "#16a34a" },
  confirmed: { bg: "#dcfce7", color: "#16a34a" },
  rejected: { bg: "#fee2e2", color: "#dc2626" },
  cancelled: { bg: "#fee2e2", color: "#dc2626" },
};

const Badge = ({ bg, color, children }) => (
  <span style={{ ...styles.badge, backgroundColor: bg, color }}>{children}</span>
);

const StatusBadge = ({ status }) => {
  const s = STATUS_STYLE[status] || { bg: "#f1f5f9", color: "#64748b" };
  return <Badge bg={s.bg} color={s.color}>{titleCase(status)}</Badge>;
};

const InfoItem = ({ label, children }) => (
  <div style={styles.infoItem}>
    <p style={styles.infoLabel}>{label}</p>
    <div style={styles.infoValue}>{children}</div>
  </div>
);

const CustomerPayments = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [page, setPage] = useState(1);

  const [detailRow, setDetailRow] = useState(null);
  const [shotUrl, setShotUrl] = useState("");
  const [shotLoading, setShotLoading] = useState(false);
  const [shotError, setShotError] = useState("");

  // REVIEW (approve / reject)
  const [moneyChecked, setMoneyChecked] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const requestId = useRef(0);
  const shotRequest = useRef(0);

  // ---------- LOAD DATA ----------
  const loadData = async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");

    const { data: payments, error: paymentsError } = await supabase
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false });

    if (id !== requestId.current) return;

    if (paymentsError) {
      console.error("Error fetching payments:", paymentsError.message);
      setError(
        /permission denied/i.test(paymentsError.message)
          ? "The admin is not allowed to read customer payments yet. Run: grant select on public.payments to authenticated;"
          : "Could not load customer payments: " + paymentsError.message
      );
      setRows([]);
      setLoading(false);
      return;
    }

    const list = payments || [];
    const bookingIds = [...new Set(list.map((p) => p.booking_id).filter(Boolean))];
    const userIds = [...new Set(list.map((p) => p.user_id).filter(Boolean))];

    let bookings = [];
    if (bookingIds.length > 0) {
      const res = await supabase
        .from("bookings")
        .select("id, fee, status, booking_date")
        .in("id", bookingIds);
      bookings = res.data || [];
    }

    let users = [];
    if (userIds.length > 0) {
      const res = await supabase.from("users").select("id, full_name, email").in("id", userIds);
      users = res.data || [];
    }

    // payout records hold the commission the app calculated for each booking
    let payoutRows = [];
    if (bookingIds.length > 0) {
      const res = await supabase
        .from("payouts")
        .select("booking_id, commission_percent, commission_amount, net_amount")
        .in("booking_id", bookingIds);
      if (res.error) console.error("Could not read payouts:", res.error.message);
      payoutRows = res.data || [];
    }

    if (id !== requestId.current) return;

    // payments that use the same transaction ID on a DIFFERENT booking are suspicious
    const txBookings = {};
    list.forEach((p) => {
      const t = String(p.transaction_id || "").trim().toLowerCase();
      if (!t) return;
      if (!txBookings[t]) txBookings[t] = new Set();
      txBookings[t].add(p.booking_id);
    });

    const mapped = list.map((p) => {
      const booking = bookings.find((b) => b.id === p.booking_id);
      const user = users.find((u) => u.id === p.user_id);
      const tx = String(p.transaction_id || "").trim();
      const amount = num(p.amount);
      const fee = booking ? num(booking.fee) : null;

      // ConsultGo's share: from the payout record if it exists, otherwise the expected 10%
      const payout = payoutRows.find((x) => x.booking_id === p.booking_id);
      const fromPayout = Boolean(payout) && hasValue(payout.commission_amount);
      const percent = fromPayout && hasValue(payout.commission_percent)
        ? num(payout.commission_percent)
        : COMMISSION_PERCENT;
      const commission = fromPayout
        ? num(payout.commission_amount)
        : Math.round((amount * COMMISSION_PERCENT) / 100);
      const toConsultant = fromPayout && hasValue(payout.net_amount)
        ? num(payout.net_amount)
        : amount - commission;

      return {
        id: p.id,
        shortId: shortId("PY", p.id),
        bookingId: p.booking_id,
        bookingShort: shortId("BK", p.booking_id),
        customer: p.patient_name || user?.full_name || "-",
        email: user?.email || "-",
        consultant: p.consultant_name || "-",
        method: p.method || "",
        txId: tx,
        amount,
        fee,
        percent,
        commission,
        toConsultant,
        fromPayout,
        hasBooking: Boolean(booking),
        amountOk: fee !== null && Math.abs(amount - fee) <= 0.5,
        duplicateTx: tx !== "" && txBookings[tx.toLowerCase()].size > 1,
        screenshot: p.screenshot_path || "",
        status: String(p.status || "").toLowerCase(),
        bookingStatus: booking?.status || "",
        bookingDate: booking?.booking_date || "",
        createdAt: p.created_at,
        reviewNote: p.review_note || "",
        reviewedAt: p.reviewed_at || null,
      };
    });

    setRows(mapped);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // ---------- SUMMARY CARDS ----------
  const waiting = rows.filter((r) => r.status === "pending");
  const approved = rows.filter((r) => r.status === "approved");
  // only payments still waiting can need attention; reviewed ones are finished
  const needsAttention = waiting.filter((r) => !r.amountOk || r.duplicateTx);
  const sumOf = (list, key) => list.reduce((t, r) => t + r[key], 0);

  const cards = [
    { title: "Customer Payments", value: rows.length, note: "submitted from the app", icon: FileText, color: "blue" },
    { title: "Waiting for Review", value: waiting.length, note: "status: pending", icon: Clock, color: "orange" },
    { title: "Amount Waiting", value: money(sumOf(waiting, "amount")), note: "not yet verified", icon: DollarSign, color: "green" },
    { title: "Needs Attention", value: needsAttention.length, note: "waiting, and amount differs or ID reused", icon: AlertTriangle, color: "purple" },
    { title: "Your Profit (approved)", value: money(sumOf(approved, "commission")), note: `ConsultGo share of ${approved.length} approved payments`, icon: TrendingUp, color: "green" },
  ];

  // ---------- TABS, FILTER, PAGINATION ----------
  const statuses = [...new Set(rows.map((r) => r.status).filter(Boolean))];
  const tabs = ["all", ...statuses];
  const currentTab = tabs.includes(activeTab) ? activeTab : "all";

  const q = searchTerm.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    const matchesTab = currentTab === "all" || r.status === currentTab;
    const matchesSearch =
      !q ||
      r.shortId.toLowerCase().includes(q) ||
      r.bookingShort.toLowerCase().includes(q) ||
      r.customer.toLowerCase().includes(q) ||
      r.consultant.toLowerCase().includes(q) ||
      r.txId.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  // ---------- DETAILS + SCREENSHOT ----------
  const openDetail = async (row) => {
    const id = ++shotRequest.current;
    setDetailRow(row);
    setShotUrl("");
    setShotError("");
    setShotLoading(false);
    setMoneyChecked(false);
    setRejectOpen(false);
    setRejectReason("");
    setReviewError("");
    setNotice("");

    if (!row.screenshot) {
      setShotError("No screenshot was uploaded for this payment.");
      return;
    }

    setShotLoading(true);
    const { data, error: signError } = await supabase.storage
      .from(PROOF_BUCKET)
      .createSignedUrl(row.screenshot, 600);

    if (id !== shotRequest.current) return;

    setShotLoading(false);

    if (signError || !data?.signedUrl) {
      console.error("Could not load screenshot:", signError?.message);
      setShotError("Could not load the screenshot. Check the admin read permission on the payment-proofs bucket.");
      return;
    }
    setShotUrl(data.signedUrl);
  };

  const closeDetail = () => {
    if (reviewing) return;
    shotRequest.current += 1; // ignore any answer still on its way
    setDetailRow(null);
    setShotUrl("");
    setShotError("");
    setShotLoading(false);
    setMoneyChecked(false);
    setRejectOpen(false);
    setRejectReason("");
    setReviewError("");
  };

  const isPdf = detailRow ? /\.pdf$/i.test(detailRow.screenshot) : false;

  // why Approve is not available yet (empty text means it is available)
  const approveBlocker = !detailRow
    ? ""
    : !detailRow.hasBooking
      ? "The booking for this payment was not found."
      : !detailRow.amountOk
        ? "The amount sent is different from the booking fee."
        : detailRow.duplicateTx
          ? "This transaction ID is used on another booking."
          : !detailRow.screenshot
            ? "No screenshot was uploaded."
            : !moneyChecked
              ? "Check your own account first, then tick the box above."
              : "";

  const canApprove = Boolean(detailRow) && detailRow.status === "pending" && approveBlocker === "" && !reviewing;

  // ---------- APPROVE / REJECT ----------
  const submitReview = async (decision) => {
    if (!detailRow || reviewing) return;
    setReviewError("");

    const reason = rejectReason.trim();

    if (decision === "approve" && !canApprove) {
      setReviewError(approveBlocker || "This payment cannot be approved.");
      return;
    }
    if (decision === "reject" && reason.length < 5) {
      setReviewError("Write the reason for rejecting (at least 5 characters).");
      return;
    }

    const question =
      decision === "approve"
        ? `Approve this payment of ${money(detailRow.amount)} and confirm the booking?`
        : "Reject this payment and cancel the booking?";
    if (!window.confirm(question)) return;

    setReviewing(true);
    const { error: fnError } = await supabase.functions.invoke("reviewPayment", {
      body: { paymentId: detailRow.id, decision, reason },
    });
    setReviewing(false);

    if (fnError) {
      setReviewError(await getFunctionError(fnError));
      return;
    }

    const who = detailRow.customer;
    shotRequest.current += 1;
    setDetailRow(null);
    setShotUrl("");
    setShotError("");
    setMoneyChecked(false);
    setRejectOpen(false);
    setRejectReason("");
    setNotice(
      decision === "approve"
        ? `Payment from ${who} was approved. The booking is confirmed.`
        : `Payment from ${who} was rejected. The booking was cancelled.`
    );
    loadData();
  };

  return (
    <div className="dashboard">
      <Sidebar />
      <div className="main">
        <Navbar />
        <div className="users-page">

          {/* PAGE HEADER */}
          <div className="page-header" style={styles.headerRow}>
            <div>
              <h1>Customer Payments</h1>
              <p>Review the payments customers submitted in the app, then approve or reject them</p>
            </div>
            <div style={styles.headerButtons}>
              <Link to="/payments" style={{ ...styles.secondaryButton, textDecoration: "none" }}>
                <ArrowLeft size={16} /> Consultant payouts
              </Link>
              <button
                style={{ ...styles.secondaryButton, opacity: loading ? 0.6 : 1 }}
                disabled={loading}
                onClick={loadData}
              >
                <RefreshCw size={16} /> Refresh
              </button>
            </div>
          </div>

          {notice && <p style={styles.successText} role="status">{notice}</p>}
          {error && <p style={styles.errorText} role="alert">{error}</p>}

          {/* SUMMARY CARDS */}
          <div className="stats-container" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
            {cards.map((card) => (
              <div className="stat-card" key={card.title}>
                <div className={`card-icon ${card.color}`}>
                  <card.icon size={28} />
                </div>
                <div>
                  <h3>{loading ? "..." : card.value}</h3>
                  <p>{card.title}</p>
                  <p style={styles.cardNote}>{loading ? "" : card.note}</p>
                </div>
              </div>
            ))}
          </div>

          {/* TABLE */}
          <div className="table-container">
            <div className="table-header">
              <div className="table-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search by customer, consultant, transaction ID or booking ID"
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                />
              </div>
            </div>

            <div style={styles.tabContainer}>
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setActiveTab(tab); setPage(1); }}
                  style={{
                    ...styles.tabButton,
                    backgroundColor: currentTab === tab ? "#2563eb" : "#f1f5f9",
                    color: currentTab === tab ? "white" : "#64748b",
                  }}
                >
                  {tab === "all" ? "All" : titleCase(tab)}
                </button>
              ))}
            </div>

            <div style={styles.tableWrapper}>
              <table className="appt-table">
                <thead>
                  <tr>
                    <th>Payment ID</th>
                    <th>Booking</th>
                    <th>Customer</th>
                    <th>Consultant</th>
                    <th>Method</th>
                    <th>Transaction ID</th>
                    <th>Amount sent</th>
                    <th>Booking fee</th>
                    <th>ConsultGo share</th>
                    <th>Check</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length > 0 ? (
                    pageRows.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: "600", color: "#2563eb" }} title={r.id}>{r.shortId}</td>
                        <td title={r.bookingId}>{r.bookingShort}</td>
                        <td>{r.customer}</td>
                        <td>{r.consultant}</td>
                        <td>{titleCase(r.method)}</td>
                        <td>{r.txId || "-"}</td>
                        <td style={{ fontWeight: "700" }}>{money(r.amount)}</td>
                        <td>{r.fee === null ? "-" : money(r.fee)}</td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          {r.status === "rejected" ? "-" : `${money(r.commission)} (${r.percent}%)`}
                        </td>
                        <td>
                          <div style={styles.checkCell}>
                            {!r.hasBooking ? (
                              <Badge bg="#ffedd5" color="#ea580c">No booking</Badge>
                            ) : r.amountOk ? (
                              <Badge bg="#dcfce7" color="#16a34a">Match</Badge>
                            ) : (
                              <Badge bg="#fee2e2" color="#dc2626">Mismatch</Badge>
                            )}
                            {r.duplicateTx && <Badge bg="#fee2e2" color="#dc2626">ID reused</Badge>}
                          </div>
                        </td>
                        <td><StatusBadge status={r.status} /></td>
                        <td>
                          <div className="row-actions">
                            <button className="view" onClick={() => openDetail(r)} title="View, approve or reject">
                              <Eye size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="12" style={{ textAlign: "center", padding: "30px", color: "gray" }}>
                        {loading ? "Loading customer payments..." : "No customer payments found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filtered.length > 0 && (
              <div style={styles.pagination}>
                <span style={styles.pageInfo}>
                  Showing {startIndex + 1}-{Math.min(startIndex + PAGE_SIZE, filtered.length)} of {filtered.length}
                </span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    style={{ ...styles.pageButton, opacity: safePage === 1 ? 0.5 : 1 }}
                    disabled={safePage === 1}
                    onClick={() => setPage(safePage - 1)}
                  >
                    Previous
                  </button>
                  <button
                    style={{ ...styles.pageButton, opacity: safePage === totalPages ? 0.5 : 1 }}
                    disabled={safePage === totalPages}
                    onClick={() => setPage(safePage + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DETAILS + REVIEW POPUP */}
      {detailRow && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalBox}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Customer Payment</h2>
              <button onClick={closeDetail} style={styles.closeButton} disabled={reviewing}>
                <X size={20} />
              </button>
            </div>

            <div style={styles.modalBody}>
              <div style={{ marginBottom: "14px" }}>
                <StatusBadge status={detailRow.status} />
              </div>

              {!detailRow.hasBooking && (
                <p style={styles.errorText}>The booking for this payment was not found.</p>
              )}
              {detailRow.hasBooking && !detailRow.amountOk && (
                <p style={styles.errorText}>
                  The amount sent ({money(detailRow.amount)}) is different from the booking fee ({money(detailRow.fee)}).
                </p>
              )}
              {detailRow.duplicateTx && (
                <p style={styles.errorText}>
                  This transaction ID is used on another booking. Check it carefully.
                </p>
              )}

              <div style={styles.infoGrid}>
                <InfoItem label="Payment ID">{detailRow.shortId}</InfoItem>
                <InfoItem label="Booking">{detailRow.bookingShort}</InfoItem>
                <InfoItem label="Customer">{detailRow.customer}</InfoItem>
                <InfoItem label="Customer email">{detailRow.email}</InfoItem>
                <InfoItem label="Consultant">{detailRow.consultant}</InfoItem>
                <InfoItem label="Booking date">{detailRow.bookingDate || "-"}</InfoItem>
                <InfoItem label="Payment method">{titleCase(detailRow.method)}</InfoItem>
                <InfoItem label="Transaction ID">{detailRow.txId || "-"}</InfoItem>
                <InfoItem label="Amount sent by customer">{money(detailRow.amount)}</InfoItem>
                <InfoItem label="Booking fee">{detailRow.fee === null ? "-" : money(detailRow.fee)}</InfoItem>
                <InfoItem label={`ConsultGo share (${detailRow.percent}%)`}>{money(detailRow.commission)}</InfoItem>
                <InfoItem label="To pay the consultant">{money(detailRow.toConsultant)}</InfoItem>
                <InfoItem label="Booking status">{titleCase(detailRow.bookingStatus)}</InfoItem>
                <InfoItem label="Submitted on">{formatDateTime(detailRow.createdAt)}</InfoItem>
              </div>

              <p style={{ ...styles.hint, marginTop: "12px" }}>
                {detailRow.status === "rejected"
                  ? "This payment was rejected, so there is no share and nothing to pay the consultant."
                  : detailRow.fromPayout
                    ? "The share and the consultant's amount are taken from the payout record."
                    : `The share is the expected ${COMMISSION_PERCENT}%. The payout record does not exist yet.`}
              </p>

              <h3 style={styles.sectionTitle}>Payment screenshot</h3>
              {shotLoading && <p style={styles.hint}>Loading screenshot...</p>}
              {!shotLoading && shotError && <p style={styles.errorText}>{shotError}</p>}
              {!shotLoading && shotUrl && !isPdf && (
                <img src={shotUrl} alt="Payment screenshot" style={styles.shot} />
              )}
              {!shotLoading && shotUrl && (
                <a href={shotUrl} target="_blank" rel="noopener noreferrer" style={styles.shotLink}>
                  Open {isPdf ? "the file" : "the screenshot"} in a new tab
                </a>
              )}

              {/* REVIEW */}
              {detailRow.status === "pending" ? (
                <>
                  <h3 style={styles.sectionTitle}>Review this payment</h3>

                  {reviewError && <p style={styles.errorText} role="alert">{reviewError}</p>}

                  <label style={styles.confirmRow}>
                    <input
                      type="checkbox"
                      checked={moneyChecked}
                      onChange={(e) => setMoneyChecked(e.target.checked)}
                    />
                    <span>
                      I checked ConsultGo's own {titleCase(detailRow.method)} account and saw{" "}
                      {money(detailRow.amount)} arrive with transaction ID {detailRow.txId || "(none)"}.
                    </span>
                  </label>

                  {!rejectOpen ? (
                    <>
                      <div style={styles.actionRow}>
                        <button
                          style={{ ...styles.approveButton, opacity: canApprove ? 1 : 0.5 }}
                          disabled={!canApprove}
                          onClick={() => submitReview("approve")}
                        >
                          {reviewing ? "Saving..." : "Approve payment"}
                        </button>
                        <button
                          style={styles.rejectButton}
                          disabled={reviewing}
                          onClick={() => { setRejectOpen(true); setReviewError(""); }}
                        >
                          Reject
                        </button>
                      </div>
                      {approveBlocker && <p style={{ ...styles.hint, marginTop: "10px" }}>{approveBlocker}</p>}
                    </>
                  ) : (
                    <>
                      <label style={styles.label}>Reason for rejecting</label>
                      <textarea
                        style={styles.textarea}
                        rows={3}
                        placeholder="For example: money not received, or the screenshot does not match"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                      />
                      <div style={styles.actionRow}>
                        <button
                          style={styles.rejectButton}
                          disabled={reviewing}
                          onClick={() => submitReview("reject")}
                        >
                          {reviewing ? "Saving..." : "Confirm rejection"}
                        </button>
                        <button
                          style={styles.cancelButton}
                          disabled={reviewing}
                          onClick={() => { setRejectOpen(false); setRejectReason(""); setReviewError(""); }}
                        >
                          Back
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <h3 style={styles.sectionTitle}>Review result</h3>
                  <p style={styles.hint}>
                    This payment was already reviewed
                    {detailRow.reviewedAt ? ` on ${formatDateTime(detailRow.reviewedAt)}` : ""}.
                  </p>
                  {detailRow.reviewNote && (
                    <InfoItem label="Reason given">{detailRow.reviewNote}</InfoItem>
                  )}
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
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
  },
  headerButtons: { display: "flex", gap: "10px", flexWrap: "wrap" },
  secondaryButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 16px",
    backgroundColor: "#f1f5f9",
    color: "#334155",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  errorText: {
    backgroundColor: "#fee2e2",
    color: "#dc2626",
    padding: "10px 12px",
    borderRadius: "8px",
    fontSize: "13px",
    margin: "0 0 14px 0",
  },
  successText: {
    backgroundColor: "#dcfce7",
    color: "#16a34a",
    padding: "10px 12px",
    borderRadius: "8px",
    fontSize: "13px",
    margin: "0 0 16px 0",
  },
  cardNote: { fontSize: "12px", color: "#94a3b8", margin: "2px 0 0 0" },
  tabContainer: { display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" },
  tabButton: {
    padding: "8px 20px",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px",
    transition: "0.3s",
  },
  tableWrapper: { width: "100%", overflowX: "auto" },
  badge: {
    display: "inline-block",
    padding: "5px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "700",
    whiteSpace: "nowrap",
  },
  checkCell: { display: "flex", gap: "6px", alignItems: "center" },
  pagination: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "16px",
  },
  pageInfo: { fontSize: "13px", color: "#64748b" },
  pageButton: {
    backgroundColor: "#f1f5f9",
    color: "#334155",
    border: "none",
    padding: "8px 16px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "13px",
  },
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
    width: "680px",
    maxWidth: "95%",
    maxHeight: "90vh",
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
  modalTitle: { fontSize: "20px", fontWeight: "700", color: "#1e2a38", margin: 0 },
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
  modalBody: { padding: "25px" },
  sectionTitle: {
    fontSize: "15px",
    fontWeight: "700",
    color: "#2563eb",
    margin: "22px 0 12px 0",
    paddingBottom: "8px",
    borderBottom: "2px solid #dbeafe",
  },
  hint: { fontSize: "13px", color: "#64748b", margin: "6px 0 14px 0" },
  infoGrid: { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "12px" },
  infoItem: { backgroundColor: "#f8fafc", padding: "10px 14px", borderRadius: "10px" },
  infoLabel: { fontSize: "12px", color: "gray", margin: "0 0 3px 0" },
  infoValue: { fontSize: "14px", fontWeight: "600", color: "#1e2a38", margin: 0, wordBreak: "break-word" },
  shot: {
    display: "block",
    maxWidth: "100%",
    maxHeight: "60vh",
    objectFit: "contain",
    margin: "0 auto 12px auto",
    borderRadius: "10px",
    border: "1px solid #e2e8f0",
  },
  shotLink: { display: "inline-block", fontSize: "13px", fontWeight: "600", color: "#2563eb" },
  confirmRow: {
    display: "flex",
    gap: "10px",
    alignItems: "flex-start",
    fontSize: "13px",
    color: "#475569",
    margin: "4px 0 16px 0",
    cursor: "pointer",
  },
  actionRow: { display: "flex", gap: "12px", flexWrap: "wrap" },
  approveButton: {
    flex: 1,
    minWidth: "160px",
    backgroundColor: "#16a34a",
    color: "white",
    border: "none",
    padding: "12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px",
  },
  rejectButton: {
    flex: 1,
    minWidth: "160px",
    backgroundColor: "#dc2626",
    color: "white",
    border: "none",
    padding: "12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px",
  },
  cancelButton: {
    flex: 1,
    minWidth: "160px",
    backgroundColor: "#f1f5f9",
    color: "#334155",
    border: "none",
    padding: "12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px",
  },
  label: { display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", marginBottom: "6px" },
  textarea: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
    fontSize: "14px",
    marginBottom: "14px",
    outline: "none",
    resize: "vertical",
    fontFamily: "inherit",
  },
};

export default CustomerPayments;