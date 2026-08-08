import express from "express";
import bcrypt from "bcrypt";
import { pool } from "../db.js";

const router = express.Router();

/*
POST /api/donor/login
*/

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email and password are required",
      });
    }

    const result = await pool.query(
  `
  SELECT *
  FROM donors
  WHERE email = $1
  `,
  [email]
);

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    const donor = result.rows[0];

    if (!donor.password_hash) {
      return res.status(401).json({
        error: "Password not set for this account",
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      donor.password_hash
    );

    if (!validPassword) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    res.json({
      success: true,
      donor: {
        id: donor.id,
        name: donor.name,
        email: donor.email,
        phone: donor.phone,
        address: donor.address,
      },
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: "Internal Server Error",
    });
  }
});

export default router;