import dotenv from "dotenv";
import { sendEmail } from "./services/emailService.js";

dotenv.config();

await sendEmail(
  "regive.ai@gmail.com",
  "ReGive Test Email",
  `
    <h2>Hello 👋</h2>
    <p>This email was sent successfully from your ReGive project.</p>
  `
);

console.log("Done");