import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

export default async function databaseConfig(){
    try{
        const db = await mongoose.connect(process.env.MONGODB_URL);
        console.log("Database Connected Successfully");
        return db;
    }
    catch(err){
        console.log(`Database Connection is Failed: ${err.message}`);
        process.exit(1);
    }
}