import { useState } from 'react';
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import { Search, Eye, Trash2, Calendar, Clock, CheckCircle, XCircle  } from 'lucide-react';


const Bookings = () => {
  const [bookings, setBookings] = useState([
    { id: 1, bookingId: "BK-001", user: "John Smith", consultant: "Dr. Sarah Ali", date: "2025-06-01", time: "10:00 AM", fee: "5000", status: "confirmed" },
    { id: 2, bookingId: "BK-002", user: "Emma Davis", consultant: "Alex Brown", date: "2025-05-05", time: "2:00 AM", fee: "6000", status: "pending" },
    { id: 3, bookingId: "BK-003", user: "Michael Brown", consultant: "Lisa Patel", date: "2025-05-10", time: "11:00 AM", fee: "9000", status: "confirmed" },
    { id: 4, bookingId: "BK-004", user: "Sara Khan", consultant: "Dr. Sarah Ali", date: "2025-05-30", time: "09:00 AM", fee: "7000", status: "confirmed" },
    { id: 5, bookingId: "BK-005", user: "Ali Ahmed", consultant: "John Davis", date: "2025-05-26", time: "03:00 AM", fee: "3000", status: "pending" }
  ])

  const [searchTerm, setSearchTerm] = useState("");

  const handleDelete = (id) => {
    setBookings(bookings.filter((b) => b.id !== id));
  };

  const filteredBookings = bookings.filter(
    (b) =>
      b.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.consultant.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.bookingId.toLowerCase().includes(searchTerm.toLowerCase())

  );

  const total = bookings.length;
  const confirmed = bookings.filter((b) => b.status === "confirmed").length;
  const pending = bookings.filter((b) => b.status === "pending").length;
  const cancelled = bookings.filter((b) => b.status === "cancelled").length;

  return (
    <div className="dashboard">
        <Sidebar />

        <div className="main">
            <Navbar />
            <div className='users-page'>

              {/* PAGE HEADER */}
              <div className='page-header'>
                <div>
                  <h1>Bookings</h1>
                  <p>Manage all consultation bookings</p>
                </div>
              </div>

              {/* STAT CARDS */}

              <div className='stats-container'>
                <div className='stat-card'>
                  <div className='card-icon blue'><Calendar size={28} /></div>
                  <div><h3>{total}</h3><p>Total Bookings</p></div>

                </div>
                <div className='stat-card'>
                  <div className='card-icon green'><CheckCircle size={28} /></div>
                  <div><h3>{confirmed}</h3><p>Confirmed</p></div>
                </div>
                <div className='stat-card'>
                  <div className='card-icon orange'><Clock size={28} /></div>
                  <div><h3>{pending}</h3><p>Pending</p></div>
                </div>
                <div className='stat-card'>
                  <div className='card-icon purple'><XCircle size={28} /></div>
                  <div><h3>{cancelled}</h3><p>Cancelled</p></div>
                </div>
              </div>
              {/* TABLE */}
              <div className='table-container'>
                <div className='table-header'>
                  <div className='table-search'>
                    <Search size={18} />
                    <input
                    type='text'
                    placeholder='Search by user, consultant or booking ID'
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Booking ID</th>
                      <th>User</th>
                      <th>Consultant</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((b) => (
                      <tr key={b.id}>
                        <td>{b.bookingId}</td>
                        <td>{b.user}</td>
                        <td>{b.consultant}</td>
                        <td>{b.date}</td>
                        <td>{b.time}</td>
                        <td>{b.fee}</td>
                        <td>
                      <span className={`status ${b.status}`}>
                        {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                      </span>
                    </td>
                    <td className="actions">
                      <button className="view"><Eye size={16} /></button>
                      <button className="delete" onClick={() => handleDelete(b.id)}>
                        <Trash2 size={16} />
                      </button>
                    </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            
        </div>
    </div>
  )
}

export default Bookings;
