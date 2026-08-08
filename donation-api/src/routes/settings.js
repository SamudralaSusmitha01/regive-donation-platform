import express from "express";

import {

    fetchSettings,

    updateSettings

} from "../controllers/settingsController.js";

const router = express.Router();

router.get("/:email",fetchSettings);

router.put("/",updateSettings);

export default router;