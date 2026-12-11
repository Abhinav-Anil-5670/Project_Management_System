import { loginUser, logoutUser, registerUser, getCurrentUser,
     verifyEmail, resendEmailVerification, refreshAccessToken, 
     forgotPasswordRequest, resetForgotPassword, changeCurrentPassword} from "../controllers/auth.controller.js";
import {Router} from "express"
import { verifyJWT } from "../middlewares/auth.middleware.js";

import { validate } from "../middlewares/validator.middleware.js";
import { userLoginValidator, userRegisterValidator,userChangeCurrentPasswordValidator, 
    userForgotPasswordValidator, userResetForgotPasswordValidator } from "../validators/index.js";

const router  = Router()

//unsecured Routes
router.route('/register').post(userRegisterValidator(), validate, registerUser)
router.route('/login').post(userLoginValidator(), validate,  loginUser)
router.route('/verify-email/:verificationToken').get(verifyEmail)
router.route('/refresh-token').post(refreshAccessToken)
router.route('/forgot-password').post(userForgotPasswordValidator(), validate, forgotPasswordRequest)
router.route('/reset-password/:resetToken').post(userResetForgotPasswordValidator(), validate, resetForgotPassword)


//secured Routes
router.route('/logout').post(verifyJWT, logoutUser)
router.route("/current-user").post(verifyJWT, getCurrentUser)
router.route("/change-password").post(verifyJWT,userChangeCurrentPasswordValidator(), validate, changeCurrentPassword)
router.route('/resend-email-verification').post(verifyJWT, resendEmailVerification)

export default router