import { User } from "../models/user.model.js";
import {ProjectMember} from "../models/projectmember.model.js"
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import jwt from "jsonwebtoken"
import mongoose from "mongoose";

//An access token has to sent with every request from client to server, to verify which user requesting the data
export const verifyJWT = asyncHandler(async (req, res, next) => {

    const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "")

    if (!token) {
        throw new ApiError(401, "Unauthorized Error")
    }

    try {
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)

        //decoded token will have the data that we passed to created to create the access token (in userModel)
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry ")
        if (!user) {
            throw new ApiError(401, "Invalid Access Token")
        }

        req.user = user
        next()
    }
    catch (err) {
        throw new ApiError(401, "Invalid Access Token")
    }
})

export const validateProjectPermission = (roles = []) =>{
    return asyncHandler(async(req,res,next) =>{
        const {projectId} = req.params;

        if(!projectId){
            throw new ApiError(400, "Project ID is missing")
        }

        const project =  await ProjectMember.findOne({
            project : new mongoose.Types.ObjectId(projectId),
            user : new mongoose.Types.ObjectId(req.user._id)
        })

        if(!project){
            throw new ApiError(400, "Project is missing")
        }

        const givenRole = project?.role

        req.user.role = givenRole

        if(!roles.includes(givenRole)){
            throw new ApiError(403, "You cannot perform this action")
        }

        next()
    })
}