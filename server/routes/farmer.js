const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Job = require('../models/Job');
const Rate = require('../models/Rate');
const User = require('../models/User');
const Feedback = require('../models/Feedback');
const Notification = require('../models/Notification');

// 1. Get Mangaluru Product Rates, Fertilizers & Smart Suggestion
router.get('/dashboard-info', async (req, res) => {
  try {
    const crops = await Rate.find({ category: 'CROP' }).sort({ createdAt: 1 });
    const fertilizers = await Rate.find({ category: 'FERTILIZER' }).sort({ createdAt: 1 });

    const suggestion =
      'Clear post-monsoon coastal weather in Mangaluru is ideal right now for harvesting ripe Arecanut & Black Pepper spikes, sun-drying, and applying organic neem cake around palm basins.';

    res.json({ crops, fertilizers, suggestion });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Create / Post a New Job (Always saves to MongoDB Compass -> krishisetu -> jobs)
router.post('/post-job', async (req, res) => {
  try {
    let { farmerId, title, cropType, workersNeeded, dailyWage, startDate, durationDays, locationName, notes } = req.body;

    // Ensure farmerId is a valid MongoDB ObjectId
    if (!farmerId || !mongoose.Types.ObjectId.isValid(farmerId)) {
      const fallbackUser = (await User.findOne({ role: 'FARMER' })) || (await User.findOne());
      if (!fallbackUser) {
        return res.status(400).json({ message: 'No farmer account found in database. Please register a farmer first.' });
      }
      farmerId = fallbackUser._id;
    }

    const newJob = await Job.create({
      farmerId,
      title,
      cropType,
      workersNeeded: Number(workersNeeded),
      dailyWage: Number(dailyWage),
      startDate,
      durationDays: Number(durationDays) || 1,
      locationName,
      notes
    });

    console.log('✅ New Job saved to MongoDB:', newJob.title);
    res.status(201).json({ message: 'Job posted and saved to MongoDB!', job: newJob });
  } catch (err) {
    console.error('❌ Error saving job:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 3. Get Farmer's Posted & Completed Jobs
router.get('/my-jobs/:farmerId', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.farmerId)) {
      return res.json([]);
    }
    const jobs = await Job.find({ farmerId: req.params.farmerId })
      .populate('acceptedWorkers.workerId', 'fullName phone location skills rating')
      .sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Mark Job Completed -> Updates Farmer Credit Score (+10 pts per worker) & Worker Earnings
router.put('/complete-job/:jobId', async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.status === 'COMPLETED') return res.json({ message: 'Already completed', job });

    const workersGivenWork =
      job.acceptedWorkers && job.acceptedWorkers.length > 0
        ? job.acceptedWorkers.length
        : Number(job.workersNeeded) || 1;

    const multiDayBonus = Number(job.durationDays) > 1 ? 5 : 0;
    const earnedPoints = workersGivenWork * 10 + multiDayBonus;

    job.status = 'COMPLETED';
    job.creditsEarned = earnedPoints;
    await job.save();

    // Update Farmer Credit Score & Workers Employed Count
    const updatedFarmer = await User.findByIdAndUpdate(
      job.farmerId,
      {
        $inc: {
          creditScore: earnedPoints,
          workersEmployed: workersGivenWork
        }
      },
      { new: true }
    );

    // Credit earnings to each accepted worker
    const payPerWorker = job.dailyWage * job.durationDays;
    for (const entry of job.acceptedWorkers) {
      await User.findByIdAndUpdate(entry.workerId, {
        $inc: { totalEarnings: payPerWorker }
      });
    }

    res.json({
      message: 'Job completed and Credit Score updated!',
      job,
      earnedPoints,
      newCreditScore: updatedFarmer?.creditScore
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. KrishiMitra AI Chatbot Endpoint
router.post('/chatbot', async (req, res) => {
  const q = (req.body.message || '').toLowerCase();
  let reply = 'Namaste! Ask me about Arecanut, Black Pepper, fertilizer dosage, soil pH, or hiring workers on KrishiSetu.';

  if (q.includes('arecanut') || q.includes('supari')) {
    reply = '🌴 Arecanut Care: Apply 100g N, 40g P2O5, and 140g K2O per palm annually in 2 split doses. Spray 1% Bordeaux mixture before monsoon to prevent Koleroga.';
  } else if (q.includes('pepper')) {
    reply = '🌿 Black Pepper Care: Harvest spikes when 1–2 berries turn red. Apply organic neem cake + Trichoderma around the root zone.';
  } else if (q.includes('fertilizer') || q.includes('urea') || q.includes('dap')) {
    reply = '🧪 Fertilizer Tip: Apply Urea or DAP in moist soil 30–45 cm away from the trunk. For acidic Dakshina Kannada soils (pH < 5.5), apply Agricultural Lime 2 weeks prior.';
  }

  res.json({ reply });
});

// 6. Get Acceptance Notifications for the Logged-In Farmer
router.get('/notifications/:farmerId', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.farmerId)) {
      return res.json([]);
    }
    const notifications = await Notification.find({ recipientId: req.params.farmerId })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Mark Farmer's Notifications as Read
router.put('/notifications/mark-read/:farmerId', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.farmerId)) {
      return res.json({ message: 'Skipped invalid ID' });
    }
    await Notification.updateMany(
      { recipientId: req.params.farmerId, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ message: 'Notifications marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Live 24/7 Weather Details via Google Cloud Weather API
router.get('/weather', async (req, res) => {
  try {
    const location = (req.query.location || 'Mangaluru').toLowerCase();

    // Coastal Karnataka & Malnad farm coordinates lookup
    const coordsMap = {
      mangaluru: { lat: 12.9141, lng: 74.8560 },
      puttur: { lat: 12.7687, lng: 75.2071 },
      sullia: { lat: 12.5644, lng: 75.3871 },
      bantwal: { lat: 12.8913, lng: 75.0345 },
      belthangady: { lat: 12.9882, lng: 75.2747 },
      udupi: { lat: 13.3409, lng: 74.7421 },
      shivamogga: { lat: 13.9299, lng: 75.5681 },
      chikkamagaluru: { lat: 13.3161, lng: 75.7720 }
    };

    const { lat, lng } = coordsMap[location] || coordsMap.mangaluru;
    const apiKey = process.env.GOOGLE_WEATHER_API_KEY || 'YOUR_GOOGLE_CLOUD_API_KEY';

    const url = `https://weather.googleapis.com/v1/currentConditions:lookup?key=${apiKey}&location.latitude=${lat}&location.longitude=${lng}&unitsSystem=METRIC`;
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Google Weather API error' });
    }

    // Map UV Index number to label
    const uvVal = data.uvIndex ?? 0;
    const uvLabel =
      uvVal >= 8 ? 'Very High' :
      uvVal >= 6 ? 'High' :
      uvVal >= 3 ? 'Moderate' : 'Low';

    res.json({
      temp: Math.round(data.temperature?.degrees ?? 30),
      condition: data.weatherCondition?.description?.text || 'Clear',
      iconUri: data.weatherCondition?.iconBaseUri ? `${data.weatherCondition.iconBaseUri}.png` : '',
      humidity: data.relativeHumidity ?? 70,
      rainChance: `${data.precipitation?.probability?.percent ?? 0}%`,
      wind: `${Math.round(data.wind?.speed?.value ?? 12)} km/h`,
      uv: uvLabel,
      updatedAt: data.currentTime || new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Farmer Reports No-Show / Incomplete Work to Admin
router.post('/report-worker', async (req, res) => {
  try {
    const { farmerId, farmerName, workerName, workerPhone, workerIdCode, jobTitle, reason } = req.body;

    if (!workerName || !workerPhone || !workerIdCode || !reason) {
      return res.status(400).json({ message: 'Please provide Worker Name, Phone Number, Worker ID, and Reason.' });
    }

    const report = await Feedback.create({
      type: 'NO_SHOW', // <-- Ensures it is flagged as a Worker Complaint, NOT a 5-star rating
      farmerId: mongoose.Types.ObjectId.isValid(farmerId) ? farmerId : undefined,
      farmerName: farmerName || 'Farmer',
      userRole: 'FARMER',
      workerName,
      workerPhone,
      workerIdCode: workerIdCode.trim().toUpperCase(),
      jobTitle: jobTitle || '',
      reason,
      status: 'OPEN'
    });

    res.status(201).json({
      message: 'Worker complaint sent to Admin! Admin will verify the Worker ID and take action.',
      report
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 10. KrishiMitra AI Chatbot powered by Google Gemini + Google Search Grounding
router.post('/chatbot', async (req, res) => {
  try {
    const { message, location = 'Mangaluru', history = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ reply: 'Please ask a question about crops, soil, weather, or workers.' });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY || 'YOUR_GEMINI_API_KEY'
    });

    // Format recent chat messages so the AI remembers the conversation
    const conversationContext = history
      .slice(-6)
      .map((m) => `${m.sender === 'user' ? 'Farmer' : 'KrishiMitra'}: ${m.text}`)
      .join('\n');

    const prompt = `
You are KrishiMitra AI, an expert agricultural advisor for Indian farmers on the KrishiSetu platform.
Farmer's Location: ${location}, Karnataka, India.

Guidelines:
- Give practical, accurate, step-by-step farming advice tailored to ${location} (e.g., Arecanut, Black Pepper, Coconut, Paddy, Banana, Cocoa, soil health, pests like Koleroga/quick wilt, fertilizer NPK dosages, and Karnataka government schemes).
- If the farmer writes in Kannada or Hindi, reply in that same language. Otherwise reply in clear, friendly English.
- Keep answers concise (3–5 short bullet points or 2 short paragraphs) so they are easy to read in a mobile/web chat box.
- If asked how to hire workers on KrishiSetu, tell them to click the green "+" button on their Farmer Dashboard to post a job.

Recent Conversation:
${conversationContext}

Farmer's New Question: ${message}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }] // Enables live Google Search information
      }
    });

    res.json({
      reply: response.text || 'I could not generate a response right now. Please try asking again.'
    });
  } catch (err) {
    console.error('Gemini Chatbot Error:', err.message);
    res.status(500).json({
      error: err.message,
      reply: '⚠️ Unable to reach Google Gemini right now. Please verify your GEMINI_API_KEY on the server.'
    });
  }
});
module.exports = router;