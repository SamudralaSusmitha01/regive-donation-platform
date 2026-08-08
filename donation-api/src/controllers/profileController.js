import {

    getProfile,

    updateProfile

} from "../db/profileQueries.js";

export async function fetchProfile(req,res){

    try{

        const profile = await getProfile(req.params.email);

        res.json(profile);

    }

    catch(err){

        res.status(500).json({

            error:err.message

        });

    }

}

export async function saveProfile(req,res){

    try{

        const profile = await updateProfile(req.body);

        res.json(profile);

    }

    catch(err){

        res.status(500).json({

            error:err.message

        });

    }

}