import { loginUser, logoutUser, registerUser } from "../controllers/auth.controller.js";
import {Router} from "express"
import { verifyJWT } from "../middlewares/auth.middleware.js";

import { validate } from "../middlewares/validator.middleware.js";
import { userLoginValidator, userRegisterValidator } from "../validators/index.js";

const router  = Router()

router.route('/register').post(userRegisterValidator(), validate, registerUser)
router.route('/login').post(userLoginValidator(), validate,  loginUser)
router.route('/logout').post(verifyJWT, logoutUser)


export default router