import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiError.js";
import { User } from "../models/user.model.js";
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/apiResponse.js"
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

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
      // $set: {
      //   refreshToken: undefined   // this removes field from the entry/document
      // }
      $unset: {
        refreshToken: 1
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

const updateCurrentPassword = asyncHandler(async(req,res) =>{

  const {oldPassword,newPassword} = req.body;

  const user = await User.findById(req.user?._id)           // came from middleware while logging in

  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
  if(!isPasswordCorrect) {
    throw new ApiError(400,"invalid password")
  }

  user.password = newPassword;
  await user.save({validateBeforeSave: false});

  res
  .status(200)
  .json(
    new ApiResponse(
      200,
      {},
      "Password updated succesfully"
    )
  )


})

const getCurrentUser = asyncHandler(async(req,res)=>{
  // const user = User.findById(req.user?._id);
  // return res
  // .status(200)
  // .json(
  //   new ApiResponse(
  //     200,
  //     {user},
  //     "Here is your current user"
  //   )
  // )


  return res.status(200)
  .json(
    new ApiResponse(
      200,
      req.user,
      "Here is the current user"
    )
  )
})

const updateAccountDetails = asyncHandler(async(req,res) =>{
 
    const {fullname,email} = req.body;

    if(!fullname && !email){
      throw new ApiError(400,"fullname and email are required")
    }

   const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
          //  fullname: fullname,
          //  email: email
          fullname,
          email
      }
    },
    {new: true}// return updated entry
  ).select(" -password ")

  return res
  .status(200)
  .json(
    new ApiResponse(
      200,
      user,
      "Account details updated"
    )
  )
}) 

const updateUserAvatar = asyncHandler( async(req,res) =>{
  const avatarLocalPath = req.file?.path;
  if(!avatarLocalPath){
    throw new ApiError(400,"new avatar file is missing");
  } 

  const newAvatar =await uploadOnCloudinary(avatarLocalPath);

  if (!newAvatar.url){
    throw new ApiError(400,"Error while uploading on avatar");

  }
  
   const user = await User.findById(req.user?._id).select(" -passsword ");
   user.avatar = newAvatar?.url;
   user.save();

   return res
   .status(200)
   .json(
    new ApiResponse(
      200,
      user,
      "Avatar updated"
    )
   )

}) 

const updateUserCoverImage = asyncHandler( async(req,res) =>{
  const coverImageLocalPath = req.file?.path;
  if(!coverImageLocalPath){
    throw new ApiError(400,"new cover Image file is missing");
  } 

  const newCoverImage =await uploadOnCloudinary(coverImageLocalPath);

  if (!newCoverImage.url){
    throw new ApiError(400,"Error while uploading on cover Image");

  }
  
   const user = await User.findById(req.user?._id).select(" -passsword ");
   user.coverImage = newCoverImage?.url;
   user.save();


    return res
   .status(200)
   .json(
    new ApiResponse(
      200,
      user,
      "Cover Image updated"
    )
   )
}) 

const getUserChannelProfile = asyncHandler(async(req,res)=>{
   const{username} = req.params   // url
   if(!username?.trim()){
    throw new ApiError(400,"Username missing")
   }
   
   // each object is a pipeline/operation nothing but 1st pipeline/operation otput will be input to 2nd pipeline/operation and ouput returns in a array
    
    const channel = await User.aggregate([{
      "$match": {
        username: username?.toLowerCase()
      }
    },
    {
      "$lookup":
      {
        from: "subscriptions",  // subscription converted to lowercase and plurals before storing in mongo DB
        localField: "_id",
        foreignField: "channel",
        as: "subscribers"
      },
    },
    {
      "$lookup":
      {
         from: "subscriptions",  // subscription converted to lowercase and plurals before storing in mongo DB
        localField: "_id",
        foreignField: "subscriber",
        as: "subscribedTo"
      }
    },
    {
      "$addFields": {
        subscibersCount: {
         $size: "$subscribers"
        },
        channelsSubscribedToCount: {
         $size: "$subscribedTo"
        },
        isSubscribed:{
          $cond: {
              if: {$in: [req.user?._id, "$subscribers.subscriber"]},
              then: true,
              else: false
          },
        }
      }
    },

    {
      $project: {
        fullname: 1,
        username: 1,
        subscibersCount: 1,
        channelsSubscribedToCount: 1,
        isSubscribed: 1,
        coverImage: 1,
        avatar: 1
      }
    }
]) 
   if(!channel?.length){
    throw new ApiError(404, "channel doesnot exist")
   }

   return res
   .status(200)
   .json(
     new ApiResponse(
      200,
      channel[0],
      "user Account details fetched"
     )
   )

})

const getUserWatchHistory = asyncHandler(async(req,res) =>{
  const userWatchHistory = await User.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(req.user?._id)     // mongoose and mongoDB have diffreent format ID's
      }
    },
    {
      $lookup: {
        from: "videos",
        localField: "watchHistory",
        foreignField: "_id",
        as: "watchHistory",
        //nested pipeline
        pipeline: [{
          $lookup:
          {
             from: "users",
             localField: "owner",
             foreignField: "_id",
             as: "owner",
             pipeline: [{
              $project:{
                fullname: 1,
                username: 1,
                avatar: 1
              }
             }]
          }
        },
        {
          $addFields: {
            owner: { $first: "$owner" }
          }
        }
        ]
      }
    },

  ])

  return res
  .status(200)
  .json(
    new ApiResponse(
      200,
      userWatchHistory[0].watchHistory,
      "User watch history fetched"
    )
  )
})


export {registerUser, loginUser,logoutUser,
  refreshAccessToken,getCurrentUser,updateCurrentPassword,
  updateAccountDetails,updateUserAvatar,updateUserCoverImage, getUserChannelProfile,
getUserWatchHistory}