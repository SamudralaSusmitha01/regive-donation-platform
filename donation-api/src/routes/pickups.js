import express from "express";
import { pool } from "../db.js";
import {
  sendNotification,
  donorPickupConfirmation,
  ngoNewDonationAlert,
} from "../lib/notifications.js";

const router = express.Router();

/*
POST /api/pickups

Body Example:

{
  "submissionId":1,
  "donorName":"Rahul",
  "donorEmail":"rahul@gmail.com",
  "ngoId":2,
  "ngoName":"Smile Foundation",
  "ngoEmail":"smile@gmail.com",
  "pickupDate":"2026-08-10",
  "pickupSlot":"10:00 AM - 12:00 PM",
  "items":[
      {
        "label":"Shirts",
        "quantity":5
      }
  ]
}
*/

router.post("/", async (req, res) => {
  try {
    const {
      submissionId,
      donorName,
      donorEmail,
      ngoId,
      ngoName,
      ngoEmail,
      pickupDate,
      pickupSlot,
      items,
    } = req.body;

    // Validation
    if (
      !submissionId ||
      !donorName ||
      !ngoId ||
      !pickupDate ||
      !pickupSlot
    ) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields.",
      });
    }

    // Save pickup
    const result = await pool.query(
      `
      INSERT INTO pickups
      (
        submission_id,
        ngo_id,
        pickup_date,
        pickup_slot,
        status
      )
      VALUES($1,$2,$3,$4,$5)
      RETURNING *
      `,
      [
        submissionId,
        ngoId,
        pickupDate,
        pickupSlot,
        "PICKUP_SCHEDULED",
      ]
    );

    const pickup = result.rows[0];

    // -------------------------------
    // Email to Donor
    // -------------------------------

    if (donorEmail) {
      const donorMail = donorPickupConfirmation({
        donorName,
        ngoName,
        pickupDate,
        pickupSlot,
      });

      await sendNotification({
        submissionId,
        channel: "email",
        recipient: donorEmail,
        subject: donorMail.subject,
        body: donorMail.body,
      });
    }

    // -------------------------------
    // Email to NGO
    // -------------------------------

    if (ngoEmail) {
      const ngoMail = ngoNewDonationAlert({
        ngoName,
        donorName,
        items: items || [],
        pickupDate,
        pickupSlot,
      });

      await sendNotification({
        submissionId,
        channel: "email",
        recipient: ngoEmail,
        subject: ngoMail.subject,
        body: ngoMail.body,
      });
    }

    res.status(201).json({
      success: true,
      message: "Pickup scheduled successfully.",
      pickup,
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
});

/*
GET /api/pickups
*/

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
        SELECT *
        FROM pickups
        ORDER BY created_at DESC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: err.message,
    });
  }
});

export default router;