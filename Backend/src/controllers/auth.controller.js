import {asyncHandler} from '../utils/async-handler.js'
import {ApiError} from '../utils/api-error.js'
import {ApiResponse} from '../utils/api-response.js'
import {User} from '../models/user.model.js'
import { sendEmail, emailVerificationMaingenContent, forgotPasswordMaingenContent } from '../utils/mail.js'
import jwt from 'jsonwebtoken'

const generateAccessAndRefreshTokens = async (userId) => {
    try {
        const user = await User.findById(userId)
        const accessToken = await user.generateAccessToken()
        const refreshToken = await user.generateRefreshToken()

        user.refreshToken = refreshToken


        await user.save({ validateBeforeSave: false })
        return { accessToken, refreshToken }
    }
    catch (err) {
        throw new ApiError(500, "Something went wrong while creating tokens")
    }
}

const registerUser  = asyncHandler (async (req,res)=>{
    const {username, password, email, role} = req.body

    //check if a user already exists
    const existingUser = await User.findOne({
        $or :[{username}, {email}]
    })

    if(existingUser) throw new ApiError(409, "User Already Exists", [])

    //create a new entry

    const user = await User.create({
        username, password, email, isEmailVerified : false
    })

    const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken()

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({validateBeforeSave : true})

    await sendEmail({
        email: user?.email,
        subject: "Please verify your mail",
        mailgenContent: emailVerificationMaingenContent(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`
        )
    })

    const createdUser = await User.findById(user._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry")

    if (!createdUser) throw new ApiError(409, "Something went wrong while creating a user",[])

    return res.status(200).json(
         new ApiResponse(200, createdUser, "User Created and Registered" )
    )

})

const loginUser = asyncHandler(async (req,res)=>{
    
    const {username, password, email} = req.body

    if (!email) {
        throw new ApiError(400, "Email is required")
    }

    const user = await User.findOne({email})

    if (!user) {
        throw new ApiError(400, "No such user exists")
    }

    const isPasswordValid = await user.isPasswordCorrect(password)

    if (!isPasswordValid) {
        throw new ApiError(400, "Invalid credentials")
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry ")

    const options = {
        httpOnly: true,
        secure: true
    }

    return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(200, {
                user: loggedInUser,
                accessToken,
                refreshToken
            },
                "User logged in successfully"
            )
        )



})

const logoutUser = asyncHandler(async (req,res)=>{

    //we get user from req.user (from the middleware before this)
    await User.findByIdAndUpdate(req.user_id,
        {
            $set: {
                refreshToken: ""
            }
        }, {
        new: true
    }
    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res.status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(
            new ApiResponse(200, {}, "User logged out successfully")
        )
})

const getCurrentUser = asyncHandler(async (req, res) => {
    return res.status(200)
        .json(
            new ApiResponse(200, req.user, "User fetched successfully")
        )
})

const verifyEmail = asyncHandler(async (req, res) => {
    const { verificationToken } = req.params

    if (!verificationToken) {
        throw new ApiError(400, "Email verification token is missing");
    }

    let hashedToken = crypto.createHash("sha256").update(verificationToken).digest("hex");

    const user = await User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpiry: { $gt: Date.now() }
    })

    if (!user) {
        throw new ApiError(400, "Token is invalid or has expired")
    }

    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined

    user.isEmailVerified = true;
    await user.save({ validateBeforeSave: false })

    return res
        .status(200)
        .json(
            new ApiResponse(200, { isEmailVerified: true }, "Email verified successfully")
        )
})

const resendEmailVerification = asyncHandler(async (req,res)=>{

    const user = await User.findId(req.user?._Id)

    if(!user){
        throw new ApiError(404, "User does not exists")
    }

    if(user.isEmailVerified){
        throw new ApiError(409, "Email is already verified")
    }

    const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken()

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({validateBeforeSave : true})

    await sendEmail({
        email: user?.email,
        subject: "Please verify your mail",
        mailgenContent: emailVerificationMaingenContent(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`
        )
    })

    return res
        .status(200)
        .json(
            new ApiResponse(200, {}, "Mail has been sent to your email ID")
        )
})

//Without a refresh token, the user would have to log in again every 15 minutes.
//Instead, we use the refresh token to silently generate a new access token without requiring the user's password again.
const refreshAccessToken = asyncHandler(async (req,res)=>{
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if(!incomingRefreshToken){
        throw new ApiError(401, "Unauthorized access")
    }

    try{
        const decodedUser = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)

        const user = await User.findById(decodedUser?._id)

        if(!user){
            throw new ApiError(401, "Invalid refresh token");
        }

        if(incomingRefreshToken !== user?.refreshToken){
            throw new ApiError(401, "Refresh token expired");
        }

        const options = {
            httpOnly : true,
            secure : true
        }

        const {accessToken, refreshToken : newRefreshToken} = await generateAccessAndRefreshTokens(user._id);

        user.refreshToken = newRefreshToken;
        await user.save()

        return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", newRefreshToken, options)
        .json(
            new ApiResponse(200, 
                
                {accessToken ,refreshToken : newRefreshToken}
            ,
                "Access token refreshed"
            )
        )

    }

    catch(err){
        throw new ApiError(401, "Invalid refresh token")
    }

})

//just the email to send email to change the password
const forgotPasswordRequest = asyncHandler(async (req,res)=>{
    const {email} = req.body

    const user = await User.findOne({email})

    if(!user){
        throw new ApiError(404, "User does not exists",[])
    }

    const {unhashedToken, hashedToken, tokenExpiry} = user.generateTemporaryToken();

    user.forgotPasswordToken = hashedToken;
    user.forgotPasswordExpiry = tokenExpiry;

    await user.save({validateBeforeSave : false})

    await sendEmail({
        email: user?.email,
        subject: "Reset your password request",
        mailgenContent: forgotPasswordMaingenContent(
            user.username,
            `${process.env.FORGOT_PASWORD_REDIRECT_URL}/${unhashedToken}`
        )
    })

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, {}, "Email to reset your password has been sent"
        )
    )
})

//to change the password from the email sent using the forgotPasswordRequest API (non logged in user)
const resetForgotPassword = asyncHandler(async (req,res)=>{

    const {resetToken} = req.params;
    const {newPassword} = req.body

    let hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex")

    const user = await User.findOne({
        forgotPasswordToken : hashedToken,
        forgotPasswordExpiry : {$gt: Date.now()}
    })

    if(!user){
        throw new ApiError(489, "Token is invalid or expired")
    }

    user.forgotPasswordExpiry = undefined;
    user.forgotPasswordToken = undefined

    //automatically hashed from the method from the userModel file
    user.password = newPassword

    await user.save({validateBeforeSave : false})

    return res
    .status(200)
    .json(
        new ApiResponse(200,{}, "Password reset successfully")
    )
})

//change password for the logged user
const changeCurrentPassword = asyncHandler(async (req,res)=>{

    const {oldPassword, newPassword} = req.body

    const user = await User.findById(req.user?._id)

    const isPasswordValid = await user.isPasswordCorrect(oldPassword)

    if(!isPasswordValid){
        throw new ApiError(400, "Invalid old Password")
    }

    user.password = newPassword

    await user.save({validateBeforeSave : false})

    return res
    .status(200)
    .json(
        new ApiResponse(200, {}, "Password changed seccessfullt")
    )
})
// const currentUser = asyncHandler(async (req,res)=>{})
export {registerUser,loginUser, logoutUser, getCurrentUser,
     verifyEmail, resendEmailVerification, refreshAccessToken, 
     forgotPasswordRequest, resetForgotPassword, changeCurrentPassword}