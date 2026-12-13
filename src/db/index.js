import mongoose from "mongoose";
import {DB_Name} from "../constants.js"


const connectDB = async () =>{
    try {
       const connectionInstance = await mongoose.connect(`${process.env.mongodb_url}/${DB_Name}`)
       console.log(`\n MongoDB connected: ${connectionInstance.connection.host}`);
    } catch (error) {
        console.error("MongoDB connection failed sir", error);
        process.exit(1); // Exit the process with an error code
    }
}

export default connectDB;