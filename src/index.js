
import dotenv from "dotenv";

import connectDB from "./db/index.js";

dotenv.config(
    {
        path: "./.env"
    }
);

connectDB().
then(() =>{
   app.listen("${process.env.port}" || 8000, () => {
        console.log(`Server is running on port ${process.env.port}`);
    })
}).catch((err) => {
    console.error(" connecting to MongoDB Failed!!", err);
})






// import express from "express";

// const app = express();

// ( async () => {
//  try {
//    await mongoose.connect(`${process.env.mongodb_url}/${DB_Name}`)
//    app.on("error", (err) => {
//      console.error("Error while connecting to MongoDB", err);
//    });
//    app.listen(process.env.port, () => {
//      console.log(`Server is running on port ${process.env.port}`);
//    });
//  }
//  catch (error) {
//     console.error("Error while connecting to MongoDB", error);
//  }

// })()