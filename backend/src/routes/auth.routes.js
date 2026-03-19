/**
 * Auth Routes
 * 
 * Authentication endpoints.
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const authController = require('../controllers/auth.controller');

// @route   POST /api/auth/signup
router.post('/signup', authController.signup);

// @route   POST /api/auth/login
router.post('/login', authController.login);

// @route   GET /api/auth/me
router.get('/me', authenticate, authController.getCurrentUser);

module.exports = router;
