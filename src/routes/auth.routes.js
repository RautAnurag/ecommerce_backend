import express from 'express';
import authControllers from '../controllers/auth.controllers.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';




const router = express.Router();


router.post("/register", authControllers.registerUser)
router.post("/login", authControllers.loginUser)
router.post("/logout", verifyJWT, authControllers.logoutUser)
router.post("/refresh-access-token", authControllers.refreshAccessToken)
router.post("/password-change", verifyJWT, authControllers.changePassword)

export default router;