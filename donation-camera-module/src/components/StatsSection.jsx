import {
  Building2,
  HeartHandshake,
  Package,
  Sparkles
} from "lucide-react";

import "./StatsSection.css";

export default function StatsSection() {

  const stats = [
    {
      icon: <Building2 size={28} />,
      value: "42+",
      title: "Verified NGOs"
    },
    {
      icon: <HeartHandshake size={28} />,
      value: "1,250+",
      title: "Successful Donations"
    },
    {
      icon: <Package size={28} />,
      value: "20+",
      title: "Categories"
    },
    {
      icon: <Sparkles size={28} />,
      value: "AI",
      title: "Smart Matching"
    }
  ];

  return (

    <section className="stats">

      {stats.map((item,index)=>(

        <div
          key={index}
          className="stat-card"
        >

          <div className="stat-icon">

            {item.icon}

          </div>

          <h2>{item.value}</h2>

          <p>{item.title}</p>

        </div>

      ))}

    </section>

  );

}