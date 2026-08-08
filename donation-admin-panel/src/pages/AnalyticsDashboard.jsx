import { useEffect, useState } from "react";
import axios from "axios";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from "recharts";

import "./AnalyticsDashboard.css";

const COLORS = [
  "#2E8B57",
  "#3B82F6",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#10B981",
  "#EC4899"
];

export default function AnalyticsDashboard() {

  const [data, setData] = useState(null);

  useEffect(() => {

    axios
      .get("http://localhost:4000/api/analytics/dashboard")
      .then((res) => setData(res.data))
      .catch(console.error);

  }, []);

  if (!data) {
    return <h2 className="loading">Loading Analytics...</h2>;
  }

  return (

    <div className="analytics-container">

      <h1>📊 ReGive Analytics Dashboard</h1>

      <div className="cards">

        <div className="card green">
          <h2>{data.summary.totalDonations}</h2>
          <p>Total Donations</p>
        </div>

        <div className="card blue">
          <h2>{data.summary.totalDonors}</h2>
          <p>Total Donors</p>
        </div>

        <div className="card orange">
          <h2>{data.summary.totalNGOs}</h2>
          <p>NGOs</p>
        </div>

        <div className="card purple">
          <h2>{data.summary.completedDonations}</h2>
          <p>Completed</p>
        </div>

      </div>

      <div className="charts">

        <div className="chart-box">

          <h2>Donation Categories</h2>

          <ResponsiveContainer width="100%" height={350}>

            <PieChart>

              <Pie
                data={data.categoryDistribution}
                dataKey="quantity"
                nameKey="category"
                outerRadius={120}
                label
              >

                {
                  data.categoryDistribution.map((entry, index) => (

                    <Cell
                      key={index}
                      fill={COLORS[index % COLORS.length]}
                    />

                  ))
                }

              </Pie>

              <Tooltip />

            </PieChart>

          </ResponsiveContainer>

        </div>

        <div className="chart-box">

          <h2>Monthly Donations</h2>

          <ResponsiveContainer width="100%" height={350}>

            <BarChart data={data.monthlyDonations}>

              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="month" />

              <YAxis />

              <Tooltip />

              <Legend />

              <Bar
                dataKey="donations"
                fill="#2E8B57"
                radius={[6,6,0,0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      </div>

      <div className="insights">

        <h2>AI Insights</h2>

        <ul>

          <li>
            📦 Total Donations : <b>{data.summary.totalDonations}</b>
          </li>

          <li>
            ❤️ Registered Donors : <b>{data.summary.totalDonors}</b>
          </li>

          <li>
            🏢 NGOs : <b>{data.summary.totalNGOs}</b>
          </li>

          <li>
            ✅ Completed Donations : <b>{data.summary.completedDonations}</b>
          </li>

          <li>
            ⏳ Waiting List : <b>{data.summary.waitingList}</b>
          </li>

          <li>
            🏆 Most Donated Category :
            <b> {data.categoryDistribution[0].category}</b>
          </li>

        </ul>

      </div>

    </div>

  );

}