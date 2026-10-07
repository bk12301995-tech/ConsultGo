import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Appointments from "./pages/Appointments";
import Users from "./pages/Users";
import Consultants from "./pages/Consultants";
import Bookings from "./pages/Bookings";
import Reports from "./pages/Reports";
import Payments from "./pages/Payments";
import { useSelector } from "react-redux"


const App = () => {
  const { user } = useSelector((state) => state.home)


  return (
    <BrowserRouter>

      <Routes>
        {user.id ?
          <>
            <Route path="/" element={<Dashboard />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/users" element={<Users />} />
            <Route path="/consultants" element={<Consultants />} />
            <Route path="/bookings" element={<Bookings />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/payments" element={<Payments />} />
          </>

          :
          <>
            <Route path="/signup" element={<Signup />} />
            <Route path="/" element={<Login />} />
          </>

        }


      </Routes>
    </BrowserRouter>

  );
};

export default App;
