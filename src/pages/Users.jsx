import { useEffect, useState } from 'react';
import Sidebar from "../components/layouts/Sidebar";
import Navbar from "../components/layouts/Navbar";
import {
  Search,
  Eye,
  Pencil,
  Trash2,
  UsersIcon,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import "./Users.css";
// import { SupabaseClient } from '@supabase/supabase-js';


import { supabase } from "../supabase";


const Users = () => {

  const [users, setUsers] = useState([
    { id: 1, name: "Kainat", email: "Kainat@gmail.com", role: "User", status: "active" },
    { id: 2, name: "Zahra", email: "Sara@gmail.com", role: "Admin", status: "active" }
  ]);
  const [searchTerm, setSearchTerm] = useState("");
  const handleDelete = (id) => {
    setUsers(users.filter(user => user.id !== id));
  };

  const getUserData = async () => {
    const { data, error } = await supabase.functions.invoke('getUsers');

    if (error) {
      console.error("Error fetching users:", error.message);
      return;
    }

    console.log("Users:", data);

    setUsers(data.users || []);
  };


  useEffect(() => {
    getUserData()


  }, [])

  return (
    <div className="dashboard">
      <Sidebar />

      <div className="main">
        <Navbar />
        <div className='users-page'>
          {/* PAGE HEADER */}
          <div className='page-header'>
            <div>
              <h1>Users</h1>
              <p>Manage all registerd users</p>
            </div>
          </div>
          {/*statics card*/}
          <div className='stats-container'>
            <div className='stat-card'>
              <div className='card-icon blue'>
                <UsersIcon size={28} />
              </div>
              <div>
                <h3>{users.length}</h3>
                <p>Total Users</p>
              </div>
            </div>
            <div className='stat-card'>
              <div className='card-icon green'>
                <UserCheck size={28} />
              </div>

              <div>
                <h3>{users.length}</h3>
                <p>Active Users</p>
              </div>
            </div>
            <div className='stat-card'>
              <div className='card-icon orange'>
                <UserPlus size={28} />
              </div>

              <div>
                <h3>12</h3>
                <p>New Users</p>
              </div>
            </div>
            <div className='stat-card'>
              <div className='card-icon purple'>
                <UserX size={28} />
              </div>

              <div>
                <h3>2</h3>
                <p>Blocked Users</p>
              </div>
            </div>
          </div>
          { /*Tabel Container*/}

          <div className='table-container'>

            <div className='table-header'>

              <div className='table-search'>
                <Search size={18} />
                <input
                  type='text'
                  placeholder='Search by name or email'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />

              </div>
            </div>
            {/*USERS TABEL */}

            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.full_name || user.name || "-"}</td>
                    <td>{user.email || "-"}</td>
                    <td>{user.role || "-"}</td>
                    <td>
                      <span className='status active'>
                        Active
                      </span>
                    </td>
                    <td>
                      <div className='actions'>
                        <button className='view'>
                          <Eye size={16} />
                        </button>
                        <button className="edit">
                          <Pencil size={16} />
                        </button>
                        <button
                          className="delete"
                          onClick={() => handleDelete(user.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>



                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Users;
