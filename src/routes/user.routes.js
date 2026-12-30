import { Router } from "express";
import { getCurrentUser, getUserChannelProfile, getUserWatchHistory, loginUser, logoutUser, refreshAccessToken, registerUser, updateAccountDetails, updateCurrentPassword, updateUserAvatar, updateUserCoverImage } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer_middleware.js";
import  {verifyJWT}  from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/register").post(
    upload.fields([
        {
            name: "avatar",
            maxCount: 1
        },
        {
            name: "coverImage",
            maxCount: 1
        }
    ]),
    registerUser
)

// https://localhost:8000/api/v1/users/register

router.route("/login").post(loginUser)

//secured routes (User must be logged in)

router.route("/logout").post(
    verifyJWT,
    logoutUser
)

router.route("/refresh-token").post(refreshAccessToken)

router.route("/change-Password").post(verifyJWT,updateCurrentPassword)

router.route("/current-user").get(verifyJWT,getCurrentUser)

router.route("/update-account").patch(verifyJWT,updateAccountDetails)   // some part of entry should be updated so we use "patch"

router.route("/update-avatar").patch(verifyJWT,upload.single("avatar"),updateUserAvatar)

router.route("/update-coverImage").patch(verifyJWT,upload.single("coverImage"),updateUserCoverImage)

router.route("/c/:username").get(verifyJWT,getUserChannelProfile)   // in "getUserChannelProfile" controller we are taking username from params which is why URL is defined in a differnt way

router.route("/history").get(verifyJWT,getUserWatchHistory)

export default router;