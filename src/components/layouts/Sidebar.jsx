import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { LayoutDashboard, CalendarDays, Users, UserCheck, FileText, CreditCard, Settings as SettingsIcon, LogOut, ChevronDown, ChevronRight } from "lucide-react";
import { supabase } from "../../supabase";
import { setUser, setName, setRole } from "../../redux/slices/HomeDataSlice";
import "../../styles/sidebar.css";

const reportLinks = [
    { to: "/reports/appointments", label: "Appointments" },
    { to: "/reports/consultants", label: "Consultants" },
    { to: "/reports/users", label: "Users" },
    { to: "/reports/payments", label: "Payments" },
];

const paymentLinks = [
    { to: "/customer-payments", label: "Customer Payments" },
    { to: "/payments", label: "Consultant Payouts" },
];
const Sidebar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [loggingOut, setLoggingOut] = useState(false);
    const onReportsPage = location.pathname.startsWith("/reports");
    const [reportsOpen, setReportsOpen] = useState(onReportsPage);

    useEffect(() => {
        if (onReportsPage) setReportsOpen(true);
    }, [onReportsPage]);
        const onPaymentsPage =
        location.pathname.startsWith("/payments") ||
        location.pathname.startsWith("/customer-payments");
    const [paymentsOpen, setPaymentsOpen] = useState(onPaymentsPage);

    useEffect(() => {
        if (onPaymentsPage) setPaymentsOpen(true);
    }, [onPaymentsPage]);
    const handleLogout = async () => {
        if (loggingOut) return;
        if (!window.confirm("Do you want to log out?")) return;

        setLoggingOut(true);

        const { error } = await supabase.auth.signOut();
        if (error) {
            console.error("Logout error:", error.message);
        }

        // clear the saved admin so the app returns to the login screen
        dispatch(setUser({}));
        dispatch(setName(""));
        dispatch(setRole(""));

        navigate("/", { replace: true });
        setLoggingOut(false);
    };

    const linkClass = ({ isActive }) => (isActive ? "active nav-link" : "nav-link");

    return (
        <div className="sidebar">
            <h2>ConsultGo</h2>
            <ul>
                <li><NavLink to="/" end className={linkClass}>
                    <LayoutDashboard size={23} />
                    <span>Dashboard</span>
                </NavLink></li>

                <li><NavLink to="/appointments" className={linkClass}>
                    <CalendarDays size={23} />
                    <span>Appointments</span>
                </NavLink></li>

                <li><NavLink to="/users" className={linkClass}>
                    <Users size={23} />
                    <span>Users</span>
                </NavLink></li>

                <li><NavLink to="/consultants" className={linkClass}>
                    <UserCheck size={23} />
                    <span>Consultants</span>
                </NavLink></li>

                {/* REPORTS DROPDOWN */}
                <li>
                    <button
                        type="button"
                        className={`nav-link reports-toggle ${onReportsPage ? "active" : ""}`}
                        onClick={() => setReportsOpen((open) => !open)}
                    >
                        <FileText size={23} />
                        <span>Reports</span>
                        <span className="reports-arrow">
                            {reportsOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </span>
                    </button>

                    {reportsOpen && (
                        <ul className="reports-submenu">
                            {reportLinks.map((item) => (
                                <li key={item.to}>
                                    <NavLink
                                        to={item.to}
                                        className={({ isActive }) => (isActive ? "active nav-link" : "nav-link")}
                                    >
                                        {item.label}
                                    </NavLink>
                                </li>
                            ))}
                        </ul>
                    )}
                </li>

                                {/* PAYMENTS DROPDOWN */}
                <li>
                    <button
                        type="button"
                        className={`nav-link reports-toggle ${onPaymentsPage ? "active" : ""}`}
                        onClick={() => setPaymentsOpen((open) => !open)}
                    >
                        <CreditCard size={23} />
                        <span>Payments</span>
                        <span className="reports-arrow">
                            {paymentsOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </span>
                    </button>

                    {paymentsOpen && (
                        <ul className="reports-submenu">
                            {paymentLinks.map((item) => (
                                <li key={item.to}>
                                    <NavLink
                                        to={item.to}
                                        className={({ isActive }) => (isActive ? "active nav-link" : "nav-link")}
                                    >
                                        {item.label}
                                    </NavLink>
                                </li>
                            ))}
                        </ul>
                    )}
                </li>
                <li><NavLink to="/settings" className={linkClass}>
                    <SettingsIcon size={23} />
                    <span>Settings</span>
                </NavLink></li>
                <li className="logout-item">
                    <button
                        type="button"
                        className="nav-link logout-button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={23} />
                        <span>{loggingOut ? "Logging out..." : "Logout"}</span>
                    </button>
                </li>
            </ul>
        </div>
    );
};

export default Sidebar;