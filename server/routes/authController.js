exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const cleanUser = username.trim().toLowerCase();

    const user = await User.findOne({ username: cleanUser });
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    // Restrict ADMIN role strictly to admin@krishisetu
    if (user.role === 'ADMIN' && user.username !== 'admin@krishisetu') {
      return res.status(403).json({ message: 'Unauthorized admin account' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { username: user.username, role: user.role, name: user.name },
      process.env.JWT_SECRET || 'krishisetu_super_secret_jwt_key_2026',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: { name: user.name, phone: user.phone, username: user.username, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error during login' });
  }
};