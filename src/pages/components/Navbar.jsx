import "../../styles/navbar.css";

import { FaBell, FaUserCircle } from "react-icons/fa";

const Navbar =()=>{
    return(
        <div className="navbar">
            <h3>Admin Dashboard</h3>
            <div className="icons">
                <FaBell/>
                <FaUserCircle/>

            </div>
        </div>
    );
};
export default Navbar;      