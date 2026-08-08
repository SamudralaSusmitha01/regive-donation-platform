const API = "http://localhost:4000/api/profile";

export async function getProfile(email){

    const res = await fetch(`${API}/${email}`);

    return await res.json();

}

export async function saveProfile(profile){

    const res = await fetch(API,{

        method:"PUT",

        headers:{

            "Content-Type":"application/json"

        },

        body:JSON.stringify(profile)

    });

    return await res.json();

}

