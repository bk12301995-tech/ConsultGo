import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import { Search, Eye, Pencil, Trash2, Calendar, Clock, CheckCircle, XCircle, X, CreditCard } from "lucide-react";
import { supabase } from "../supabase";

const PAYOUT_TABLE = "payouts";
const PAYMENT_PROOF_BUCKET = "payment-proofs";
const PAYOUT_PROOF_BUCKET = "payout-proofs";

const paymentLabel = (s) =>
  s ? String(s).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "-";

const paymentMoney = (n) =>
  n === null || n === undefined || n === "" || !Number.isFinite(Number(n))
    ? "-"
    : "Rs. " + Number(n).toLocaleString("en-US");

const formatDateTime = (v) => (v ? new Date(v).toLocaleString() : "-");

// which statuses the admin may set by hand from this page
const nextStatuses = (status) => {
  if (status === "confirmed") return ["completed", "cancelled"];
  if (["pending", "accepted", "awaiting_payment"].includes(status)) return ["cancelled"];
  return [];
};

const lockedMessage = (status) => {
  if (status === "payment_review")
    return "This booking's status changes when you approve or reject its payment on the Customer Payments page.";
  if (status === "completed") return "This consultation is completed. Its status cannot be changed.";
  if (status === "cancelled") return "This booking is cancelled. Its status cannot be changed.";
  return "The status of this booking cannot be changed from here.";
};

const noPaymentMessage = (status) => {
  switch (status) {
    case "pending":
      return "The customer has not paid. The consultant has not accepted this booking yet.";
    case "accepted":
    case "awaiting_payment":
      return "The customer has not paid yet.";
    case "payment_review":
      return "This booking is in payment review, but no payment record was found. Ask your partner to check the app.";
    case "cancelled":
      return "No payment was made for this booking.";
    default:
      return "No payment record found for this booking.";
  }
};

const PAY_COLORS = {
  pending: { bg: "#fef9c3", color: "#ca8a04" },
  approved: { bg: "#dcfce7", color: "#16a34a" },
  rejected: { bg: "#fee2e2", color: "#dc2626" },
  held: { bg: "#fef9c3", color: "#ca8a04" },
  ready: { bg: "#dbeafe", color: "#2563eb" },
  paid: { bg: "#dcfce7", color: "#16a34a" },
};

const PAYOUT_STATUS_INFO = {
  held: "A payout record exists, but the consultant cannot be paid yet. It needs a completed consultation and an approved customer payment.",
  ready: "The consultant can be paid once the customer's payment is approved. Pay from the Consultant Payouts page.",
  paid: "The consultant has been paid.",
};

const PayBadge = ({ status }) => {
  const c = PAY_COLORS[status] || { bg: "#f1f5f9", color: "#64748b" };
  return (
    <span style={{ ...styles.payBadge, backgroundColor: c.bg, color: c.color }}>
      {paymentLabel(status)}
    </span>
  );
};

const Field = ({ label, children }) => (
  <div style={styles.infoItem}>
    <p style={styles.infoLabel}>{label}</p>
    <div style={styles.infoValue}>{children}</div>
  </div>
);

const Appointments = () => {
  const [activeTab, setActiveTab] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);

  // PAYMENT DETAILS
  const [showPayment, setShowPayment] = useState(false);
  const [customerPayments, setCustomerPayments] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [fileUrls, setFileUrls] = useState({});
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const paymentRequest = useRef(0);

  const formatCategory = (c) => {
    const v = (c || "").toLowerCase();
    if (v === "doctor") return "Doctor";
    if (v === "tutor") return "Tutor";
    if (v === "lawyer") return "Lawyer";
    if (v.includes("visa")) return "Visa Consultant";
    return c || "-";
  };

  const formatTime = (t) => {
    if (!t) return "-";
    const [h, m] = t.split(":");
    const hour = Number(h);
    const suffix = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${String(hour12).padStart(2, "0")}:${m} ${suffix}`;
  };

  const getAppointments = async () => {
    setLoading(true);
    setLoadError("");

    const { data: bookingsData, error: bookingsError } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (bookingsError) {
      console.error("Error fetching bookings:", bookingsError.message);
      setLoadError("Could not load appointments: " + bookingsError.message);
      setLoading(false);
      return;
    }

    const { data: usersData } = await supabase
      .from("users")
      .select("id, full_name, email");

    const { data: consultantsData } = await supabase
      .from("consultants")
      .select("id, user_id, category");

    const formatted = (bookingsData || []).map((b) => {
      const customer = (usersData || []).find((u) => u.id === b.user_id);
      const consultant = (consultantsData || []).find((c) => c.id === b.consultant_id);
      const consultantUser = (usersData || []).find((u) => u.id === consultant?.user_id);

      return {
        id: b.id,
        bookingId: "BK-" + String(b.id).slice(0, 6).toUpperCase(),
        user: customer?.full_name || "-",
        consultant: consultantUser?.full_name || "-",
        category: formatCategory(consultant?.category),
        date: b.booking_date || "-",
        time: formatTime(b.booking_time),
        fee: b.fee ?? null,
        status: b.status || "pending",
        userEmail: customer?.email || "-",
        consultantEmail: consultantUser?.email || "-",
        notes: b.notes || "-",
        createdAt: b.created_at,
      };
    });

    setAppointments(formatted);
    setLoading(false);
  };

  useEffect(() => {
    getAppointments();
  }, []);

  const handleDelete = async (appt) => {
    // a booking with payment records must never be deleted
    const [pay, out] = await Promise.all([
      supabase.from("payments").select("id").eq("booking_id", appt.id).limit(1),
      supabase.from(PAYOUT_TABLE).select("id").eq("booking_id", appt.id).limit(1),
    ]);

    if (pay.error || out.error) {
      alert("Could not check this booking's payment records, so it was not deleted.");
      return;
    }
    if ((pay.data || []).length > 0 || (out.data || []).length > 0) {
      alert("This booking has payment records, so it cannot be deleted. Cancel it instead.");
      return;
    }

    if (!window.confirm("Delete this booking permanently?")) return;

    const { data, error } = await supabase
      .from("bookings")
      .delete()
      .eq("id", appt.id)
      .select();

    if (error || !data || data.length === 0) {
      const reason = error?.message || "Blocked by a security policy, or the booking no longer exists.";
      console.error("Delete failed:", reason, error);
      alert("Could not delete booking: " + reason);
      return;
    }

    setAppointments((prev) => prev.filter((a) => a.id !== appt.id));
  };

  const resetPayment = () => {
    paymentRequest.current += 1; // ignore any answer still on its way
    setShowPayment(false);
    setCustomerPayments([]);
    setPayouts([]);
    setFileUrls({});
    setPaymentError("");
    setPaymentLoading(false);
  };

  const openModal = (appt, edit) => {
    resetPayment();
    setSelectedAppt(appt);
    setEditMode(edit);
  };

  const closeModal = () => {
    resetPayment();
    setSelectedAppt(null);
    setEditMode(false);
  };

  const togglePayment = async () => {
    if (showPayment) {
      resetPayment();
      return;
    }

    const id = ++paymentRequest.current;
    setShowPayment(true);
    setPaymentLoading(true);
    setPaymentError("");
    setCustomerPayments([]);
    setPayouts([]);
    setFileUrls({});

    const [payRes, outRes] = await Promise.all([
      supabase
        .from("payments")
        .select("*")
        .eq("booking_id", selectedAppt.id)
        .order("created_at", { ascending: false }),
      supabase
        .from(PAYOUT_TABLE)
        .select("*")
        .eq("booking_id", selectedAppt.id)
        .order("created_at", { ascending: false }),
    ]);

    if (id !== paymentRequest.current) return;

    const failed = payRes.error || outRes.error;
    if (failed) {
      console.error("Could not load payment details:", failed.message);
      setPaymentLoading(false);
      setPaymentError(
        /permission denied/i.test(failed.message)
          ? "The admin is not allowed to read payments yet. Run: grant select on public.payments, public.payouts to authenticated;"
          : "Could not load payment details: " + failed.message
      );
      return;
    }

    const payList = payRes.data || [];
    const outList = outRes.data || [];

    // signed links for the screenshots (private buckets)
    const urls = {};
    const jobs = [];
    payList.forEach((p) => {
      if (!p.screenshot_path) return;
      jobs.push(
        supabase.storage
          .from(PAYMENT_PROOF_BUCKET)
          .createSignedUrl(p.screenshot_path, 600)
          .then(({ data }) => {
            if (data?.signedUrl) urls["pay:" + p.id] = data.signedUrl;
          })
      );
    });
    outList.forEach((o) => {
      if (!o.proof_url) return;
      if (/^https?:\/\//i.test(o.proof_url)) {
        urls["out:" + o.id] = o.proof_url;
        return;
      }
      jobs.push(
        supabase.storage
          .from(PAYOUT_PROOF_BUCKET)
          .createSignedUrl(o.proof_url, 600)
          .then(({ data }) => {
            if (data?.signedUrl) urls["out:" + o.id] = data.signedUrl;
          })
      );
    });
    await Promise.all(jobs);

    if (id !== paymentRequest.current) return;

    setCustomerPayments(payList);
    setPayouts(outList);
    setFileUrls(urls);
    setPaymentLoading(false);
  };

  const updateStatus = async (id, status) => {
    const current = selectedAppt?.status;

    let question = "";
    if (status === "cancelled" && current === "confirmed") {
      question =
        "The customer has already paid for this booking. Cancelling it does NOT refund the customer automatically. Cancel anyway?";
    } else if (status === "completed") {
      question = "Mark this consultation as completed? The consultant's payout can become ready after this.";
    } else if (status === "cancelled") {
      question = "Cancel this booking?";
    }
    if (question && !window.confirm(question)) return;

    setSaving(true);

    const { data, error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id)
      .select();

    setSaving(false);

    if (error || !data || data.length === 0) {
      console.error("Update failed:", error?.message || "Blocked by RLS policy");
      alert("Could not update status.");
      return;
    }

    // a database rule may have changed the status to something else
    if (data[0].status !== status) {
      alert(`The database set the status to "${data[0].status}" instead of "${status}". The list was refreshed.`);
      getAppointments();
      setSelectedAppt(null);
      setEditMode(false);
      return;
    }

    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    setSelectedAppt((prev) => (prev && prev.id === id ? { ...prev, status } : prev));
  };

  // FILTER BY TAB AND SEARCH (user, consultant or booking ID)
  const search = searchTerm.toLowerCase();
  const filteredAppointments = appointments.filter((a) => {
    const matchesTab = activeTab === "All" || a.category === activeTab;
    const matchesSearch =
      a.user.toLowerCase().includes(search) ||
      a.consultant.toLowerCase().includes(search) ||
      a.bookingId.toLowerCase().includes(search);
    return matchesTab && matchesSearch;
  });

  // STAT CARD COUNTS
  const total = appointments.length;
  const confirmed = appointments.filter((a) => a.status === "confirmed").length;
  const pending = appointments.filter((a) => a.status === "pending").length;
  const completed = appointments.filter((a) => a.status === "completed").length;
  const cancelled = appointments.filter((a) => a.status === "cancelled").length;
  const awaitingPayment = appointments.filter((a) => a.status === "awaiting_payment").length;
  const paymentReview = appointments.filter((a) => a.status === "payment_review").length;
  const accepted = appointments.filter((a) => a.status === "accepted").length;

  const tabs = ["All", "Doctor", "Tutor", "Lawyer", "Visa Consultant"];

  const statusOptions = selectedAppt ? nextStatuses(selectedAppt.status) : [];
  const paidBookingWithoutPayment =
    selectedAppt &&
    ["confirmed", "completed"].includes(selectedAppt.status) &&
    customerPayments.length === 0;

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
              <p>Manage all consultation appointments and bookings</p>
            </div>
          </div>

          {loadError && <p style={{ ...styles.paymentError, marginBottom: "16px" }}>{loadError}</p>}

          {/* STAT CARDS */}
          <div className="stats-container" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <div className="stat-card">
              <div className="card-icon blue"><Calendar size={28} /></div>
              <div><h3>{total}</h3><p>Total</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon green"><CheckCircle size={28} /></div>
              <div><h3>{confirmed}</h3><p>Confirmed</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon orange"><Clock size={28} /></div>
              <div><h3>{pending}</h3><p>Pending</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon green"><CheckCircle size={28} /></div>
              <div><h3>{completed}</h3><p>Completed</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon purple"><XCircle size={28} /></div>
              <div><h3>{cancelled}</h3><p>Cancelled</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon orange"><Clock size={28} /></div>
              <div><h3>{awaitingPayment}</h3><p>Awaiting Payment</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon purple"><CreditCard size={28} /></div>
              <div><h3>{paymentReview}</h3><p>Payment Review</p></div>
            </div>
            <div className="stat-card">
              <div className="card-icon green"><CheckCircle size={28} /></div>
              <div><h3>{accepted}</h3><p>Accepted</p></div>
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
                  placeholder="Search by user, consultant or booking ID"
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

            {/* TABLE (scrolls sideways inside the card instead of overflowing) */}
            <div style={styles.tableWrapper}>
              <table className="appt-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>User</th>
                    <th>Consultant</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Fee</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.length > 0 ? (
                    filteredAppointments.map((appt) => (
                      <tr key={appt.id}>
                        <td>{appt.bookingId}</td>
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
                        <td>{paymentMoney(appt.fee)}</td>
                        <td>
                          <span className={`status ${appt.status}`}>
                            {paymentLabel(appt.status)}
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button className="view" title="View details" onClick={() => openModal(appt, false)}><Eye size={16} /></button>
                            <button className="edit" title="Change status" onClick={() => openModal(appt, true)}><Pencil size={16} /></button>
                            <button className="delete" title="Delete booking" onClick={() => handleDelete(appt)}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="9" style={{ textAlign: "center", padding: "30px", color: "gray" }}>
                        {loading ? "Loading appointments..." : "No appointments found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* BOOKING MODAL */}
      {selectedAppt && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalBox}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>
                {editMode ? "Change Booking Status" : "Booking Details"}
              </h2>
              <button onClick={closeModal} style={styles.closeButton}>
                <X size={20} />
              </button>
            </div>

            <div style={styles.modalBody}>
              <div style={{ marginBottom: "20px" }}>
                <span className={`status ${selectedAppt.status}`}>
                  {paymentLabel(selectedAppt.status)}
                </span>
              </div>

              <div style={styles.infoGrid}>
                <Field label="Booking ID">{selectedAppt.bookingId}</Field>
                <Field label="Category">{selectedAppt.category}</Field>
                <Field label="User">{selectedAppt.user}</Field>
                <Field label="User Email">{selectedAppt.userEmail}</Field>
                <Field label="Consultant">{selectedAppt.consultant}</Field>
                <Field label="Consultant Email">{selectedAppt.consultantEmail}</Field>
                <Field label="Date">{selectedAppt.date}</Field>
                <Field label="Time">{selectedAppt.time}</Field>
                <Field label="Fee">{paymentMoney(selectedAppt.fee)}</Field>
                <Field label="Created">
                  {selectedAppt.createdAt ? new Date(selectedAppt.createdAt).toLocaleString() : "-"}
                </Field>
              </div>

              <div style={{ ...styles.infoItem, marginTop: "15px" }}>
                <p style={styles.infoLabel}>Notes</p>
                <p style={styles.infoValue}>{selectedAppt.notes}</p>
              </div>

              {/* PAYMENT DETAILS */}
              <button style={styles.paymentButton} onClick={togglePayment}>
                <CreditCard size={16} />
                {showPayment ? "Hide Payment Details" : "Payment Details"}
              </button>

              {showPayment && (
                <div style={styles.paymentBox}>
                  {paymentLoading && <p style={styles.paymentHint}>Loading payment details...</p>}

                  {!paymentLoading && paymentError && (
                    <p style={styles.paymentError}>{paymentError}</p>
                  )}

                  {!paymentLoading && !paymentError && (
                    <>
                      {/* CUSTOMER PAYMENT (money in) */}
                      <h3 style={{ ...styles.sectionTitle, marginTop: 0 }}>Customer Payment</h3>

                      {customerPayments.length === 0 && (
                        <p style={paidBookingWithoutPayment ? styles.paymentError : styles.paymentHint}>
                          {paidBookingWithoutPayment
                            ? `Warning: this booking is ${paymentLabel(selectedAppt.status).toLowerCase()} but it has no customer payment record.`
                            : noPaymentMessage(selectedAppt.status)}
                        </p>
                      )}

                      {customerPayments.map((p, index) => (
                        <div key={p.id ?? index} style={{ marginBottom: "18px" }}>
                          {customerPayments.length > 1 && (
                            <p style={styles.paymentHint}>Payment {index + 1}</p>
                          )}
                          <div style={{ marginBottom: "10px" }}>
                            <PayBadge status={String(p.status || "").toLowerCase()} />
                          </div>
                          <div style={styles.infoGrid}>
                            <Field label="Amount Sent">{paymentMoney(p.amount)}</Field>
                            <Field label="Method">{paymentLabel(p.method)}</Field>
                            <Field label="Transaction ID">{p.transaction_id || "-"}</Field>
                            <Field label="Submitted On">{formatDateTime(p.created_at)}</Field>
                            {p.reviewed_at && (
                              <Field label="Reviewed On">{formatDateTime(p.reviewed_at)}</Field>
                            )}
                            {p.review_note && (
                              <Field label="Reason Given">{p.review_note}</Field>
                            )}
                          </div>

                          {fileUrls["pay:" + p.id] ? (
                            <>
                              {!/\.pdf$/i.test(p.screenshot_path || "") && (
                                <img
                                  src={fileUrls["pay:" + p.id]}
                                  alt="Payment screenshot"
                                  style={styles.shot}
                                />
                              )}
                              <a
                                href={fileUrls["pay:" + p.id]}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={styles.fileLink}
                              >
                                Open payment screenshot in a new tab
                              </a>
                            </>
                          ) : (
                            <p style={{ ...styles.paymentHint, marginTop: "10px" }}>
                              {p.screenshot_path ? "The payment screenshot could not be loaded." : "No screenshot was uploaded."}
                            </p>
                          )}

                          {String(p.status).toLowerCase() === "pending" && (
                            <Link to="/customer-payments" style={styles.linkButton}>
                              Review on Customer Payments
                            </Link>
                          )}
                        </div>
                      ))}

                      {/* CONSULTANT PAYOUT (money out) */}
                      {(payouts.length > 0 || ["confirmed", "completed"].includes(selectedAppt.status)) && (
                        <>
                          <h3 style={styles.sectionTitle}>Consultant Payout</h3>

                          {payouts.length === 0 && (
                            <p style={styles.paymentHint}>No payout record exists for this booking yet.</p>
                          )}

                          {payouts.map((o, index) => (
                            <div key={o.id ?? index} style={{ marginBottom: "18px" }}>
                              <div style={{ marginBottom: "10px" }}>
                                <PayBadge status={String(o.status || "").toLowerCase()} />
                              </div>
                              <div style={styles.infoGrid}>
                                <Field label="Customer Paid">{paymentMoney(o.gross_amount)}</Field>
                                <Field label={`ConsultGo Share (${o.commission_percent ?? "-"}%)`}>
                                  {paymentMoney(o.commission_amount)}
                                </Field>
                                <Field label="To Pay the Consultant">{paymentMoney(o.net_amount)}</Field>
                                <Field label="Payout Created">{formatDateTime(o.created_at)}</Field>
                                {o.status === "paid" && (
                                  <>
                                    <Field label="Your Transaction ID">{o.transaction_ref || "-"}</Field>
                                    <Field label="Paid On">{formatDateTime(o.paid_at)}</Field>
                                    <Field label="Sent Via">{paymentLabel(o.paid_method)}</Field>
                                    <Field label="Account">
                                      {[o.paid_account_title, o.paid_account_number].filter(Boolean).join(" - ") || "-"}
                                    </Field>
                                  </>
                                )}
                              </div>

                              {PAYOUT_STATUS_INFO[o.status] && (
                                <p style={{ ...styles.paymentHint, marginTop: "10px" }}>
                                  {PAYOUT_STATUS_INFO[o.status]}
                                </p>
                              )}

                              {o.status === "paid" && fileUrls["out:" + o.id] && (
                                <a
                                  href={fileUrls["out:" + o.id]}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={styles.fileLink}
                                >
                                  Open your transfer screenshot in a new tab
                                </a>
                              )}

                              {o.status === "ready" && (
                                <Link to="/payments" style={styles.linkButton}>
                                  Go to Consultant Payouts
                                </Link>
                              )}
                            </div>
                          ))}
                        </>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* CHANGE STATUS */}
              {editMode && (
                <>
                  <h3 style={styles.sectionTitle}>Change Status</h3>
                  {statusOptions.length > 0 ? (
                    <div style={styles.statusButtons}>
                      {statusOptions.map((s) => (
                        <button
                          key={s}
                          disabled={saving}
                          onClick={() => updateStatus(selectedAppt.id, s)}
                          style={{
                            ...styles.statusButton,
                            opacity: saving ? 0.5 : 1,
                            backgroundColor: s === "cancelled" ? "#dc2626" : "#2563eb",
                          }}
                        >
                          {paymentLabel(s)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p style={styles.paymentHint}>{lockedMessage(selectedAppt.status)}</p>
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
    whiteSpace: "nowrap",
  },
  tableWrapper: {
    width: "100%",
    overflowX: "auto",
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
    width: "650px",
    maxWidth: "95%",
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
    marginBottom: "15px",
    marginTop: "25px",
    paddingBottom: "8px",
    borderBottom: "2px solid #dbeafe",
  },
  infoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "15px",
  },
  infoItem: { backgroundColor: "#f8fafc", padding: "12px 15px", borderRadius: "10px" },
  infoLabel: { fontSize: "12px", color: "gray", margin: "0 0 4px 0" },
  infoValue: { fontSize: "14px", fontWeight: "600", color: "#1e2a38", margin: 0, wordBreak: "break-word" },
  statusButtons: { display: "flex", gap: "10px", flexWrap: "wrap" },
  statusButton: {
    backgroundColor: "#2563eb",
    color: "white",
    border: "none",
    padding: "10px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px",
  },
  paymentButton: {
    marginTop: "20px",
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    backgroundColor: "#dbeafe",
    color: "#2563eb",
    border: "none",
    padding: "10px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px",
  },
  paymentBox: {
    marginTop: "15px",
    padding: "18px",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
  },
  paymentHint: { fontSize: "13px", color: "#64748b", margin: "0 0 10px 0" },
  paymentError: {
    backgroundColor: "#fee2e2",
    color: "#dc2626",
    padding: "10px 12px",
    borderRadius: "8px",
    fontSize: "13px",
    margin: 0,
  },
  payBadge: {
    display: "inline-block",
    padding: "5px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "700",
    whiteSpace: "nowrap",
  },
  shot: {
    display: "block",
    maxWidth: "100%",
    maxHeight: "240px",
    objectFit: "contain",
    margin: "12px auto 8px auto",
    borderRadius: "10px",
    border: "1px solid #e2e8f0",
  },
  fileLink: {
    display: "inline-block",
    marginTop: "8px",
    fontSize: "13px",
    fontWeight: "600",
    color: "#2563eb",
  },
  linkButton: {
    display: "block",
    width: "fit-content",
    marginTop: "12px",
    padding: "9px 16px",
    backgroundColor: "#2563eb",
    color: "white",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: "600",
    textDecoration: "none",
  },
};

export default Appointments;