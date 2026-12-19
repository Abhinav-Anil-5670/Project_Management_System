import {asyncHandler} from '../utils/async-handler.js'
import {ApiError} from '../utils/api-error.js'
import {ApiResponse} from '../utils/api-response.js'
import {User} from '../models/user.model.js'
import {Project} from '../models/project.model.js'
import {ProjectMember} from '../models/projectmember.model.js'
import mongoose from 'mongoose'
import { AvailableUserRole, UserRolesEnum } from '../utils/constants.js'

const getProjects = asyncHandler(async (req, res) => {

    const projects = await ProjectMember.aggregate([
        
        // Stage 1: Find all projects the logged-in user belongs to
        {
            $match: {
                user: new mongoose.Types.ObjectId(req.user._id)
            }
        },

        // Stage 2: Fetch the actual project details
        {
            $lookup: {
                from: "projects",
                localField: "project",
                foreignField: "_id",
                as: "project",

                pipeline: [
                    
                    // Find all members belonging to this project
                    {
                        $lookup: {
                            from: "projectmembers",
                            localField: "_id",
                            foreignField: "project",
                            as: "projectmembers"
                        }
                    },

                    // Count the total number of members
                    {
                        $addFields: {
                            members: {
                                $size: "$projectmembers"
                            }
                        }
                    }
                ]
            }
        },

        // Stage 3: Convert the project array into an object
        {
            $unwind: "$project"
        },

        // Stage 4: Select the required fields
        {
            $project: {
                project: {
                    _id: 1,
                    name: 1,
                    description: 1,
                    members: 1,
                    createdAt: 1,
                    createdBy: 1
                },
                role: 1,
                _id: 0
            }
        }
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            projects,
            "Projects fetched successfully"
        )
    );
});

const getProjectsById = asyncHandler(async(req,res)=>{
    const {projectId} = req.params

    const project = await Project.findById(projectId)

    if(!project){
        throw new ApiError(404, "Project not found");
    }

    return res.status(200)
        .json(new ApiResponse(200, project, "Project fetched successfully"))
})

const createProject = asyncHandler(async(req,res)=>{
  
    const {name, description} = req.body;
    const project = await Project.create({
        name, description,
        createdBy: new mongoose.Types.ObjectId(req.user._id)
    })

    await ProjectMember.create(
        {
            user : new mongoose.Types.ObjectId(req.user._id),
            project : new mongoose.Types.ObjectId(project._id),
            role:UserRolesEnum.ADMIN
        }
    )

    return res
    .status(201)
    .json(new ApiResponse(201, project, "Project created Successfully"))

})

const updateProject = asyncHandler(async(req,res)=>{
    const {name, description} = req.body
    const {projectId} = req.params

    const project = await Project.findByIdAndUpdate(
        projectId,
        {
            name, description
        },
        {new : true}
    )

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, project, "Project updated successfully")
        )

})

const deleteProject = asyncHandler(async(req,res)=>{
    
    const {projectId} = req.params

    const project = await Project.findByIdAndDelete(projectId)

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, project, "Project deleted successfully")
        )
})

const addMembersToProject = asyncHandler(async(req,res)=>{
    
    const {projectId} = req.params
    const {email, role} = req.body

    const user = await User.findOne({email})

    if(!user){
        throw new ApiError(404, "User does not exists")
    }

    await ProjectMember.findByIdAndUpdate(
        {
            user:new mongoose.Types.ObjectId(user._id),
            project : new mongoose.Types.ObjectId(projectId)
        },
        {
            user:new mongoose.Types.ObjectId(user._id),
            project : new mongoose.Types.ObjectId(projectId),
            role : role
        },{
            new : true,
            upsert : true
        }
    )

    return res.status(201).json(new ApiResponse(201,{}, "Project member added successfully"))
})

const getProjectMembers = asyncHandler(async(req,res)=>{
    
    const {projectId} = req.params

    if (!mongoose.isValidObjectId(projectId)) {
        throw new ApiError(400, "Invalid project ID")
    }

    const project = await Project.findById(projectId)

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    const projectMembers = await ProjectMember.aggregate(
        [
            {
                $match : {
                    project : new mongoose.Types.ObjectId(projectId)
                },   
            },
            {
                $lookup : {
                    from : "users",
                    localField : "user",
                    foreignField : "_id",
                    as : "user",
                    pipeline : [
                        {
                            $project : {
                                _id : 1,
                                username : 1,
                                fullName : 1,
                                avatar : 1
                            }
                        }
                    ]
                }
            },
            {
                $addFields : {
                    user : {
                        $arrayElemAt: ["$user",0]
                    }
                }
            },
            {
                $project : {
                    project : 1,
                    user : 1,
                    role : 1,
                    createdAt : 1,
                    updatedAt : 1,
                    _id:0
                }
            }
        ]
    )

    return res
        .status(200)
        .json(
            new ApiResponse(200, projectMembers, "Project member fetched")
        )
})

const updateMemberRole = asyncHandler(async(req,res)=>{
    
    const {projectId, userId} = req.params
    const {newRole} = req.body

    if(!AvailableUserRole.includes(newRole)){
        throw new ApiError(400, "Invalid Role")
    }

    let projectMember = await ProjectMember.findOne({
        project : new mongoose.Types.ObjectId(projectId),
        user : new mongoose.Types.ObjectId(userId)
    })

    if (!projectMember) {
    throw new ApiError(404, "Project Member not found")
}

    projectMember =  await ProjectMember.findByIdAndUpdate(
        projectMember._id,
        {
            role : newRole
        },
        {new : true}
    )

    if (!projectMember) {
    throw new ApiError(404, "Project Member not found")
}

    return res
        .status(200)
        .json(new ApiResponse(200, projectMember, "Project member role updated successfully"))
})

const deleteMember = asyncHandler(async (req, res) => {

    const { projectId, userId } = req.params

    const projectMember = await ProjectMember.findOneAndDelete({
        project: new mongoose.Types.ObjectId(projectId),
        user: new mongoose.Types.ObjectId(userId)
    })

    if (!projectMember) {
        throw new ApiError(404, "Project member not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                projectMember,
                "Project member deleted successfully"
            )
        )
})

export {
    getProjects, getProjectsById, createProject, updateProject,
    deleteProject, addMembersToProject, getProjectMembers , updateMemberRole, deleteMember
}