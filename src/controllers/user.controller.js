import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiError.js";
import { User } from "../models/user.model.js";
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/apiResponse.js"
import jwt from "jsonwebtoken";

const generateRefreshAndAccessToken = async (userId) => {
  try{
    const user = await User.findById(userId);
    const refreshToken = user.generateRefreshToken();
    const accessToken = user.generateAccessToken();

    user.refreshToken = refreshToken;
   await user.save({validateBeforeSave: false});   // saving the user without checking the rules of schema
   return {refreshToken,accessToken} 

  }catch(error){
    throw new ApiError(500, "something went wrong in referesh and access token"+error)
  }
}

const registerUser = asyncHandler( async (req,res) => {
   //Steps below
   // get user details from frontend - from postman
   // validate the details
   // check if user already exists
   // check for images, check for avatar
   // upload images to cloudinary, check for avatar
   // create userObject - create entry in DB
   // remove password and refresh token field from response
   // check for user creation
   // return response

    const {username,email,fullname,password} = req.body
    console.log(req.body,"18")
    console.log("details:",fullname,email);
    console.log(req.files,"20")

   
    if([username,email,fullname,password].some((field)=>
   field?.trim() === ""
   )){
      throw new ApiError(400,"All fields are required")
   }
   const existedUser = await User.findOne(   // User came from user.model.js
      {
        $or: [{ username },{ email }] // checks users with username and email
      }
   )

   if(existedUser) {
      console.log(existedUser,37);
      throw new ApiError(409,"Use diffrent username and email, user already exist")
   }

   const avatarLocalPath =  req.files?.avatar?.[0]?.path;
   const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

   if(!avatarLocalPath) {
      throw new ApiError("400", "Avatar file is required");
   }

   const avatarCloudURL = await uploadOnCloudinary(avatarLocalPath);
  const coverImageCloudUrl = await uploadOnCloudinary(coverImageLocalPath);

  if (!avatarCloudURL) {
   throw new ApiError("400", "Avatar file is required");
  }

 const newUser = await User.create({
   username: username.toLowerCase(),
   email,
   fullname,
   avatar: avatarCloudURL.url,
   coverImage: coverImageCloudUrl?.url || "",
   password,
   
  })

 const userAdded = await User.findById(newUser._id).select(
   "-password -refreshToken"                       // removes password and refreshToken from entry
 )
 if(!userAdded) {
   throw new ApiError(500, "Something Went wrong while user registration") // server error
 }

 return res.status(201).json(
   new ApiResponse(201,userAdded,"Here is the registered user data")
 )

   

})

const loginUser = asyncHandler( async (req,res) => {
   //take credentials from user like username/email and password from req body
   // check whether the entered details match with a user present in DB
   // generate access and refresh token
   // send cookie
   //send response

   const {email,username,password} = req.body
  if(!(username || email)) {
     throw new ApiError(400,"email or username is required")
  }

  const retrievedUser = await User.findOne({
     $or: [{username}, {email}]  // finds based on email or username
   }
  )
if(!retrievedUser) {
  throw new ApiError(404, "User not registered, please register")
}

 const isPasswordValid  = await retrievedUser.isPasswordCorrect(password,)
   
 if(!isPasswordValid) {
  throw new ApiError(401, "Incorrect password")
 }

 const {refreshToken,accessToken}= await generateRefreshAndAccessToken(retrievedUser._id);

    const loggedInUser = await User.findById(retrievedUser._id).select( "-password -refreshToken");

   const cookieOptions = { // make cookie modifiable on server only(cannot modify through frontend)
    httpOnly: true,
    secure: false,
    sameSite: "lax"
   } 

   return res.status(200)
   .cookie("accessToken", accessToken, cookieOptions)
   .cookie("refreshToken", refreshToken, cookieOptions)
   .json(
    new ApiResponse(
      200,
      {
        user: loggedInUser,
        accessToken,
        refreshToken
      },
      "Successfully Logged in"
    )
   )





})

const logoutUser = asyncHandler( async(req,res) =>{
  const userId = req.user._id;
 await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        refreshToken: undefined
      }
    },
    {
      new: true,   // gives updated entry
    }

  )
  const cookieOptions = { // make cookie modifiable on server only(cannot modify through frontend)
    httpOnly: true,
    secure: true,
   } 

  return res.status(200)
  .clearCookie("accessToken",cookieOptions)
  .clearCookie("refreshToken",cookieOptions)
  .json(
    new ApiResponse(
      200,
      {},
      "User logged out"
    )
  )

})

const refreshAccessToken = asyncHandler(async(req,res)=>{
  
  const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;
  if( !incomingRefreshToken ){
    throw new ApiError(401,"unauthorised request")
  }

  try {
     const decodedToken =  jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET)
     const user = await User.findById(decodedToken?._id);
  
     if( !user ){
      throw new ApiError(401,"invalid refresh Token ")
    }
  
      if(incomingRefreshToken !== user?.refreshToken) {
        throw new ApiError(401,"Refesh token is expired or used")
      }
  
      const options = {
        httpOnly: true,
        secure: false
      }
  
     const {accessToken,newRefreshToken} = await generateRefreshAndAccessToken(user?._id)
  
     return res.status(200)
     .cookie("accessToken",accessToken,cookieOptions)
     .cookie("refreshToken",newRefreshToken,cookieOptions)
     .json(
      new ApiResponse(
        200,
        {accessToken,newRefreshToken},
        "generated new Access Token"
      )
     )
  } catch (error) {
    throw new ApiError(401,"Invalid refresh Token", error)
    
  }


})

export {registerUser, loginUser,logoutUser,refreshAccessToken}