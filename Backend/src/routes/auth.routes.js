import { loginUser, logoutUser, registerUser } from "../controllers/auth.controller.js";
import {Router} from "express"

const router  = Router()

router.route('/register').post(registerUser)
router.route('/login').post(loginUser)
router.route('/logout').post(logoutUser)


export default router