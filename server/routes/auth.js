const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const ADMIN_EMAIL = 'admin@krishisetu.com';

// Helper: Generate unique Worker ID like KSW-4821
const generateUniqueWorkerId = async () => {
  let code;
  let exists = true;
  while (exists) {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    code = `KSW-${randomNum}`;
    exists = await User.findOne({ workerIdCode: code });
  }
  return code;
};

// 1. Register User (Farmer / Worker ONLY — Admin registration blocked)
router.post('/register', async (req, res) => {
  try {
    const { fullName, email, password, phone, role, location, skills } = req.body;

    const cleanName = (fullName || '').trim().replace(/\s+/g, ' ');
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPhone = (phone || '').trim();
    const cleanLocation = (location || 'Mangaluru').trim().replace(/\s+/g, ' ');
    const normalizedRole = (role || 'FARMER').toUpperCase();

    // Prevent anyone from registering an Admin account
    if (normalizedRole === 'ADMIN' || cleanEmail === ADMIN_EMAIL || cleanEmail.endsWith('@krishisetu.com')) {
      return res.status(403).json({
        message: 'Admin accounts cannot be created through registration.'
      });
    }

    // Strict Validation Rules
    if (!/^[A-Za-z\s]{3,50}$/.test(cleanName)) {
      return res.status(400).json({
        message: 'Full Name must contain only letters and spaces (3 to 50 characters).'
      });
    }

    if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(cleanEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid @gmail.com email address.'
      });
    }

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.'
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters long.'
      });
    }

    if (!/^[A-Za-z\s,.-]{2,50}$/.test(cleanLocation)) {
      return res.status(400).json({
        message: 'Please enter a valid Village or City name.'
      });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ message: 'This Gmail address is already registered.' });
    }

    // Format Full Name and Location into Title Case
    const formattedName = cleanName.replace(/\b\w/g, (char) => char.toUpperCase());
    const formattedLocation = cleanLocation.replace(/\b\w/g, (char) => char.toUpperCase());

    const hashedPassword = await bcrypt.hash(password, 10);

    let workerIdCode = undefined;
    if (normalizedRole === 'WORKER') {
      workerIdCode = await generateUniqueWorkerId();
    }

    const skillsArray =
      typeof skills === 'string'
        ? skills.split(',').map((s) => s.trim()).filter(Boolean)
        : Array.isArray(skills)
        ? skills
        : [];

    const newUser = await User.create({
      fullName: formattedName,
      email: cleanEmail,
      password: hashedPassword,
      phone: cleanPhone,
      role: normalizedRole,
      location: formattedLocation,
      skills: skillsArray,
      workerIdCode,
      isApproved: normalizedRole !== 'WORKER'
    });

    const msg =
      normalizedRole === 'WORKER'
        ? `Worker Registered! Your Unique Worker ID is: ${workerIdCode}. Save this ID! Please wait for Admin approval before logging in.`
        : `Registration successful for ${formattedName}! You can now log in.`;

    res.status(201).json({
      message: msg,
      workerIdCode,
      user: {
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        location: newUser.location,
        role: newUser.role,
        workerIdCode: newUser.workerIdCode
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. Login User (Exclusive Admin Email + Gmail Validation for Users)
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();
    const requestedRole = role ? role.toUpperCase() : null;

    // Allow admin@krishisetu.com for Admin; require @gmail.com for everyone else
    const isAdminEmail = cleanEmail === ADMIN_EMAIL;
    const isValidGmail = /^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(cleanEmail);

    if (!isAdminEmail && !isValidGmail) {
      return res.status(400).json({
        message: 'Please enter a valid @gmail.com email address (or official Admin ID).'
      });
    }

    // Block anyone else from attempting to log in as ADMIN
    if (requestedRole === 'ADMIN' && !isAdminEmail) {
      return res.status(403).json({
        message: 'Access denied. Only the official Admin ID can log into the Admin portal.'
      });
    }

    let user = await User.findOne({ email: cleanEmail });

    // Auto-create the official Admin account on first login if not in MongoDB yet
    if (!user && isAdminEmail && password === 'admin123') {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      user = await User.create({
        fullName: 'KrishiSetu Admin',
        email: ADMIN_EMAIL,
        password: hashedPassword,
        phone: '9999999999',
        role: 'ADMIN',
        location: 'Mangaluru',
        isApproved: true
      });
    }

    if (!user) {
      return res.status(404).json({ message: 'Email address is not registered. Please register first.' });
    }

    // Extra safeguard: ensure only admin@krishisetu.com can ever use an ADMIN account
    if (user.role === 'ADMIN' && user.email !== ADMIN_EMAIL) {
      return res.status(403).json({ message: 'Unauthorized Admin account.' });
    }

    if (requestedRole && user.role !== requestedRole) {
      return res.status(403).json({ message: `This email is registered as ${user.role}, not ${requestedRole}.` });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid password.' });
    }

    // Check Worker Approval
    if (user.role === 'WORKER' && !user.isApproved) {
      return res.status(403).json({
        message: `Your Worker account (ID: ${user.workerIdCode || 'Pending'}) is waiting for Admin approval.`
      });
    }

    // Check 5-Day Suspension
    if (user.role === 'WORKER' && user.suspendedUntil && new Date(user.suspendedUntil) > new Date()) {
      const unlockDate = new Date(user.suspendedUntil).toLocaleString();
      return res.status(403).json({
        message: `🚫 ACCOUNT SUSPENDED until ${unlockDate}. Reason: ${user.suspensionReason || 'No-show on booked farm work.'}`
      });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, 'krishisetu_secret_key', {
      expiresIn: '7d'
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        location: user.location,
        skills: user.skills,
        workerIdCode: user.workerIdCode,
        creditScore: user.creditScore,
        totalEarnings: user.totalEarnings,
        adminMessages: user.adminMessages || []
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;