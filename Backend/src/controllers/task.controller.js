import {asyncHandler} from '../utils/async-handler.js'
import {ApiError} from '../utils/api-error.js'
import {ApiResponse} from '../utils/api-response.js'
import {User} from '../models/user.model.js'
import {Task} from '../models/task.model.js'
import {Subtask} from '../models/subtask.model.js'
import {Project} from '../models/project.model.js'
import {ProjectMember} from '../models/projectmember.model.js'
import mongoose from 'mongoose'
import { AvailableUserRole, UserRolesEnum } from '../utils/constants.js'


const getTask = asyncHandler(async(req,res)=>{
    const {projectId} = req.params

    const project = await Project.findById(projectId)

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    const tasks =  await Task.find({
        project :  new mongoose.Types.ObjectId(projectId)
    }).populate("assignedTo", "avatar username fullName")

    return res
        .status(201)
        .json(new ApiResponse(200), tasks, "Task Fetched")
})

const createTask = asyncHandler(async(req,res)=>{
    const {title, description, assignedTo, status} = req.body
    const {projectId} = req.params

    const project = await Project.findById(projectId)

    if(!project){
        throw new ApiError(404, "Project not found")
    }

    const files = req.files || []

    const attachments =  files.map((file)=>{
        return {
            url : `${process.env.SERVER_URL}/images/${file.originalname}`,
            mimetype : file.mimetype,
            size : file.size
        }
    })

    const task = await Task.create({
        title, description, 
        project : new mongoose.Types.ObjectId(projectId),
        assignedTo : assignedTo ? new mongoose.Types.ObjectId(assignedTo) : undefined,
        status,
        assignedBy : new mongoose.Types.ObjectId(req.user._id),
        attachments
    })

    return res
        .status(201)
        .json(new ApiResponse(200), task, "Task Created")
})

const getTaskById = asyncHandler(async(req,res)=>{
    
})

const updateTask = asyncHandler(async(req,res)=>{
    
})

const deleteTask = asyncHandler(async(req,res)=>{
    
})

const createSubTask = asyncHandler(async(req,res)=>{
    
})

const updateubTask = asyncHandler(async(req,res)=>{
    
})

const deleteSubTask = asyncHandler(async(req,res)=>{
    
})

export {
    getTask,createTask,getTaskById,updateTask,deleteTask,createSubTask ,updateubTask,deleteSubTask
}