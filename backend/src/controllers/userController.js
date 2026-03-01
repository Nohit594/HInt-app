import User from "../models/User.js";

// GET /api/users/me — returns current user with role
export async function getMe(req, res) {
    try {
        res.status(200).json({ user: req.user });
    } catch (error) {
        console.log("Error in getMe controller:", error.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
}

// PATCH /api/users/role — updates the current user's role
export async function updateUserRole(req, res) {
    try {
        const { role } = req.body;
        const userId = req.user._id;

        if (!role || !["interviewer", "interviewee"].includes(role)) {
            return res.status(400).json({ message: "Role must be 'interviewer' or 'interviewee'" });
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { role },
            { new: true }
        );

        res.status(200).json({ user: updatedUser });
    } catch (error) {
        console.log("Error in updateUserRole controller:", error.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
}
