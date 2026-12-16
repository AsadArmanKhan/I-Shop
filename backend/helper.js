var jwt = require('jsonwebtoken');
const path = require('path');

function createUniqueImageName(Image) {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 10000)
    return `${random}_${timestamp}_${Image}`;
}

// Upload paths must not depend on the process working directory (Railway/Render
// start the app from the repo root, not from backend/).
const publicPath = (...segments) => path.join(__dirname, 'public', ...segments);

const generateToken = (token) => jwt.sign(token, process.env.SECRET_KEY);
const verifyToken = (token) => jwt.verify(token, process.env.SECRET_KEY);
module.exports = { createUniqueImageName, publicPath, generateToken, verifyToken };