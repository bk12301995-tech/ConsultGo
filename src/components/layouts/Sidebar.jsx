import { NavLink } from "react-router-dom";
import { LayoutDashboard, CalendarDays, Users, UserCheck, Calendar, FileText, CreditCard } from "lucide-react";
import "../../styles/sidebar.css";

const Sidebar =() =>{
    return(
        <div className="sidebar">
            <h2>ConsultGo</h2>
            <ul>
                <li><NavLink to="/dashboard" className={({ isActive }) => isActive ? "active nav-link" : "nav-link"}>
                <LayoutDashboard size={23} />
               <span>Dashboard</span> 
                </NavLink>
                </li>
                <li><NavLink to="/appointments" className={({ isActive }) => isActive ? "active nav-link" : "nav-link"}>
                <CalendarDays size={23} />
               <span>Appointments</span> 
                </NavLink>
                </li>
                <li><NavLink to="/users" className={({ isActive }) => isActive ? "active nav-link" : "nav-link"}>
                < Users size={23} />
                <span>Users</span>
                </NavLink>
                </li>
                <li><NavLink to="/consultants" className={({ isActive }) => isActive ? "active nav-link" : "nav-link"}>
                <UserCheck size={23} />
                <span> Consultants</span>
                </NavLink></li>
                <li><NavLink to="/bookings" className={({ isActive }) => isActive ? "active nav-link" : "nav-link"}>
                <Calendar size={23} />
               <span> Bookings</span>
                </NavLink>
                </li>
                <li><NavLink to="/reports" className={({ isActive }) => isActive ? "active nav-link" : "nav-link"}>
                <FileText size={23} />
                <span>Reports</span>
                </NavLink>
                </li>
                <li><NavLink to="/payments" className={({ isActive }) => isActive ? "active nav-link" : "nav-link"}>
                <CreditCard size={23} />
                <span>Payments</span>
                </NavLink>
                </li>
                
            </ul>
        </div>
    );
};

export default Sidebar;