import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

const app = express();

app.use(cors({
    origin: `${process.env.CORS_ORIGIN}`,
    credentials: true
}));


app.use(express.json({limit: "16kb"}));
app.use(express.urlencoded({extended: true, limit: "16kb"}));
app.use(express.static("public"));// used to store files like images, videos, etc. in the public folder

app.use(cookieParser());

//routes

import userRouter from "./routes/user.routes.js"

//router declaration
//app.use("/users", userRouter)

app.use("/api/v1/users", userRouter) // commom practice

// https://localhost:8000/api/v1/users


export default app;