import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import "../../styles/navbar.css";
import { Bell, UserCircle, LogOut } from "lucide-react";
import { supabase } from "../../supabase";
import { setUser, setName, setRole } from "../../redux/slices/HomeDataSlice"; // adjust to your real path

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [openMenu, setOpenMenu] = useState(null); // "bell" | "profile" | null
  const [admin, setAdmin] = useState({ name: "Admin", email: "" });
  const [notifications, setNotifications] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const timeAgo = (iso) => {
    if (!iso) return "";
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hr ago`;
    const days = Math.floor(hrs / 24);
    return days === 1 ? "1 day ago" : `${days} days ago`;
  };

  const loadAdmin = async () => {
    const { data: authData } = await supabase.auth.getUser();
    const authUser = authData?.user;
    if (!authUser) return false;

    const { data: profile } = await supabase
      .from("users")
      .select("full_name, notifications_enabled")
      .eq("id", authUser.id)
      .maybeSingle();

    const enabled = profile?.notifications_enabled !== false;
    setNotificationsEnabled(enabled);

    setAdmin({
      name: profile?.full_name || "Admin",
      email: authUser.email || "",
    });

    return enabled;
  };

  const loadNotifications = async () => {
    const { data: pendingConsultants } = await supabase
      .from("consultants")
      .select("id, user_id")
      .eq("status", "pending");

    const { data: bookings } = await supabase
      .from("bookings")
      .select("id, user_id, status, created_at")
      .order("created_at", { ascending: false })
      .limit(5);

    const { data: users } = await supabase.from("users").select("id, full_name");

    const nameOf = (id) => (users || []).find((u) => u.id === id)?.full_name || "Someone";

    const consultantItems = (pendingConsultants || []).map((c) => ({
      id: "c" + c.id,
      text: `${nameOf(c.user_id)} applied as a consultant`,
      time: "",
    }));

    const bookingItems = (bookings || []).map((b) => ({
      id: "b" + b.id,
      text:
        b.status === "confirmed" ? `Booking confirmed for ${nameOf(b.user_id)}` :
          b.status === "cancelled" ? `Booking cancelled by ${nameOf(b.user_id)}` :
            `New booking from ${nameOf(b.user_id)}`,
      time: timeAgo(b.created_at),
    }));

    setPendingCount((pendingConsultants || []).length);
    setNotifications([...consultantItems, ...bookingItems]);
  };

  useEffect(() => {
    const init = async () => {
      const enabled = await loadAdmin();
      if (enabled) loadNotifications();
    };
    init();

    // reacts instantly when the Settings page toggles notifications
    const onChange = (e) => {
      const enabled = Boolean(e.detail);
      setNotificationsEnabled(enabled);
      if (enabled) {
        loadNotifications();
      } else {
        setPendingCount(0);
        setNotifications([]);
        setOpenMenu((prev) => (prev === "bell" ? null : prev));
      }
    };
    window.addEventListener("notifications-changed", onChange);
    return () => window.removeEventListener("notifications-changed", onChange);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    dispatch(setUser({}));
    dispatch(setName(""));
    dispatch(setRole(""));
    navigate("/");
  };

  const toggle = (menu) => setOpenMenu((prev) => (prev === menu ? null : menu));

  return (
    <div style={styles.navbar}>
      <h3 style={styles.title}>Admin Dashboard</h3>

      <div style={styles.right}>
        {/* BELL */}
        <div style={styles.iconWrap}>
          <button
            style={styles.iconButton}
            onClick={() => {
              if (openMenu !== "bell" && notificationsEnabled) loadNotifications();
              toggle("bell");
            }}
          >
            <Bell size={22} style={styles.icon} />
            {notificationsEnabled && pendingCount > 0 && <span style={styles.badge}>{pendingCount}</span>}
          </button>

          {openMenu === "bell" && (
            <div style={{ ...styles.dropdown, width: "300px" }}>
              <p style={styles.dropdownTitle}>Notifications</p>
              {!notificationsEnabled ? (
                <p style={styles.empty}>Notifications are turned off. You can turn them on in Settings.</p>
              ) : notifications.length > 0 ? (
                notifications.map((n) => (
                  <div key={n.id} style={styles.notifItem}>
                    <p style={styles.notifText}>{n.text}</p>
                    {n.time && <p style={styles.notifTime}>{n.time}</p>}
                  </div>
                ))
              ) : (
                <p style={styles.empty}>No notifications</p>
              )}
            </div>
          )}
        </div>

        {/* PROFILE */}
        <div style={styles.iconWrap}>
          <button style={styles.iconButton} onClick={() => toggle("profile")}>
            <UserCircle size={26} style={styles.icon} />
          </button>

          {openMenu === "profile" && (
            <div style={{ ...styles.dropdown, width: "240px" }}>
              <p style={styles.profileName}>{admin.name}</p>
              <p style={styles.profileEmail}>{admin.email}</p>
              <button style={styles.logoutBtn} onClick={handleLogout}>
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>

        <div style={styles.avatar}>
          {(admin.name || "A").charAt(0).toUpperCase()}
        </div>
      </div>

      {/* click anywhere outside to close */}
      {openMenu && <div style={styles.backdrop} onClick={() => setOpenMenu(null)} />}
    </div>
  );
};

const styles = {
  navbar: {
    height: "70px",
    background: "#fff",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0 20px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
    position: "sticky",
    top: 0,
    zIndex: 100,
    borderRadius: "10px",
  },
  title: {
    fontSize: "18px",
    fontWeight: 600,
    gap: "15px",
  },
  right: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
  },
  iconWrap: { position: "relative", zIndex: 102 },
  iconButton: {
    background: "none",
    border: "none",
    padding: 0,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    position: "relative",
  },
  icon: { cursor: "pointer" },
  badge: {
    position: "absolute",
    top: "-6px",
    right: "-8px",
    backgroundColor: "#dc2626",
    color: "white",
    borderRadius: "50%",
    minWidth: "17px",
    height: "17px",
    fontSize: "11px",
    fontWeight: "700",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  dropdown: {
    position: "absolute",
    top: "40px",
    right: 0,
    backgroundColor: "white",
    borderRadius: "12px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.15)",
    padding: "14px",
    maxHeight: "380px",
    overflowY: "auto",
  },
  dropdownTitle: {
    margin: "0 0 10px 0",
    fontSize: "15px",
    fontWeight: "700",
    color: "#1e2a38",
  },
  notifItem: {
    backgroundColor: "#f8fafc",
    padding: "10px 12px",
    borderRadius: "8px",
    marginBottom: "8px",
  },
  notifText: { margin: 0, fontSize: "13px", fontWeight: "500", color: "#1e2a38" },
  notifTime: { margin: "2px 0 0 0", fontSize: "12px", color: "#94a3b8" },
  empty: { margin: 0, fontSize: "13px", color: "gray", textAlign: "center", padding: "10px 0" },
  profileName: { margin: 0, fontSize: "15px", fontWeight: "700", color: "#1e2a38" },
  profileEmail: { margin: "2px 0 14px 0", fontSize: "13px", color: "#64748b", wordBreak: "break-all" },
  logoutBtn: {
    width: "100%",
    backgroundColor: "#dc2626",
    color: "white",
    border: "none",
    padding: "10px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
  },
  backdrop: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    zIndex: 101,
  },
  avatar: {
    width: "30px",
    height: "30px",
    borderRadius: "50%",
    background: "#2563eb",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    fontWeight: "bold",
  },
};

export default Navbar;