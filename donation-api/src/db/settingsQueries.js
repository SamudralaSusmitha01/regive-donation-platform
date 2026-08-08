import { pool } from "../db.js";

export async function getSettings(email) {

    const result = await pool.query(

        `
        SELECT *
        FROM donor_settings
        WHERE email=$1
        `,

        [email]

    );

    return result.rows[0];

}

export async function saveSettings(settings){

    const result = await pool.query(

        `
        INSERT INTO donor_settings
        (
            email,
            language,
            notifications,
            dark_mode
        )

        VALUES($1,$2,$3,$4)

        ON CONFLICT(email)

        DO UPDATE SET

        language=EXCLUDED.language,

        notifications=EXCLUDED.notifications,

        dark_mode=EXCLUDED.dark_mode,

        updated_at=NOW()

        RETURNING *;
        `,

        [

            settings.email,

            settings.language,

            settings.notifications,

            settings.darkMode

        ]

    );

    return result.rows[0];

}