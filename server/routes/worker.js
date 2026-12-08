const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Job = require('../models/Job');
const User = require('../models/User');
const Notification = require('../models/Notification');

// 1. Get All Jobs (so Workers can see Open jobs + their Accepted/Pending & Completed jobs)
router.get('/nearby-jobs', async (req, res) => {
  try {
    const jobs = await Job.find()
      .populate('farmerId', 'fullName location creditScore phone')
      .populate('acceptedWorkers.workerId', 'fullName phone location skills rating')
      .sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Worker Accepts Job -> Saves to MongoDB Compass (jobs + notifications)
router.post('/accept-job/:jobId', async (req, res) => {
  try {
    let { workerId, arrivalInfo } = req.body;

    if (!workerId || !mongoose.Types.ObjectId.isValid(workerId)) {
      const fallbackWorker = (await User.findOne({ role: 'WORKER' })) || (await User.findOne());
      if (!fallbackWorker) {
        return res.status(400).json({ message: 'No worker found in database. Please register a worker first.' });
      }
      workerId = fallbackWorker._id;
    }

    const job = await Job.findById(req.params.jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found in MongoDB' });
    }

    const alreadyAccepted = job.acceptedWorkers.some(
      (w) => w.workerId.toString() === workerId.toString()
    );
    if (alreadyAccepted) {
      return res.status(400).json({ message: 'You have already accepted this job.' });
    }

    const comingDetails =
      arrivalInfo || `Coming on ${new Date(job.startDate).toLocaleDateString()} at 8:00 AM`;

    job.acceptedWorkers.push({
      workerId,
      arrivalInfo: comingDetails
    });

    if (job.status === 'OPEN') {
      job.status = 'IN_PROGRESS';
    }

    await job.save();

    const worker = await User.findById(workerId);
    const workerName = worker ? worker.fullName : 'Verified Worker';

    await Notification.create({
      recipientId: job.farmerId,
      jobId: job._id,
      workerName,
      workerPhone: worker?.phone || '9876543210',
      workerLocation: worker?.location || 'Mangaluru',
      workerSkills: worker?.skills?.join(', ') || 'General Farm Work',
      arrivalInfo: comingDetails,
      jobTitle: job.title,
      message: `👷 ${workerName} accepted "${job.title}" (${job.acceptedWorkers.length}/${job.workersNeeded} confirmed).`
    });

    console.log('✅ Job booking & notification saved to MongoDB for:', job.title);
    res.json({ message: 'Job accepted & saved to MongoDB!', job });
  } catch (err) {
    console.error('❌ Error accepting job:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 3. Get Admin Messages / Warnings for Worker
router.get('/messages/:workerId', async (req, res) => {
  try {
    const worker = await User.findById(req.params.workerId).select('adminMessages workerIdCode suspendedUntil suspensionReason');
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    res.json(worker);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;