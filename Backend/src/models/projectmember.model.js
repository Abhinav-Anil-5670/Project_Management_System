import mongoose , {Schema} from "mongoose"

import {AAvailableUserRole, UserRolesEnum} from "../utils/constants.js"

const projectMemberSchema = new Schema({
    user : {
        type : Schema.Types.ObjectId,
        ref : "User",
        required : true
    },
    project : {
        type : Schema.Types.ObjectId,
        ref : "Project",
        required : true
    },
    role : {
        type : String,
        enum : AAvailableUserRole,
        default : UserRolesEnum.MEMBER
    }
})

export const ProjectMember = mongoose.model('ProjectMember', projectMemberSchema)