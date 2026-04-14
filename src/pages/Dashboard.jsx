import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import Table from "./components/Table";
import StatCard from "./components/StatCard";
import Requests from "./components/Requests";
import Notifications from "./components/Notifications";
import Chart from "./components/Chart";
import "../styles/dashboard.css";
const Dashboard =() => {
    const  statsData =[
            { title: "Total Users", value:"12,500"},
            { title:"Total Consultant", value:"850"},
            { title: "Total Bookings", value:"3,275"},
            { title:"Total Revenue", value:"$12,000"},
            { title:"Panding Request", value:"12"}
    ];
return(
    <div className="dashboard">
        <Sidebar/>
        <div className="main">
            <Navbar/>
            <div className="stats">
                {statsData.map((item, index) => (
                    <StatCard
                    key={index}
                    title={item.title}
                    value={item.value}
                    />

                ))}

                
            </div>
            <div className="content">
                <div className="left">
                    <Table/>
                    <Chart/>
                </div>
                <div className="right">
                    <Requests/>
                    <Notifications/>
                </div>

            </div>
        </div>
    </div>
);
};
export default Dashboard;