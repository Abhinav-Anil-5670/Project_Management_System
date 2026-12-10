import { body } from "express-validator";

//Create a Middleware -> Then create a Validation(this file) -> Then create a route (route is connected to the middleware and validation)

const userRegisterValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty().withMessage("Email is required")
            .isEmail().withMessage("Email is invalid"),
        body("username")
            .trim()
            .notEmpty().withMessage("Username is required")
            .isLowercase().withMessage("Username should be in lowercase")
            .isLength({ min: 3 }).withMessage("Username must be atleast 3 characters long"),
        body("password")
            .trim()
            .notEmpty().withMessage("Password is required"),
        body("fullName").optional().trim(),

    ]
}

const userLoginValidator = () => {
    return [
        body("email").optional().isEmail().withMessage("Email is invalid"),
        body("password").notEmpty().withMessage("Password is required")
    ]
}

export { userRegisterValidator, userLoginValidator }    