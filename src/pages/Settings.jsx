import { useEffect, useState } from "react";
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import { User, Lock, Eye, EyeOff, ShieldCheck, Bell } from "lucide-react";
import { supabase } from "../supabase";

// Password input with a show/hide button.
// Defined outside Settings so it is not re-created on every keystroke (that would lose focus).
const PasswordField = ({ label, value, onChange, show, onToggle, placeholder, autoComplete }) => (
    <div style={styles.field}>
        <label style={styles.label}>{label}</label>
        <div style={styles.passwordWrap}>
            <input
                type={show ? "text" : "password"}
                style={{ ...styles.input, paddingRight: "44px", marginBottom: 0 }}
                value={value}
                placeholder={placeholder}
                autoComplete={autoComplete}
                onChange={(e) => onChange(e.target.value)}
            />
            <button type="button" style={styles.eyeButton} onClick={onToggle} aria-label={show ? "Hide password" : "Show password"}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    </div>
);

const Message = ({ message }) => {
    if (!message) return null;
    const isError = message.type === "error";
    return (
        <p style={isError ? styles.errorText : styles.successText} role={isError ? "alert" : "status"}>
            {message.text}
        </p>
    );
};

const Settings = () => {
    // ACCOUNT (loaded from Supabase)
    const [loading, setLoading] = useState(true);
    const [account, setAccount] = useState({ id: "", email: "", role: "" });
    const [name, setName] = useState("");
    const [savedName, setSavedName] = useState("");
    // NOTIFICATIONS
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [savingNotif, setSavingNotif] = useState(false);
    const [notifMsg, setNotifMsg] = useState(null);

    // PROFILE FORM
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileMsg, setProfileMsg] = useState(null);

    // PASSWORD FORM
    const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
    const [show, setShow] = useState({ current: false, next: false, confirm: false });
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordMsg, setPasswordMsg] = useState(null);

    const loadAccount = async () => {
        setLoading(true);

        const { data: authData, error: authError } = await supabase.auth.getUser();
        const authUser = authData?.user;

        if (authError || !authUser) {
            console.error("Could not load account:", authError?.message || "No logged-in user");
            setProfileMsg({ type: "error", text: "Could not load your account. Please log in again." });
            setLoading(false);
            return;
        }

        const { data: profile, error: profileError } = await supabase
            .from("users")
            .select("full_name, role, notifications_enabled")
            .eq("id", authUser.id)
            .maybeSingle();

        if (profileError) {
            console.error("Could not load profile:", profileError.message);
        }

        setAccount({
            id: authUser.id,
            email: authUser.email || "",
            role: profile?.role || "-",
        });
        setName(profile?.full_name || "");
        setSavedName(profile?.full_name || "");
        setNotificationsEnabled(profile?.notifications_enabled !== false);
        setLoading(false);
    };

    useEffect(() => {
        loadAccount();
    }, []);

    // SAVE PROFILE (full name)
    const handleSaveProfile = async () => {
        setProfileMsg(null);
        const cleanName = name.trim();

        if (!cleanName) {
            setProfileMsg({ type: "error", text: "Name cannot be empty." });
            return;
        }
        if (cleanName === savedName) {
            setProfileMsg({ type: "error", text: "There are no changes to save." });
            return;
        }

        setSavingProfile(true);
        const { data, error } = await supabase
            .from("users")
            .update({ full_name: cleanName })
            .eq("id", account.id)
            .select();
        setSavingProfile(false);

        if (error || !data || data.length === 0) {
            console.error("Profile update failed:", error?.message || "Blocked by RLS or no matching row");
            setProfileMsg({
                type: "error",
                text: "Could not save your name. Check that your account has a row in the users table and the admin update policy exists.",
            });
            return;
        }

        setName(cleanName);
        setSavedName(cleanName);
        setProfileMsg({ type: "success", text: "Profile updated. The top bar shows the new name after you refresh." });
    };

    // CHANGE PASSWORD
    const handleChangePassword = async () => {
        setPasswordMsg(null);
        const { current, next, confirm } = passwords;

        if (!current || !next || !confirm) {
            setPasswordMsg({ type: "error", text: "Please fill in all three password fields." });
            return;
        }
        if (next.length < 6) {
            setPasswordMsg({ type: "error", text: "The new password must be at least 6 characters." });
            return;
        }
        if (next !== confirm) {
            setPasswordMsg({ type: "error", text: "The new password and the confirmation do not match." });
            return;
        }
        if (next === current) {
            setPasswordMsg({ type: "error", text: "The new password must be different from the current one." });
            return;
        }
        if (!account.email) {
            setPasswordMsg({ type: "error", text: "Could not find your email. Please log in again." });
            return;
        }

        setSavingPassword(true);

        // 1. Confirm the current password is correct
        const { error: verifyError } = await supabase.auth.signInWithPassword({
            email: account.email,
            password: current,
        });
        if (verifyError) {
            setSavingPassword(false);
            setPasswordMsg({ type: "error", text: "The current password is incorrect." });
            return;
        }

        // 2. Set the new password
        const { error: updateError } = await supabase.auth.updateUser({ password: next });
        setSavingPassword(false);

        if (updateError) {
            console.error("Password update failed:", updateError.message);
            setPasswordMsg({ type: "error", text: updateError.message });
            return;
        }

        setPasswords({ current: "", next: "", confirm: "" });
        setShow({ current: false, next: false, confirm: false });
        setPasswordMsg({ type: "success", text: "Password changed. Use the new password the next time you log in." });
    };
    // TURN NOTIFICATIONS ON / OFF
    const handleToggleNotifications = async () => {
        if (savingNotif) return;
        setNotifMsg(null);
        const next = !notificationsEnabled;

        setSavingNotif(true);
        const { data, error } = await supabase
            .from("users")
            .update({ notifications_enabled: next })
            .eq("id", account.id)
            .select();
        setSavingNotif(false);

        if (error || !data || data.length === 0) {
            console.error("Notification setting failed:", error?.message || "Blocked by RLS or no matching row");
            setNotifMsg({
                type: "error",
                text: "Could not save this setting. Check that the notifications_enabled column exists and the admin update policy is in place.",
            });
            return;
        }

        setNotificationsEnabled(next);
        // tell the top bar right away, no refresh needed
        window.dispatchEvent(new CustomEvent("notifications-changed", { detail: next }));
        setNotifMsg({ type: "success", text: next ? "Notifications turned on." : "Notifications turned off." });
    };

    const initial = (savedName || account.email || "A").charAt(0).toUpperCase();

    return (
        <div className="dashboard">
            <Sidebar />
            <div className="main">
                <Navbar />
                <div className="users-page">

                    {/* PAGE HEADER */}
                    <div className="page-header">
                        <div>
                            <h1>Settings</h1>
                            <p>Manage your admin profile and password</p>
                        </div>
                    </div>

                    {loading ? (
                        <p style={styles.loadingText}>Loading settings...</p>
                    ) : (
                        <div style={styles.grid}>

                            {/* LEFT: PROFILE + PASSWORD */}
                            <div style={styles.column}>

                                {/* PROFILE */}
                                <div style={styles.card}>
                                    <h3 style={styles.cardTitle}>
                                        <User size={18} color="#2563eb" style={styles.titleIcon} />
                                        Profile
                                    </h3>

                                    <Message message={profileMsg} />

                                    <div style={styles.field}>
                                        <label style={styles.label}>Full name</label>
                                        <input
                                            type="text"
                                            style={styles.input}
                                            value={name}
                                            placeholder="Enter your full name"
                                            onChange={(e) => setName(e.target.value)}
                                        />
                                    </div>

                                    <div style={styles.field}>
                                        <label style={styles.label}>Email (cannot be changed here)</label>
                                        <input
                                            type="text"
                                            style={{ ...styles.input, backgroundColor: "#f1f5f9", color: "#64748b" }}
                                            value={account.email}
                                            disabled
                                        />
                                    </div>

                                    <button
                                        style={{ ...styles.primaryButton, opacity: savingProfile ? 0.6 : 1 }}
                                        disabled={savingProfile}
                                        onClick={handleSaveProfile}
                                    >
                                        {savingProfile ? "Saving..." : "Save changes"}
                                    </button>
                                </div>
                                {/* NOTIFICATIONS */}
                                <div style={styles.card}>
                                    <h3 style={styles.cardTitle}>
                                        <Bell size={18} color="#2563eb" style={styles.titleIcon} />
                                        Notifications
                                    </h3>

                                    <Message message={notifMsg} />

                                    <div style={styles.toggleRow}>
                                        <div>
                                            <p style={styles.toggleTitle}>Dashboard notifications</p>
                                            <p style={styles.toggleHint}>
                                                Show the red badge and the list of new bookings and consultant requests under the bell icon in the top bar.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={notificationsEnabled}
                                            aria-label="Dashboard notifications"
                                            disabled={savingNotif}
                                            onClick={handleToggleNotifications}
                                            style={{
                                                ...styles.switchTrack,
                                                backgroundColor: notificationsEnabled ? "#2563eb" : "#cbd5e1",
                                                opacity: savingNotif ? 0.6 : 1,
                                            }}
                                        >
                                            <span
                                                style={{
                                                    ...styles.switchKnob,
                                                    transform: notificationsEnabled ? "translateX(22px)" : "translateX(0)",
                                                }}
                                            />
                                        </button>
                                    </div>
                                </div>

                                {/* PASSWORD */}
                                <div style={styles.card}>
                                    <h3 style={styles.cardTitle}>
                                        <Lock size={18} color="#2563eb" style={styles.titleIcon} />
                                        Change password
                                    </h3>

                                    <Message message={passwordMsg} />

                                    <PasswordField
                                        label="Current password"
                                        value={passwords.current}
                                        placeholder="Enter your current password"
                                        autoComplete="current-password"
                                        show={show.current}
                                        onToggle={() => setShow((s) => ({ ...s, current: !s.current }))}
                                        onChange={(v) => setPasswords((p) => ({ ...p, current: v }))}
                                    />
                                    <PasswordField
                                        label="New password"
                                        value={passwords.next}
                                        placeholder="At least 6 characters"
                                        autoComplete="new-password"
                                        show={show.next}
                                        onToggle={() => setShow((s) => ({ ...s, next: !s.next }))}
                                        onChange={(v) => setPasswords((p) => ({ ...p, next: v }))}
                                    />
                                    <PasswordField
                                        label="Confirm new password"
                                        value={passwords.confirm}
                                        placeholder="Type the new password again"
                                        autoComplete="new-password"
                                        show={show.confirm}
                                        onToggle={() => setShow((s) => ({ ...s, confirm: !s.confirm }))}
                                        onChange={(v) => setPasswords((p) => ({ ...p, confirm: v }))}
                                    />

                                    <button
                                        style={{ ...styles.primaryButton, opacity: savingPassword ? 0.6 : 1 }}
                                        disabled={savingPassword}
                                        onClick={handleChangePassword}
                                    >
                                        {savingPassword ? "Updating..." : "Update password"}
                                    </button>
                                </div>
                            </div>

                            {/* RIGHT: ACCOUNT SUMMARY */}
                            <div style={styles.sideColumn}>
                                <div style={styles.card}>
                                    <div style={styles.summaryTop}>
                                        <div style={styles.bigAvatar}>{initial}</div>
                                        <div style={{ minWidth: 0 }}>
                                            <p style={styles.summaryName}>{savedName || "Admin"}</p>
                                            <p style={styles.summaryEmail}>{account.email}</p>
                                        </div>
                                    </div>

                                    <div style={styles.infoItem}>
                                        <p style={styles.infoLabel}>Role</p>
                                        <p style={styles.infoValue}>
                                            <ShieldCheck size={15} color="#16a34a" style={styles.titleIcon} />
                                            {account.role}
                                        </p>
                                    </div>

                                    <div style={styles.infoItem}>
                                        <p style={styles.infoLabel}>Account ID</p>
                                        <p style={{ ...styles.infoValue, fontSize: "12px", wordBreak: "break-all" }}>
                                            {account.id}
                                        </p>
                                    </div>
                                </div>
                            </div>

                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const styles = {
    grid: {
        display: "flex",
        gap: "20px",
        flexWrap: "wrap",
        alignItems: "flex-start",
    },
    column: {
        flex: "2 1 420px",
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        gap: "20px",
    },
    sideColumn: {
        flex: "1 1 280px",
        minWidth: "260px",
    },
    card: {
        backgroundColor: "white",
        borderRadius: "15px",
        padding: "25px",
        boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
    },
    cardTitle: {
        fontSize: "16px",
        fontWeight: "700",
        color: "#1e2a38",
        margin: "0 0 18px 0",
        display: "flex",
        alignItems: "center",
    },
    titleIcon: {
        verticalAlign: "middle",
        marginRight: "6px",
        flexShrink: 0,
    },
    field: {
        marginBottom: "16px",
    },
    label: {
        display: "block",
        fontSize: "13px",
        fontWeight: "600",
        color: "#475569",
        marginBottom: "6px",
    },
    input: {
        width: "100%",
        boxSizing: "border-box",
        padding: "10px 12px",
        borderRadius: "8px",
        border: "1px solid #e2e8f0",
        fontSize: "14px",
        outline: "none",
        backgroundColor: "white",
    },
    passwordWrap: {
        position: "relative",
    },
    eyeButton: {
        position: "absolute",
        top: 0,
        right: 0,
        height: "100%",
        width: "44px",
        background: "none",
        border: "none",
        cursor: "pointer",
        color: "#64748b",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
    primaryButton: {
        backgroundColor: "#2563eb",
        color: "white",
        border: "none",
        padding: "11px 22px",
        borderRadius: "10px",
        cursor: "pointer",
        fontWeight: "700",
        fontSize: "14px",
    },
    errorText: {
        backgroundColor: "#fee2e2",
        color: "#dc2626",
        padding: "10px 12px",
        borderRadius: "8px",
        fontSize: "13px",
        margin: "0 0 16px 0",
    },
    successText: {
        backgroundColor: "#dcfce7",
        color: "#16a34a",
        padding: "10px 12px",
        borderRadius: "8px",
        fontSize: "13px",
        margin: "0 0 16px 0",
    },
    loadingText: {
        color: "gray",
        fontSize: "14px",
        padding: "20px 0",
    },
    summaryTop: {
        display: "flex",
        alignItems: "center",
        gap: "14px",
        marginBottom: "20px",
    },
    bigAvatar: {
        width: "56px",
        height: "56px",
        borderRadius: "50%",
        background: "#2563eb",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "22px",
        fontWeight: "bold",
        flexShrink: 0,
    },
    summaryName: {
        margin: 0,
        fontSize: "16px",
        fontWeight: "700",
        color: "#1e2a38",
    },
    summaryEmail: {
        margin: "2px 0 0 0",
        fontSize: "13px",
        color: "#64748b",
        wordBreak: "break-all",
    },
    infoItem: {
        backgroundColor: "#f8fafc",
        padding: "10px 14px",
        borderRadius: "10px",
        marginBottom: "10px",
    },
    infoLabel: {
        fontSize: "12px",
        color: "gray",
        margin: "0 0 3px 0",
    },
    infoValue: {
        fontSize: "14px",
        fontWeight: "600",
        color: "#1e2a38",
        margin: 0,
        display: "flex",
        alignItems: "center",
    },
      toggleRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
  },
  toggleTitle: {
    margin: 0,
    fontSize: "14px",
    fontWeight: "600",
    color: "#1e2a38",
  },
  toggleHint: {
    margin: "4px 0 0 0",
    fontSize: "13px",
    color: "#64748b",
  },
  switchTrack: {
    position: "relative",
    width: "48px",
    height: "26px",
    borderRadius: "999px",
    border: "none",
    padding: 0,
    cursor: "pointer",
    flexShrink: 0,
    transition: "background-color 0.2s",
  },
  switchKnob: {
    position: "absolute",
    top: "3px",
    left: "3px",
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    backgroundColor: "white",
    transition: "transform 0.2s",
  },
};

export default Settings;
