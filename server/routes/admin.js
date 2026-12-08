const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Rate = require('../models/Rate');
const Job = require('../models/Job');
const Feedback = require('../models/Feedback');

// 1. Get Complete Admin Overview (All Workers, Pending Workers, Feedbacks, Rates, Jobs)
router.get('/overview', async (req, res) => {
  try {
    const allWorkers = await User.find({ role: 'WORKER' }).select('-password').sort({ createdAt: -1 });
    const pendingWorkers = allWorkers.filter((w) => !w.isApproved);
    const feedbacks = await Feedback.find().sort({ createdAt: -1 });
    const rates = await Rate.find().sort({ category: 1, name: 1 });
    const allJobs = await Job.find()
      .populate('farmerId', 'fullName location creditScore')
      .sort({ createdAt: -1 });

    res.json({ allWorkers, pendingWorkers, feedbacks, rates, allJobs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Approve Registered Worker
router.put('/approve-worker/:workerId', async (req, res) => {
  try {
    const worker = await User.findByIdAndUpdate(
      req.params.workerId,
      {
        $set: { isApproved: true },
        $push: {
          adminMessages: {
            message: '✅ Your KrishiSetu Worker account has been approved by Admin. You can now book farm jobs!',
            type: 'INFO'
          }
        }
      },
      { new: true }
    );
    res.json({ message: 'Worker approved!', worker });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Suspend Worker for 5 Days + Automatically Send Suspension Message
router.put('/suspend-worker/:workerId', async (req, res) => {
  try {
    const reason =
      req.body.reason ||
      'Booked farm work on KrishiSetu but did not show up at the farm.';
    const fiveDaysLater = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const formattedDate = fiveDaysLater.toLocaleDateString();

    const suspensionNotice = `🚫 SUSPENSION NOTICE: Your account (ID: ${
      req.body.workerIdCode || ''
    }) has been suspended for 5 days (until ${formattedDate}) due to farmer complaint: "${reason}"`;

    const worker = await User.findByIdAndUpdate(
      req.params.workerId,
      {
        $set: {
          suspendedUntil: fiveDaysLater,
          suspensionReason: reason
        },
        $push: {
          adminMessages: {
            message: suspensionNotice,
            type: 'SUSPENSION'
          }
        }
      },
      { new: true }
    );

    if (!worker) return res.status(404).json({ message: 'Worker not found' });

    res.json({
      message: `Worker ${worker.fullName} (${worker.workerIdCode}) suspended for 5 days until ${formattedDate}.`,
      worker
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Lift Suspension Early (Unsuspend)
router.put('/unsuspend-worker/:workerId', async (req, res) => {
  try {
    const worker = await User.findByIdAndUpdate(
      req.params.workerId,
      {
        $set: { suspendedUntil: null, suspensionReason: '' },
        $push: {
          adminMessages: {
            message: '✅ Your 5-day suspension has been lifted by Admin. Please maintain attendance on booked jobs.',
            type: 'INFO'
          }
        }
      },
      { new: true }
    );
    res.json({ message: 'Worker suspension lifted!', worker });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Send Direct Message / Warning to Worker
router.post('/send-message/:workerId', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    const worker = await User.findByIdAndUpdate(
      req.params.workerId,
      {
        $push: {
          adminMessages: {
            message: `📩 Message from KrishiSetu Admin: ${message.trim()}`,
            type: 'INFO'
          }
        }
      },
      { new: true }
    );

    if (!worker) return res.status(404).json({ message: 'Worker not found' });

    res.json({ message: `Message sent to ${worker.fullName} (${worker.workerIdCode})!`, worker });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Mark Farmer Feedback as Resolved
router.put('/resolve-feedback/:feedbackId', async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.feedbackId,
      { status: 'RESOLVED' },
      { new: true }
    );
    res.json({ message: 'Feedback marked as resolved.', feedback });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Update Daily Market / Fertilizer Rate
router.put('/update-rate/:rateId', async (req, res) => {
  try {
    const updatedRate = await Rate.findByIdAndUpdate(
      req.params.rateId,
      { price: Number(req.body.price) },
      { new: true }
    );
    res.json({ message: 'Price updated!', rate: updatedRate });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save General Feedback from Feedback.js Page to MongoDB
router.post('/feedback', async (req, res) => {
  try {
    const { userName, userRole, rating, comment } = req.body;
    if (!comment || !comment.trim()) {
      return res.status(400).json({ message: 'Please enter your feedback comment.' });
    }

    const saved = await Feedback.create({
      type: 'GENERAL',
      farmerName: userName || 'User',
      userRole: userRole || 'FARMER',
      rating: Number(rating) || 5,
      reason: comment.trim(),
      status: 'OPEN'
    });

    res.status(201).json({
      message: 'Feedback sent to Admin and saved in MongoDB!',
      feedback: saved
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// Save Feedback OR Worker Complaint from Feedback.jsx Page to MongoDB
router.post('/feedback', async (req, res) => {
  try {
    const {
      type = 'GENERAL',
      userName,
      userRole,
      rating,
      comment,
      workerName,
      workerPhone,
      workerIdCode,
      jobTitle
    } = req.body;

    if (!comment || !comment.trim()) {
      return res.status(400).json({ message: 'Please enter your feedback or complaint details.' });
    }

    if (type === 'NO_SHOW' && (!workerName || !workerPhone || !workerIdCode)) {
      return res.status(400).json({ message: 'Please enter Worker Name, Phone Number, and Worker ID.' });
    }

    const saved = await Feedback.create({
      type: type === 'NO_SHOW' ? 'NO_SHOW' : 'GENERAL',
      farmerName: userName || 'User',
      userRole: userRole || 'FARMER',
      rating: Number(rating) || 5,
      workerName: workerName || '',
      workerPhone: workerPhone || '',
      workerIdCode: (workerIdCode || '').trim().toUpperCase(),
      jobTitle: jobTitle || '',
      reason: comment.trim(),
      status: 'OPEN'
    });

    res.status(201).json({
      message:
        type === 'NO_SHOW'
          ? 'Worker complaint sent to Admin! Admin can now suspend the worker for 5 days.'
          : 'Thank you! Your rating & feedback have been saved for Admin review.',
      feedback: saved
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;