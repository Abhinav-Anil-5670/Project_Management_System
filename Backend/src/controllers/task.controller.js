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


const getTask = asyncHandler(async (req, res) => {
    const { projectId } = req.params

    const project = await Project.findById(projectId)

    if (!project) {
        throw new ApiError(404, "Project not found")
    }

    const tasks = await Task.find({
        project: new mongoose.Types.ObjectId(projectId)
    }).populate("assignedTo", "avatar username fullName")

    return res
        .status(200)
        .json(
            new ApiResponse(200, tasks, "Tasks fetched successfully")
        )
})

const createTask = asyncHandler(async (req, res) => {
    const { title, description, assignedTo, status } = req.body
    const { projectId } = req.params

    const project = await Project.findById(projectId)

    if (!project) {
        throw new ApiError(404, "Project not found")
    }

    if (assignedTo) {
        const projectMember = await ProjectMember.findOne({
            project: projectId,
            user: assignedTo
        })

        if (!projectMember) {
            throw new ApiError(400, "Assigned user is not a project member")
        }
    }

    const files = req.files || []

    const attachments = files.map((file) => {
        return {
            url: `${process.env.SERVER_URL}/images/${encodeURIComponent(file.filename)}`,
            mimetype: file.mimetype,
            size: file.size
        }
    })

    const task = await Task.create({
        title,
        description,
        project: new mongoose.Types.ObjectId(projectId),
        assignedTo: assignedTo
            ? new mongoose.Types.ObjectId(assignedTo)
            : undefined,
        status,
        assignedBy: new mongoose.Types.ObjectId(req.user._id),
        attachments
    })

    return res
        .status(201)
        .json(
            new ApiResponse(201, task, "Task created successfully")
        )
})

const getTaskById = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params

    const task = await Task.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(taskId),
                project: new mongoose.Types.ObjectId(projectId)
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "assignedTo",
                foreignField: "_id",
                as: "assignedTo",
                pipeline: [
                    {
                        $project: {
                            _id: 1,
                            username: 1,
                            fullName: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        {
            $lookup: {
                from: "subtasks",
                localField: "_id",
                foreignField: "tasks",
                as: "subtasks",
                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "createdBy",
                            foreignField: "_id",
                            as: "createdBy",
                            pipeline: [
                                {
                                    $project: {
                                        _id: 1,
                                        username: 1,
                                        fullName: 1,
                                        avatar: 1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            createdBy: {
                                $arrayElemAt: ["$createdBy", 0]
                            }
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                assignedTo: {
                    $arrayElemAt: ["$assignedTo", 0]
                }
            }
        }
    ])

    if (!task || task.length === 0) {
        throw new ApiError(404, "Task not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, task[0], "Task fetched successfully")
        )
})

const updateTask = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params
    const { title, description, assignedTo, status } = req.body

    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    })

    if (!task) {
        throw new ApiError(404, "Task not found")
    }

    if (assignedTo !== undefined) {
        if (assignedTo !== null) {
            const projectMember = await ProjectMember.findOne({
                project: projectId,
                user: assignedTo
            })

            if (!projectMember) {
                throw new ApiError(400, "Assigned user is not a project member")
            }
        }

        task.assignedTo = assignedTo
        task.assignedBy = req.user._id
    }

    if (title !== undefined) {
        task.title = title
    }

    if (description !== undefined) {
        task.description = description
    }

    if (status !== undefined) {
        task.status = status
    }

    const files = req.files || []

    const attachments = files.map((file) => {
        return {
            url: `${process.env.SERVER_URL}/images/${encodeURIComponent(file.filename)}`,
            mimetype: file.mimetype,
            size: file.size
        }
    })

    task.attachments.push(...attachments)

    await task.save()

    return res
        .status(200)
        .json(
            new ApiResponse(200, task, "Task updated successfully")
        )
})

const deleteTask = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params

    const task = await Task.findOneAndDelete({
        _id: taskId,
        project: projectId
    })

    if (!task) {
        throw new ApiError(404, "Task not found")
    }

    await Subtask.deleteMany({
        tasks: task._id
    })

    return res
        .status(200)
        .json(
            new ApiResponse(200, task, "Task deleted successfully")
        )
})

const createSubTask = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params
    const { title } = req.body

    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    })

    if (!task) {
        throw new ApiError(404, "Task not found")
    }

    const subtask = await Subtask.create({
        title,
        tasks: task._id,
        createdBy: req.user._id
    })

    return res
        .status(201)
        .json(
            new ApiResponse(201, subtask, "Subtask created successfully")
        )
})

const updateSubTask = asyncHandler(async (req, res) => {
    const { projectId, taskId, subtaskId } = req.params
    const { title, isCompleted } = req.body

    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    })

    if (!task) {
        throw new ApiError(404, "Task not found")
    }

    const subtask = await Subtask.findOne({
        _id: subtaskId,
        tasks: taskId
    })

    if (!subtask) {
        throw new ApiError(404, "Subtask not found")
    }

    if (title !== undefined) {
        subtask.title = title
    }

    if (isCompleted !== undefined) {
        subtask.isCompleted = isCompleted
    }

    await subtask.save()

    return res
        .status(200)
        .json(
            new ApiResponse(200, subtask, "Subtask updated successfully")
        )
})

const deleteSubTask = asyncHandler(async (req, res) => {
    const { projectId, taskId, subtaskId } = req.params

    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    })

    if (!task) {
        throw new ApiError(404, "Task not found")
    }

    const subtask = await Subtask.findOneAndDelete({
        _id: subtaskId,
        tasks: taskId
    })

    if (!subtask) {
        throw new ApiError(404, "Subtask not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, subtask, "Subtask deleted successfully")
        )
})

export {
    getTask,createTask,getTaskById,updateTask,deleteTask,createSubTask ,updateSubTask,deleteSubTask
}