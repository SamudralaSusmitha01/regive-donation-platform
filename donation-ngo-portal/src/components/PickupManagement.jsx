import { useEffect, useState } from "react";
import { listNgoMatches } from "../lib/api";
import "./PickupManagement.css";

export default function PickupManagement({ ngo }) {
  const [pickups, setPickups] = useState([]);

 useEffect(() => {
  if (ngo?.id) {
    loadPickups();
  }
}, [ngo]);
  async function loadPickups() {
  try {
    const data = await listNgoMatches(ngo.id);

    const scheduled = data.filter((pickup) =>
      [
        "matched",
        "packaging_notified",
        "pickup_scheduled",
        "collected",
        "delivered"
      ].includes(pickup.status)
    );

    setPickups(scheduled);
  } catch (err) {
    console.error(err);
  }
}

  return (
    <div className="pickup-management">

      <h2>Pickup Management</h2>

      {pickups.map((pickup) => (

        <div
          key={pickup.submissionId}
          className="pickup-card"
        >

          <h3>{pickup.donorName}</h3>

          <p>{pickup.ngoName}</p>

          <p>{pickup.pickupDate}</p>

          <p>{pickup.pickupSlot}</p>

          <p>
  <strong>Status:</strong>{" "}
  {pickup.status.replace(/_/g, " ").toUpperCase()}
</p>

          <button>Collect</button>

        </div>

      ))}

    </div>
  );
}