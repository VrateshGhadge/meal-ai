const router = require('express').Router()
const{ registerUser, loginUser } = require('../controllers/authController')
const validate = require('../middleware/validate')
const { signinLimiter, signupLimiter } = require('../middleware/rateLimiters')
const { signupSchema, loginSchema } = require('../validation/authValidator')

router.post('/signup', signupLimiter, validate({ body: signupSchema }), registerUser);
router.post('/signin', signinLimiter, validate({ body: loginSchema }), loginUser);

module.exports = router;
