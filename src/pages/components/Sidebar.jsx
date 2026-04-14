import "../../styles/sidebar.css";
const Sidebar =() =>{
    return(
        <div className="sidebar">
            <h2>ConsultGo</h2>
            <ul>
                <li>Users</li>
                <li>Consultants</li>
                <li>Bookings</li>
                <li>Reports</li>
                <li>Payments</li>
            </ul>
        </div>
    );
};
export default Sidebar;