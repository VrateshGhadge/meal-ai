const { signupSchema, loginSchema } = require('../validation/authValidator');
const User = require('../models/user');
const jwt = require('jsonwebtoken');

async function registerUser(req, res) {
  try {
    const result = signupSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        msg: "Validation failed",
        error: result.error
      });
    }

    const { username, email, password } = result.data;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ msg: "User already exist" });
    }

    const newUser = new User({ username, email, password });
    await newUser.save();

    const token = jwt.sign(
      { id: newUser._id, email: newUser.email },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const { password: _, ...userWithoutPassword } = newUser.toObject();

    res.status(201).json({
      success: true,
      msg: "User created successfully",
      data: { token, user: userWithoutPassword }
    });

  } catch (err) {
    if (err.code === 11000) {
      const msg = err.keyPattern?.username ? "Username already taken" : "User already exist";
      return res.status(409).json({ msg });
    }

    res.status(500).json({
      msg: "Something went wrong",
      error: err.message
    });
  }
}

async function loginUser(req, res) {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const { password: _, ...userWithoutPassword } = user.toObject();

    res.json({
      success: true,
      message: "Logged in successfully",
      data: { user: userWithoutPassword, token }
    });

  } catch (err) {
    if (err.name === "ZodError") {
      return res.status(400).json({
        msg: "Validation failed",
        errors: err.issues.map(e => e.message)
      });
    }

    res.status(500).json({
      msg: "Something went wrong",
      error: err.message
    });
  }
}

module.exports = {
    registerUser,
    loginUser
};
