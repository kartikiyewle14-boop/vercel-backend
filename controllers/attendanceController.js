const Attendance = require('../models/Attendance');
const Student = require('../models/Student');

const getStartOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const checkIn = async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const today = getStartOfDay(new Date());

    let record = await Attendance.findOne({ student: student._id, date: today });

    if (record && record.checkIn) {
      return res.status(400).json({ message: 'Already checked in today' });
    }

    if (!record) {
      record = await Attendance.create({
        student: student._id,
        date: today,
        checkIn: new Date(),
      });
    } else {
      record.checkIn = new Date();
      await record.save();
    }

    res.status(200).json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const checkOut = async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const today = getStartOfDay(new Date());
    const record = await Attendance.findOne({ student: student._id, date: today });

    if (!record || !record.checkIn) {
      return res.status(400).json({ message: 'Please check in first' });
    }

    if (record.checkOut) {
      return res.status(400).json({ message: 'Already checked out today' });
    }

    record.checkOut = new Date();
    await record.save();

    res.status(200).json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyAttendance = async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const records = await Attendance.find({ student: student._id }).sort({ date: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllAttendance = async (req, res) => {
  try {
    const records = await Attendance.find()
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ date: -1 });

    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getQrCode = (req, res) => {
  if (!process.env.QR_SECRET) {
    return res.status(500).json({ message: 'QR code is not configured on the server' });
  }
  res.status(200).json({ code: process.env.QR_SECRET });
};

const qrScan = async (req, res) => {
  try {
    const { code } = req.body || {};

    if (!process.env.QR_SECRET) {
      return res.status(500).json({ message: 'QR code is not configured on the server' });
    }

    if (!code || code !== process.env.QR_SECRET) {
      return res.status(400).json({ message: 'Invalid QR code' });
    }

    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const today = getStartOfDay(new Date());
    let record = await Attendance.findOne({ student: student._id, date: today });

    if (!record) {
      record = await Attendance.create({
        student: student._id,
        date: today,
        checkIn: new Date(),
      });
      return res.status(200).json({ action: 'checkin', record });
    }

    if (!record.checkIn) {
      record.checkIn = new Date();
      await record.save();
      return res.status(200).json({ action: 'checkin', record });
    }

    if (!record.checkOut) {
      record.checkOut = new Date();
      await record.save();
      return res.status(200).json({ action: 'checkout', record });
    }

    return res.status(400).json({ message: 'You have already checked in and out today' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  checkIn,
  checkOut,
  getMyAttendance,
  getAllAttendance,
  getQrCode,
  qrScan,
};
