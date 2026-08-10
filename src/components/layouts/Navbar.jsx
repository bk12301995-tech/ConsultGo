
import "../../styles/navbar.css";
import { Bell, UserCircle } from "lucide-react";


const Navbar =()=>{
    return(
        <div  style={styles.navbar}>
            <h3 style={styles.title}>Admin Dashboard</h3>
            <div style={styles.right}>
                <Bell size={22} style={styles.icon} />

                <UserCircle size={26} style={styles.icon} />
                <div style={styles.avatar}>
                    A
                </div>

            </div>
        </div>
    );
};   

const styles ={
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
        borderRadius: "10px"
    },
    title: {
        fontSize: "18px",
        fontWeight: 600,
        gap: "15px"

    },
    right: {
        display: "flex",
        alignItems: "center",
         gap: "15px"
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
         fontWeight: "bold"

    }
};
export default Navbar;   