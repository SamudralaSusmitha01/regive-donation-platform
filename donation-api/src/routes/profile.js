import express from "express";

import {

    fetchProfile,

    saveProfile

} from "../controllers/profileController.js";

const router = express.Router();

router.get("/:email",fetchProfile);

router.put("/",saveProfile);

export default router;