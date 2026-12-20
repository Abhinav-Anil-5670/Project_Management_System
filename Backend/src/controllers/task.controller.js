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

})

const createTask = asyncHandler(async(req,res)=>{
    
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