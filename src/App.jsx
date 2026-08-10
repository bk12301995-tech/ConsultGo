import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Appointments from "./pages/Appointments";
import Users from "./pages/Users";
import Consultants from "./pages/Consultants";
import Bookings from "./pages/Bookings";
import Reports from "./pages/Reports";
import Payments from "./pages/Payments";

import 'bootstrap/dist/css/bootstrap.min.css';


const App = () => {

  return (
    <BrowserRouter>

    <Routes>

      <Route path="/" element={<Login />}/>
      <Route path="/dashboard" element={<Dashboard />}/>
      <Route path="/appointments" element={<Appointments />}/>
      <Route path="/users" element={<Users />}/>
      <Route path="/consultants" element={<Consultants />}/>
      <Route path="/bookings" element={<Bookings />}/>
      <Route path="/reports" element={<Reports />} />
      <Route path="/payments" element={<Payments />} />
    </Routes>
    </BrowserRouter>
           
  );
};

export default App;
