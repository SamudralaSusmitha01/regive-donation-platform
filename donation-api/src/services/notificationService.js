import { pool } from "../db.js";

export async function createNotification({
  donorId = null,
  ngoId = null,
  title,
  message,
  type = "info"
}) {
  await pool.query(
    `
    INSERT INTO notifications
    (
      donor_id,
      ngo_id,
      title,
      message,
      type,
      is_read,
      created_at
    )
    VALUES($1,$2,$3,$4,$5,false,NOW())
    `,
    [
      donorId,
      ngoId,
      title,
      message,
      type
    ]
  );
}