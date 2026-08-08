import "./DemandHighlights.css";
import {
  Shirt,
  BookOpen,
  Apple,
  Laptop,
  ArrowRight
} from "lucide-react";

const items = [
  {
    icon: <Shirt size={28} />,
    title: "Clothes",
    ngo: "Hope Foundation",
    qty: "Need 120 items"
  },
  {
    icon: <BookOpen size={28} />,
    title: "Books",
    ngo: "Smile Trust",
    qty: "Need 75 books"
  },
  {
    icon: <Apple size={28} />,
    title: "Food",
    ngo: "Happy Give",
    qty: "Urgent Requirement"
  },
  {
    icon: <Laptop size={28} />,
    title: "Electronics",
    ngo: "Digital India NGO",
    qty: "Need 15 devices"
  }
];

export default function DemandHighlights() {

  return (

    <section className="demand">

      <div className="demand-top">

        <div>

          <span className="section-tag">
            LIVE NGO REQUESTS
          </span>

          <h2>
            NGOs Need These Items
          </h2>

          <p>
            Donate where your contribution can create the greatest impact.
          </p>

        </div>

        <button className="view-all">

          View All

          <ArrowRight size={18}/>

        </button>

      </div>

      <div className="demand-grid">

        {items.map((item,index)=>(

          <div
            key={index}
            className="demand-card"
          >

            <div className="card-icon">
              {item.icon}
            </div>

            <h3>{item.title}</h3>

            <p>{item.ngo}</p>

            <span>{item.qty}</span>

          </div>

        ))}

      </div>

    </section>

  );

}