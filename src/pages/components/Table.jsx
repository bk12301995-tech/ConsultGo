const Table =()=>{
    const data = [
        { name: "John Smith", consultant: "Dr Sarah" , status: "Ongoing"},
        { name: "Emma Davis", consultant: "Alex", status: "Upcoming"},
        { name: "Micheal Brown", consultant: "Lisa Patel", status:"completed"}
    ];
    return(

        <div className="card">
            <h3>Active Consultations</h3>
            <table>

                <thead>
                    <tr>
                        <th>User</th>
                        <th>Consultant</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((d, i) =>(
                      <tr key={i}>
                        <td>{d.name}</td>
                        <td>{d.consultant}</td>
                        <td className={d.status.toLowerCase()}>{d.status}</td>
                      </tr>  
                    ))

                    }
                </tbody>
            </table>
        </div>
    );
};
export default Table;