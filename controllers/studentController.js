const Student = require('../models/Student');
const Room = require('../models/Room');

const createProfile = async (req, res) => {
  try {
    const { phone, course } = req.body || {};

    const existingProfile = await Student.findOne({ user: req.user._id });
    if (existingProfile) {
      return res.status(400).json({ message: 'Profile already exists' });
    }

    const student = await Student.create({
      user: req.user._id,
      phone,
      course,
    });

    res.status(201).json(student);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Profile already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

const getMyProfile = async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.user._id })
      .populate('user', 'name email')
      .populate('room', 'roomNumber type monthlyFee status');

    if (!student) {
      return res.status(404).json({ message: 'Profile not found. Please create one.' });
    }

    res.status(200).json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllStudents = async (req, res) => {
  try {
    const students = await Student.find()
      .populate('user', 'name email')
      .populate('room', 'roomNumber type');

    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const allocateRoom = async (req, res) => {
  try {
    const { roomId } = req.body || {};

    if (!roomId) {
      return res.status(400).json({ message: 'Room ID is required' });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (student.room) {
      return res.status(400).json({ message: 'Student already has a room allocated' });
    }

    const roomCheck = await Room.findById(roomId);
    if (!roomCheck) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (roomCheck.status === 'maintenance') {
      return res.status(400).json({ message: 'Room is currently under maintenance' });
    }

    if (roomCheck.occupiedCount >= roomCheck.capacity) {
      return res.status(400).json({ message: 'Room is full' });
    }

    const updatedRoom = await Room.findOneAndUpdate(
      {
        _id: roomId,
        status: 'available',
        $expr: { $lt: ['$occupiedCount', '$capacity'] },
      },
      { $inc: { occupiedCount: 1 } },
      { returnDocument: 'after' }
    );

    if (!updatedRoom) {
      return res.status(400).json({ message: 'Room is full or unavailable' });
    }

    const updatedStudent = await Student.findOneAndUpdate(
      { _id: student._id, room: null },
      { room: updatedRoom._id },
      { returnDocument: 'after' }
    );

    if (!updatedStudent) {
      await Room.findByIdAndUpdate(updatedRoom._id, {
        $inc: { occupiedCount: -1 },
        status: 'available',
      });
      return res.status(400).json({ message: 'Student already has a room allocated' });
    }

    if (updatedRoom.occupiedCount >= updatedRoom.capacity) {
      await Room.findByIdAndUpdate(updatedRoom._id, { status: 'full' });
    }

    res.status(200).json({ message: 'Room allocated successfully', student: updatedStudent });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid student or room ID' });
    }
    res.status(500).json({ message: error.message });
  }
};

const getMyRoomDetails = async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.user._id }).populate('room');

    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    if (!student.room) {
      return res.status(200).json({ student, room: null, roommates: [] });
    }

    const roommates = await Student.find({
      room: student.room._id,
      _id: { $ne: student._id },
    })
      .populate('user', 'name email')
      .select('user course');

    res.status(200).json({ student, room: student.room, roommates });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createProfile,
  getMyProfile,
  getAllStudents,
  allocateRoom,
  getMyRoomDetails,
};