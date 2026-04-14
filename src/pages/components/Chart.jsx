import { BarChart, Bar, XAxis, YAxis} from "recharts";
 
const data =[
    { name: "jan",value: 400 },
    { name: "Feb",value: 300},
];
const Chart = () =>{
    return(
        <div className="card">
            <h3>Revanue</h3>

            <BarChart width={300} height={200} data={data}>
                <XAxis datakey="name"/>
                <YAxis/>
                {data.map((item, index) => (

                     <Bar data={index} dataKey={item.data} fill={item.fill}/>
                )

            )}
                <Bar datakey="value"/>
            </BarChart>
        </div>
    );
};
export default Chart;