const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Rate = require('./models/Rate');

const connectDB = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/krishisetu');
    console.log('✅ Connected to MongoDB Compass (Database: krishisetu)');

    // Remove any old invalid/plain admin records
    await User.deleteMany({ email: { $in: ['admin', 'admin@gmail.com'] } });

    // Ensure Official Admin exists with valid schema fields (fullName & email)
    const adminEmail = 'admin@krishisetu.com';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        fullName: 'KrishiSetu Admin',
        email: adminEmail,
        password: hashedPassword,
        phone: '9999999999',
        role: 'ADMIN',
        location: 'Mangaluru',
        isApproved: true
      });
    }
    console.log('✅ Official Admin Verified (admin@krishisetu.com)');

    // Seed Initial Mangaluru Agri Product & Fertilizer Rates if empty
    const rateCount = await Rate.countDocuments();
    if (rateCount === 0) {
      await Rate.insertMany([
        { category: 'CROP', name: 'Arecanut (Double Chole)', details: 'Mangaluru CAMPCO', price: 54000, unit: 'Quintal' },
        { category: 'CROP', name: 'Arecanut (Chole / Old)', details: 'Mangaluru CAMPCO', price: 46500, unit: 'Quintal' },
        { category: 'CROP', name: 'Arecanut (New Variety)', details: 'Mangaluru APMC', price: 31500, unit: 'Quintal' },
        { category: 'CROP', name: 'Black Pepper (Malabar)', details: 'Mangaluru Spice Mandi', price: 64500, unit: 'Quintal' },
        { category: 'CROP', name: 'Dry Cocoa Beans', details: 'Mangaluru CAMPCO', price: 43500, unit: 'Quintal' },
        { category: 'CROP', name: 'Coconut (Mature)', details: 'Mangaluru APMC', price: 34, unit: 'Piece' },
        { category: 'FERTILIZER', name: 'Neem Coated Urea', details: '45kg Bag | NPK 46:0:0', price: 266, unit: 'Bag' },
        { category: 'FERTILIZER', name: 'DAP (Di-Ammonium Phosphate)', details: '50kg Bag | NPK 18:46:0', price: 1350, unit: 'Bag' },
        { category: 'FERTILIZER', name: 'MOP (Muriate of Potash)', details: '50kg Bag | 60% K2O', price: 1650, unit: 'Bag' },
        { category: 'FERTILIZER', name: 'NPK 19:19:19 Complex', details: '50kg Bag | Balanced NPK', price: 1480, unit: 'Bag' },
        { category: 'FERTILIZER', name: 'Organic Neem Cake', details: '40kg Bag | Soil Conditioner', price: 850, unit: 'Bag' }
      ]);
      console.log('📈 Initial Mangaluru Market & Fertilizer Rates seeded');
    }
  } catch (err) {
    console.error('❌ MongoDB Connection Error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;