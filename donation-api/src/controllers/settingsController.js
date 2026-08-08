import {

    getSettings,

    saveSettings

} from "../db/settingsQueries.js";

export async function fetchSettings(req,res){

    try{

        const settings = await getSettings(req.params.email);

        res.json(settings);

    }

    catch(err){

        res.status(500).json({

            error:err.message

        });

    }

}

export async function updateSettings(req,res){

    try{

        const settings = await saveSettings(req.body);

        res.json(settings);

    }

    catch(err){

        res.status(500).json({

            error:err.message

        });

    }

}