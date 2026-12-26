
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Appointments from "./pages/Appointments";
import Users from "./pages/Users";
import Consultants from "./pages/Consultants";
import Reports from "./pages/Reports";
import Payments from "./pages/Payments";
import CustomerPayments from "./pages/CustomerPayments";
import Settings from "./pages/Settings";
import { useSelector } from "react-redux";

const App = () => {
  const { user } = useSelector((state) => state.home);

  return (
    <BrowserRouter>
      <Routes>
        {user?.id ? (
          <>
            <Route path="/" element={<Dashboard />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/users" element={<Users />} />
            <Route path="/consultants" element={<Consultants />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/reports" element={<Navigate to="/reports/appointments" replace />} />
            <Route path="/reports/appointments" element={<Reports />} />
            <Route path="/reports/consultants" element={<Reports />} />
            <Route path="/reports/users" element={<Reports />} />
            <Route path="/reports/payments" element={<Reports />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/customer-payments" element={<CustomerPayments />} />
          </>
        ) : (
          <>
            <Route path="/signup" element={<Signup />} />
            <Route path="/" element={<Login />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
};

export default App;
