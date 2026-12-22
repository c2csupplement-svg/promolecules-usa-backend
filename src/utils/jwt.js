import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config({
    path:"./.env"
})

const securityKey = process.env.securityKey;

const  jwtToken = async (user) => {
    try {

        const accessToken = await jwt.sign({user}, securityKey, { expiresIn: "1d" });

        return accessToken
    }
    catch (err) {
        return err.message;
    }
}

export default jwtToken;