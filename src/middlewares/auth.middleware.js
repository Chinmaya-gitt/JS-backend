import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";
import jwt from "jsonwebtoken";

 
  const verifyJWT = asyncHandler(async(req,_,next)=>{  // res parameter can be "_" if res is not being used

  try {
     const accessToken =  req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ","")
  
     if(!accessToken) {
      throw new ApiError(401,"Unauthorised request");
     }
     
     const decodedToken = await jwt.verify(accessToken,process.env.ACCESS_TOKEN_SECRET);
  
     const user = await User.findById(decodedToken?._id).select("-password -refreshToken"); // _id we get from  from user.model.js file line no:84
  
     if(!user) {
      throw new ApiError(401,'Invalid Access Token');
     }
  
     req.user = user;  // adding fetched user as a new property in req object
     next();
  } catch (error) {
    throw new ApiError(401,"something wrong in accessToken",error)
    
  }
    
 })

 export {verifyJWT}