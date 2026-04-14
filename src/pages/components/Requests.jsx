import { div } from "framer-motion/client";

const Requests = () =>{

    const requestData = [
        { id: 1, name: "Mark Wilson"},
        { id: 2, name: "Sara Khan"},
        { id: 3, name: "Ali Ahmed"},

    ];
    return (
        <div className="card">
            <h3>Booking Requests</h3>
            {requestData.map((req)=> (
            <div className="request" key={req.id}>
                <p>{req.name}</p>
                <button>Approve</button>
                <button>Reject</button>
            </div>
            ))}
        </div>
    );
};
export default Requests;