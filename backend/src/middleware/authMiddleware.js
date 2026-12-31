const jwt = require('jsonwebtoken')
const HttpError = require('../utils/HttpError')

const authMiddleware = (req, res, next) =>{
    const authHeader = req.headers.authorization;

    if(!authHeader || !authHeader.startsWith('Bearer ')){
        throw new HttpError(401, 'No token provided');
    }

    const token = authHeader.split(' ')[1];

    try{
        req.userId = jwt.verify(token, process.env.JWT_SECRET).id
    }catch(err){
        throw new HttpError(401, 'Invalid or expired token');
    }
    next()
}

module.exports =  authMiddleware 
