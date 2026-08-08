import express from "express";
import { pool } from "../db.js";
import { sendEmail } from "../services/emailService.js";

const router = express.Router();

// Update Donation Status
router.patch("/:id", async (req, res) => {
  const { id } = req.params;
  const { status, note } = req.body;

  try {
    // 1. Update donation status
    const result = await pool.query(
      `
      UPDATE donation_submissions
      SET status = $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *;
      `,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Donation not found"
      });
    }

    // 2. Save status history
    await pool.query(
      `
      INSERT INTO donation_status_history
      (
        submission_id,
        status,
        note,
        changed_at
      )
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      [
        id,
        status,
        note || null
      ]
    );

    // 3. Get donor information
    const donorResult = await pool.query(
      `
      SELECT d.name, d.email
      FROM donation_submissions ds
      JOIN donors d
      ON ds.donor_id = d.id
      WHERE ds.id = $1
      `,
      [id]
    );

    // 4. Send email
    if (donorResult.rows.length > 0) {

      const donor = donorResult.rows[0];

      await sendEmail(
        donor.email,
        "Donation Status Updated",
        `
        <h2>Hello ${donor.name},</h2>

        <p>Your donation status has been updated successfully.</p>

        <h3>Current Status: ${status}</h3>

        <p>${note || "No additional information."}</p>

        <hr>

        <p>Thank you for supporting <b>ReGive</b>. ❤️</p>
        `
      );
    }

    // 5. Response
    res.json({
      success: true,
      message: "Status Updated Successfully",
      donation: result.rows[0]
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});

export default router;