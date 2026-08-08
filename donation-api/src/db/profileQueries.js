import { pool } from "../db.js";

export async function getProfile(email) {

    const result = await pool.query(
        `
        SELECT *
        FROM donor_profiles
        WHERE email=$1
        `,
        [email]
    );

    return result.rows[0];
}

export async function updateProfile(profile){

    const result = await pool.query(

        `
        INSERT INTO donor_profiles
        (
            full_name,
            email,
            phone,
            address
        )

        VALUES($1,$2,$3,$4)

        ON CONFLICT(email)

        DO UPDATE SET

        full_name=EXCLUDED.full_name,

        phone=EXCLUDED.phone,

        address=EXCLUDED.address,

        updated_at=NOW()

        RETURNING *;
        `,

        [

            profile.name,

            profile.email,

            profile.phone,

            profile.address

        ]

    );

    return result.rows[0];
}