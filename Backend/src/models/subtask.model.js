import mongoose , {Schema} from "mongoose"

const subTaskSchema = new Schema({
    title : {
        type : String,
        required : true,
        trim : true
    },
    tasks : {
        type : Schema.Types.ObjectId,
        red : "Task",
        required : true
    },
    isCompleted : {
        type : Boolean,
        default : false
    },
    createdBy : {
        type : Schema.Types.ObjectId,
        ref : "User"
    }
},{timestamps : true})

export const Subtask = mongoose.model("Subtask", subTaskSchema)