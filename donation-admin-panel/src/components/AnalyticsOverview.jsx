import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const COLORS = [
  "#4F46E5",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
];

export default function AnalyticsOverview({ metrics }) {

  if (!metrics) return null;

  const donationData = metrics.submissionsByStatus.map(item => ({
    name: item.status,
    value: item.count,
  }));

  const ngoData = [
    {
      name: "Verified",
      value: metrics.ngos.verified,
    },
    {
      name: "Pending",
      value: metrics.ngos.pending,
    },
  ];

  return (

    <div className="analytics-overview">

      <div className="chart-card">

        <h3>Donation Status</h3>

        <ResponsiveContainer width="100%" height={320}>

          <BarChart data={donationData}>

            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="name" />

            <YAxis />

            <Tooltip />

            <Bar dataKey="value" fill="#6366F1" />

          </BarChart>

        </ResponsiveContainer>

      </div>

      <div className="chart-card">

        <h3>NGO Verification</h3>

        <ResponsiveContainer width="100%" height={320}>

          <PieChart>

            <Pie

              data={ngoData}

              dataKey="value"

              outerRadius={110}

            >

              {ngoData.map((entry,index)=>

                <Cell

                  key={index}

                  fill={COLORS[index]}

                />

              )}

            </Pie>

            <Tooltip/>

          </PieChart>

        </ResponsiveContainer>

      </div>

    </div>

  );

}