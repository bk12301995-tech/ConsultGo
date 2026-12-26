import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import {
  Wallet, Clock, CheckCircle, TrendingUp,
  Search, Eye, RefreshCw, X, ArrowRight,
} from "lucide-react";
import { supabase } from "../supabase";

const PAGE_SIZE = 10;
const PROOF_BUCKET = "payout-proofs";
const COMMISSION_PERCENT = 10;
const REQUIRED_BOOKING_STATUS = "completed";
const MAX_FILE_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

const titleCase = (s) =>
  s ? String(s).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "-";

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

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
  held: { bg: "#fef9c3", color: "#ca8a04" },
  ready: { bg: "#dbeafe", color: "#2563eb" },
  paid: { bg: "#dcfce7", color: "#16a34a" },
};

const STATUS_INFO = {
  held: "A payout record exists for this booking. It cannot be paid to the consultant yet.",
  ready: "The consultant can be paid once every check below is green.",
  paid: "The consultant has been paid.",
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

const CheckLine = ({ ok, children }) => (
  <p style={{ ...styles.checkLine, color: ok ? "#16a34a" : "#dc2626" }}>
    {ok ? "✓" : "✗"} {children}
  </p>
);

const Payments = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [page, setPage] = useState(1);

  const [detailRow, setDetailRow] = useState(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofError, setProofError] = useState("");

  // PAY FORM
  const [txRef, setTxRef] = useState("");
  const [proofFile, setProofFile] = useState(null);
  const [sentChecked, setSentChecked] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");

  const requestId = useRef(0);
  const proofRequest = useRef(0);

  // ---------- LOAD DATA ----------
  const loadData = async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");

    const { data: payouts, error: payoutsError } = await supabase
      .from("payouts")
      .select("*")
      .order("created_at", { ascending: false });

    if (id !== requestId.current) return;

    if (payoutsError) {
      console.error("Error fetching payouts:", payoutsError.message);
      setError(
        /permission denied/i.test(payoutsError.message)
          ? "The admin is not allowed to read payouts yet. Run the payout-setup.sql file."
          : "Could not load payouts: " + payoutsError.message
      );
      setRows([]);
      setLoading(false);
      return;
    }

    const list = payouts || [];
    const bookingIds = [...new Set(list.map((p) => p.booking_id).filter(Boolean))];
    const consultantIds = [...new Set(list.map((p) => p.consultant_id).filter(Boolean))];

    let bookings = [];
    if (bookingIds.length > 0) {
      const res = await supabase
        .from("bookings")
        .select("id, fee, status, booking_date, user_id")
        .in("id", bookingIds);
      bookings = res.data || [];
    }

    let customerPayments = [];
    if (bookingIds.length > 0) {
      const res = await supabase
        .from("payments")
        .select("booking_id, status, amount")
        .in("booking_id", bookingIds);
      customerPayments = res.data || [];
    }

    let consultants = [];
    if (consultantIds.length > 0) {
      const res = await supabase.from("consultants").select("id, user_id").in("id", consultantIds);
      consultants = res.data || [];
    }

    const userIds = [
      ...new Set([
        ...consultants.map((c) => c.user_id),
        ...bookings.map((b) => b.user_id),
      ].filter(Boolean)),
    ];

    let users = [];
    if (userIds.length > 0) {
      const res = await supabase.from("users").select("id, full_name, email").in("id", userIds);
      users = res.data || [];
    }

    let accounts = [];
    const consultantUserIds = consultants.map((c) => c.user_id).filter(Boolean);
    if (consultantUserIds.length > 0) {
      const res = await supabase.from("payout_accounts").select("*").in("user_id", consultantUserIds);
      if (res.error) console.error("Could not read payout accounts:", res.error.message);
      accounts = res.data || [];
    }

    if (id !== requestId.current) return;

    const mapped = list.map((p) => {
      const booking = bookings.find((b) => b.id === p.booking_id);
      const consultant = consultants.find((c) => c.id === p.consultant_id);
      const consultantUser = users.find((u) => u.id === consultant?.user_id);
      const customer = users.find((u) => u.id === booking?.user_id);
      const account = accounts.find((a) => a.user_id === consultant?.user_id) || null;

      const bookingPayments = customerPayments.filter((x) => x.booking_id === p.booking_id);
      const approvedPayment = bookingPayments.find((x) => String(x.status).toLowerCase() === "approved") || null;
      const paymentStatus = approvedPayment
        ? "approved"
        : bookingPayments.length > 0
          ? String(bookingPayments[0].status || "").toLowerCase()
          : "none";

      // the server recalculates these from the approved customer payment
      const gross = approvedPayment ? num(approvedPayment.amount) : num(p.gross_amount);
      const commission = approvedPayment ? Math.round((gross * COMMISSION_PERCENT) / 100) : num(p.commission_amount);
      const toPay = approvedPayment ? gross - commission : num(p.net_amount);

      return {
        id: p.id,
        shortId: shortId("PO", p.id),
        bookingId: p.booking_id,
        bookingShort: shortId("BK", p.booking_id),
        consultant: consultantUser?.full_name || "-",
        consultantEmail: consultantUser?.email || "-",
        customer: customer?.full_name || "-",
        status: String(p.status || "").toLowerCase(),
        bookingStatus: booking?.status || "",
        bookingDate: booking?.booking_date || "",
        paymentStatus,
        hasApprovedPayment: Boolean(approvedPayment),
        storedGross: num(p.gross_amount),
        amountMatches: !approvedPayment || Math.abs(num(p.gross_amount) - gross) <= 0.5,
        gross,
        commission,
        toPay,
        account,
        txRef: p.transaction_ref || "",
        paidAt: p.paid_at || null,
        paidMethod: p.paid_method || "",
        paidAccountNumber: p.paid_account_number || "",
        paidAccountTitle: p.paid_account_title || "",
        paidBank: p.paid_bank_name || "",
        proof: p.proof_url || "",
        createdAt: p.created_at,
      };
    });

    setRows(mapped);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // ---------- SUMMARY CARDS ----------
  const readyRows = rows.filter((r) => r.status === "ready");
  const heldRows = rows.filter((r) => r.status === "held");
  const paidRows = rows.filter((r) => r.status === "paid");
  const sumOf = (list, key) => list.reduce((t, r) => t + r[key], 0);

  const cards = [
    { title: "Ready to Pay", value: money(sumOf(readyRows, "toPay")), note: `${readyRows.length} payouts waiting for you`, icon: Wallet, color: "blue" },
    { title: "Held", value: heldRows.length, note: "consultation not finished yet", icon: Clock, color: "orange" },
    { title: "Paid to Consultants", value: money(sumOf(paidRows, "toPay")), note: `${paidRows.length} payouts paid`, icon: CheckCircle, color: "green" },
    { title: "Your Profit (paid out)", value: money(sumOf(paidRows, "commission")), note: "10% kept on paid payouts", icon: TrendingUp, color: "purple" },
  ];

  // ---------- TABS, FILTER, PAGINATION ----------
  const otherStatuses = [...new Set(rows.map((r) => r.status).filter(Boolean))]
    .filter((s) => !["ready", "held", "paid"].includes(s));
  const tabs = ["all", "ready", "held", "paid", ...otherStatuses];
  const currentTab = tabs.includes(activeTab) ? activeTab : "all";

  const q = searchTerm.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    const matchesTab = currentTab === "all" || r.status === currentTab;
    const matchesSearch =
      !q ||
      r.shortId.toLowerCase().includes(q) ||
      r.bookingShort.toLowerCase().includes(q) ||
      r.consultant.toLowerCase().includes(q) ||
      r.customer.toLowerCase().includes(q) ||
      r.txRef.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  // ---------- DETAILS ----------
  const resetForm = () => {
    setTxRef("");
    setProofFile(null);
    setSentChecked(false);
    setPayError("");
  };

  const openDetail = async (row) => {
    const id = ++proofRequest.current;
    setDetailRow(row);
    setProofUrl("");
    setProofError("");
    resetForm();
    setNotice("");

    if (row.status === "paid" && row.proof) {
      if (/^https?:\/\//i.test(row.proof)) {
        setProofUrl(row.proof);
        return;
      }
      const { data, error: signError } = await supabase.storage
        .from(PROOF_BUCKET)
        .createSignedUrl(row.proof, 600);
      if (id !== proofRequest.current) return;
      if (signError || !data?.signedUrl) {
        setProofError("Could not load the transfer screenshot.");
        return;
      }
      setProofUrl(data.signedUrl);
    }
  };

  const closeDetail = () => {
    if (paying) return;
    proofRequest.current += 1;
    setDetailRow(null);
    setProofUrl("");
    setProofError("");
    resetForm();
  };

  const isPdfProof = /\.pdf/i.test(detailRow?.proof || "");

  // ---------- PAY ----------
  const blockers = [];
  if (detailRow && detailRow.status === "ready") {
    if (!detailRow.hasApprovedPayment) blockers.push("The customer's payment is not approved. Approve it on the Customer Payments page first.");
    if (detailRow.bookingStatus !== REQUIRED_BOOKING_STATUS) blockers.push(`The booking is "${titleCase(detailRow.bookingStatus) || "unknown"}". It must be Completed.`);
    if (!detailRow.account) blockers.push("The consultant has not saved a payout account.");
    if (detailRow.hasApprovedPayment && !detailRow.amountMatches) blockers.push("The payout amount does not match the approved customer payment.");
  }

  const canPay =
    Boolean(detailRow) &&
    detailRow.status === "ready" &&
    blockers.length === 0 &&
    txRef.trim().length >= 4 &&
    Boolean(proofFile) &&
    sentChecked &&
    !paying;

  const onPickFile = (e) => {
    const file = e.target.files?.[0] || null;
    setPayError("");
    if (!file) {
      setProofFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setProofFile(null);
      setPayError("The screenshot must be a JPG, PNG, WEBP or PDF file.");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setProofFile(null);
      setPayError(`The file is larger than ${MAX_FILE_MB} MB.`);
      return;
    }
    setProofFile(file);
  };

  const submitPay = async () => {
    if (!canPay || !detailRow) return;
    setPayError("");

    const question =
      `Mark ${money(detailRow.toPay)} as paid to ${detailRow.consultant}?\n\n` +
      `Do this only after the money was really sent from ConsultGo's account.`;
    if (!window.confirm(question)) return;

    setPaying(true);

    const ext = (proofFile.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${detailRow.id}/${Date.now()}.${ext || "jpg"}`;

    const { error: uploadError } = await supabase.storage
      .from(PROOF_BUCKET)
      .upload(path, proofFile, { contentType: proofFile.type, upsert: false });

    if (uploadError) {
      setPaying(false);
      setPayError(
        /row-level security|policy|not allowed/i.test(uploadError.message)
          ? "The admin is not allowed to upload to payout-proofs yet. Run the payout-setup.sql file."
          : "Could not upload the screenshot: " + uploadError.message
      );
      return;
    }

    const { error: fnError } = await supabase.functions.invoke("payConsultant", {
      body: { payoutId: detailRow.id, transactionRef: txRef.trim(), proofPath: path },
    });

    if (fnError) {
      await supabase.storage.from(PROOF_BUCKET).remove([path]);
      setPaying(false);
      setPayError(await getFunctionError(fnError));
      return;
    }

    setPaying(false);
    const who = detailRow.consultant;
    const amount = detailRow.toPay;
    proofRequest.current += 1;
    setDetailRow(null);
    setProofUrl("");
    resetForm();
    setNotice(`${money(amount)} was recorded as paid to ${who}.`);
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
              <h1>Consultant Payouts</h1>
              <p>Pay consultants after their consultation, keeping ConsultGo's {COMMISSION_PERCENT}%</p>
            </div>
            <div style={styles.headerButtons}>
              <Link to="/customer-payments" style={{ ...styles.secondaryButton, textDecoration: "none" }}>
                Customer payments <ArrowRight size={16} />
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
                  placeholder="Search by consultant, customer, booking ID, payout ID or transaction ID"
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
                    <th>Payout ID</th>
                    <th>Booking</th>
                    <th>Consultant</th>
                    <th>Customer paid</th>
                    <th>ConsultGo 10%</th>
                    <th>To pay</th>
                    <th>Customer payment</th>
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
                        <td>{r.consultant}</td>
                        <td>{money(r.gross)}</td>
                        <td>{money(r.commission)}</td>
                        <td style={{ fontWeight: "700" }}>{money(r.toPay)}</td>
                        <td>
                          {r.paymentStatus === "approved" ? (
                            <Badge bg="#dcfce7" color="#16a34a">Approved</Badge>
                          ) : r.paymentStatus === "none" ? (
                            <Badge bg="#fee2e2" color="#dc2626">No payment</Badge>
                          ) : (
                            <Badge bg="#ffedd5" color="#ea580c">{titleCase(r.paymentStatus)}</Badge>
                          )}
                        </td>
                        <td><StatusBadge status={r.status} /></td>
                        <td>
                          <div className="row-actions">
                            <button className="view" onClick={() => openDetail(r)} title="View or pay">
                              <Eye size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="9" style={{ textAlign: "center", padding: "30px", color: "gray" }}>
                        {loading ? "Loading payouts..." : "No payouts found"}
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

      {/* DETAILS + PAY POPUP */}
      {detailRow && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalBox}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Consultant Payout</h2>
              <button onClick={closeDetail} style={styles.closeButton} disabled={paying}>
                <X size={20} />
              </button>
            </div>

            <div style={styles.modalBody}>
              <div style={{ marginBottom: "14px" }}>
                <StatusBadge status={detailRow.status} />
              </div>
              {STATUS_INFO[detailRow.status] && (
                <p style={{ ...styles.hint, marginTop: 0 }}>{STATUS_INFO[detailRow.status]}</p>
              )}

              <div style={styles.infoGrid}>
                <InfoItem label="Payout ID">{detailRow.shortId}</InfoItem>
                <InfoItem label="Booking">{detailRow.bookingShort}</InfoItem>
                <InfoItem label="Consultant">{detailRow.consultant}</InfoItem>
                <InfoItem label="Consultant email">{detailRow.consultantEmail}</InfoItem>
                <InfoItem label="Customer">{detailRow.customer}</InfoItem>
                <InfoItem label="Booking date">{detailRow.bookingDate || "-"}</InfoItem>
                <InfoItem label="Booking status">{titleCase(detailRow.bookingStatus)}</InfoItem>
                <InfoItem label="Customer payment">
                  {detailRow.paymentStatus === "none" ? "No payment" : titleCase(detailRow.paymentStatus)}
                </InfoItem>
                <InfoItem label="Customer paid">{money(detailRow.gross)}</InfoItem>
                <InfoItem label={`ConsultGo share (${COMMISSION_PERCENT}%)`}>{money(detailRow.commission)}</InfoItem>
                <InfoItem label="To pay the consultant">{money(detailRow.toPay)}</InfoItem>
                <InfoItem label="Payout created">{formatDateTime(detailRow.createdAt)}</InfoItem>
              </div>

              {/* READY: PAY FORM */}
              {detailRow.status === "ready" && (
                <>
                  <h3 style={styles.sectionTitle}>Pay the consultant</h3>

                  <CheckLine ok={detailRow.hasApprovedPayment}>Customer payment approved</CheckLine>
                  <CheckLine ok={detailRow.bookingStatus === REQUIRED_BOOKING_STATUS}>Consultation completed</CheckLine>
                  <CheckLine ok={Boolean(detailRow.account)}>Consultant payout account saved</CheckLine>

                  {blockers.length > 0 && (
                    <div style={{ marginTop: "12px" }}>
                      {blockers.map((b) => (
                        <p key={b} style={styles.errorText}>{b}</p>
                      ))}
                    </div>
                  )}

                  {detailRow.account && (
                    <div style={styles.accountBox}>
                      <p style={styles.accountTitle}>Send {money(detailRow.toPay)} to this account:</p>
                      <div style={styles.infoGrid}>
                        <InfoItem label="Method">{titleCase(detailRow.account.method)}</InfoItem>
                        <InfoItem label="Account title">{detailRow.account.account_title || "-"}</InfoItem>
                        <InfoItem label="Account number">{detailRow.account.account_number || "-"}</InfoItem>
                        {detailRow.account.bank_name && (
                          <InfoItem label="Bank">{detailRow.account.bank_name}</InfoItem>
                        )}
                      </div>
                    </div>
                  )}

                  {blockers.length === 0 && (
                    <>
                      <p style={styles.hint}>
                        First send the money from ConsultGo's own account, then record it here with your
                        transaction ID and a screenshot of the transfer.
                      </p>

                      {payError && <p style={styles.errorText} role="alert">{payError}</p>}

                      <label style={styles.label}>Your transaction ID</label>
                      <input
                        style={styles.input}
                        type="text"
                        placeholder="The transaction ID of your transfer"
                        value={txRef}
                        onChange={(e) => setTxRef(e.target.value)}
                        maxLength={100}
                      />

                      <label style={styles.label}>Screenshot of your transfer (JPG, PNG, WEBP or PDF, up to {MAX_FILE_MB} MB)</label>
                      <input
                        style={styles.input}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={onPickFile}
                      />

                      <label style={styles.confirmRow}>
                        <input
                          type="checkbox"
                          checked={sentChecked}
                          onChange={(e) => setSentChecked(e.target.checked)}
                        />
                        <span>
                          I sent {money(detailRow.toPay)} from ConsultGo's account to {detailRow.account?.account_title || "the consultant"}{" "}
                          ({detailRow.account?.account_number || "-"}).
                        </span>
                      </label>

                      <button
                        style={{ ...styles.payButton, opacity: canPay ? 1 : 0.5 }}
                        disabled={!canPay}
                        onClick={submitPay}
                      >
                        {paying ? "Saving..." : `Record payment of ${money(detailRow.toPay)}`}
                      </button>
                    </>
                  )}
                </>
              )}

              {/* HELD */}
              {detailRow.status === "held" && (
                <>
                  <h3 style={styles.sectionTitle}>Not payable yet</h3>
                  <p style={styles.hint}>
                    This payout becomes Ready after the consultation is completed. Until then, nothing can be paid.
                  </p>
                </>
              )}

              {/* PAID: RECORD */}
              {detailRow.status === "paid" && (
                <>
                  <h3 style={styles.sectionTitle}>Payment record</h3>
                  <div style={styles.infoGrid}>
                    <InfoItem label="Your transaction ID">{detailRow.txRef || "-"}</InfoItem>
                    <InfoItem label="Paid on">{formatDateTime(detailRow.paidAt)}</InfoItem>
                    <InfoItem label="Sent via">{titleCase(detailRow.paidMethod) || "-"}</InfoItem>
                    <InfoItem label="Account title">{detailRow.paidAccountTitle || "-"}</InfoItem>
                    <InfoItem label="Account number">{detailRow.paidAccountNumber || "-"}</InfoItem>
                    {detailRow.paidBank && <InfoItem label="Bank">{detailRow.paidBank}</InfoItem>}
                  </div>

                  <h3 style={styles.sectionTitle}>Transfer screenshot</h3>
                  {proofError && <p style={styles.errorText}>{proofError}</p>}
                  {!proofError && !proofUrl && detailRow.proof && <p style={styles.hint}>Loading screenshot...</p>}
                  {!detailRow.proof && <p style={styles.hint}>No screenshot was saved for this payout.</p>}
                  {proofUrl && !isPdfProof && (
                    <img src={proofUrl} alt="Transfer screenshot" style={styles.shot} />
                  )}
                  {proofUrl && (
                    <a href={proofUrl} target="_blank" rel="noopener noreferrer" style={styles.shotLink}>
                      Open {isPdfProof ? "the file" : "the screenshot"} in a new tab
                    </a>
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
  checkLine: { fontSize: "13px", fontWeight: "600", margin: "0 0 6px 0" },
  infoGrid: { display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "12px" },
  infoItem: { backgroundColor: "#f8fafc", padding: "10px 14px", borderRadius: "10px" },
  infoLabel: { fontSize: "12px", color: "gray", margin: "0 0 3px 0" },
  infoValue: { fontSize: "14px", fontWeight: "600", color: "#1e2a38", margin: 0, wordBreak: "break-word" },
  accountBox: {
    marginTop: "14px",
    padding: "14px",
    border: "1px solid #bfdbfe",
    backgroundColor: "#eff6ff",
    borderRadius: "12px",
  },
  accountTitle: { fontSize: "13px", fontWeight: "700", color: "#1e40af", margin: "0 0 10px 0" },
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
  label: { display: "block", fontSize: "13px", fontWeight: "600", color: "#475569", margin: "14px 0 6px 0" },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
    fontSize: "14px",
    outline: "none",
    fontFamily: "inherit",
    backgroundColor: "white",
  },
  confirmRow: {
    display: "flex",
    gap: "10px",
    alignItems: "flex-start",
    fontSize: "13px",
    color: "#475569",
    margin: "16px 0",
    cursor: "pointer",
  },
  payButton: {
    width: "100%",
    backgroundColor: "#16a34a",
    color: "white",
    border: "none",
    padding: "12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px",
  },
};

export default Payments;