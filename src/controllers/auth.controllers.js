import userModel from "../models/user.models.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/AsyncHandler.js";

const generateAccessAndRefreshTokens = async (userId) => {
  try{
      const user = await userModel.findById(userId)
      const accessToken = user.generateAccessToken()
      const refreshToken = user.generateRefreshToken()

      user.refreshToken = refreshToken
      await user.save({validateBeforeSave: false})

      return { accessToken, refreshToken }

  } catch(err){
      throw new ApiError(500, "Something went wrong while generating refresh and access token")
  }
}

// REGISTER USER
const registerUser =  asyncHandler(async (req, res) => {
    const { fullName, email, password, role } = req.body;

    // if(
    //   [fullName, email, password].some(field => field?.trim() === "")  
    // ){
    //   throw new ApiError(400, "All fields are required");
    // }


    if(!fullName?.firstName || !fullName?.lastName){
        throw new ApiError(400, "First and last name are required")
    }

    if (!email) throw new ApiError(400, "Email is required");
    if (!password) throw new ApiError(400, "Password is required");

    const existingUser = await userModel.findOne({ email });
    if (existingUser) throw new ApiError(409, "Email already registered");


    const newUser = await userModel.create({
        fullName: {
          firstName: fullName.firstName,
          lastName: fullName.lastName,
        },
        email,
        password,
        role, 
    });

    const createdUser = await userModel.findById(newUser._id).select("-password -refreshToken")

    if (!createdUser) throw new ApiError(500, "Something went wrong while registering user");

    return res
    .status(201)
    .json(new ApiResponse(200, createdUser, "User registered successfully"));
});

// LOGIN USER
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) throw new ApiError(400, "Email and password are required");

  const user = await userModel.findOne({ email });
  if (!user) throw new ApiError(404, "User does not exist");


  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) throw new ApiError(401, "Invalid user credentials");

  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);

  const loggedInUser = await userModel.findById(user._id).select("-password -refreshToken");

  const options = {
      httpOnly: true,
      secure:true
  }

  return res
  .status(200)
  .cookie("accessToken", accessToken, options)
  .cookie("refreshToken", refreshToken, options)
  .json(new ApiResponse(200, { user: loggedInUser, accessToken, refreshToken }, "Login successful"));

});

// LOGOUT USER
const logoutUser = asyncHandler(async(req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1 // this removes the field from document
            }
        },
        {
            new: true
        }
    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged Out"))
})

// RefreshAccesstoken`

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if (!incomingRefreshToken) {
        throw new ApiError(401, "unauthorized request")
    }

    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        )
    
        const user = await userModel.findById(decodedToken?._id)
    
        if (!user) {
            throw new ApiError(401, "Invalid refresh token")
        }
    
        if (incomingRefreshToken !== user?.refreshToken) {
            throw new ApiError(401, "Refresh token is expired or used")
            
        }
    
        const options = {
            httpOnly: true,
            secure: true
        }
    
        const {accessToken, newRefreshToken} = await generateAccessAndRefreshTokens(user._id)
    
        return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", newRefreshToken, options)
        .json(
            new ApiResponse(
                200, 
                {accessToken, refreshToken: newRefreshToken},
                "Access token refreshed"
            )
        )
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh token")
    }

})

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
    .status(200)
    .json(200, req.user, "current user fetched successfully")
})


const changePassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    throw new ApiError(400, "Old and new password required");
  }

  const user = await userModel.findById(req.user._id);
  if (!user) throw new ApiError(404, "User not found");

  const isValid = await user.isPasswordCorrect(oldPassword);
  if (!isValid) throw new ApiError(401, "Old password incorrect");

  user.password = newPassword; // auto-hashed in pre("save")
  user.refreshToken = null;    // logout everywhere
  await user.save();

  return res.status(200).json(new ApiResponse(200, {}, "Password updated"));
});


export default {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changePassword,
};
