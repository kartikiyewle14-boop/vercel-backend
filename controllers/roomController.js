const Room = require('../models/Room');
const Student = require('../models/Student');

const createRoom = async (req, res) => {
  try {
    const { roomNumber, floor, type, capacity, monthlyFee } = req.body || {};

    if (!roomNumber || !String(roomNumber).trim()) {
      return res.status(400).json({ message: 'Room number is required' });
    }

    const normalizedNumber = String(roomNumber).trim();
    const roomExists = await Room.findOne({ roomNumber: normalizedNumber });
    if (roomExists) {
      return res.status(400).json({ message: 'Room number already exists' });
    }

    const room = await Room.create({
      roomNumber: normalizedNumber,
      floor,
      type,
      capacity,
      monthlyFee,
    });
    res.status(201).json(room);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Room number already exists' });
    }
    // Mongoose validation error (उदा. required field रिकामी)
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

const getRooms = async (req, res) => {
  try {
    const rooms = await Room.find().sort({ roomNumber: 1 });
    res.status(200).json(rooms);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const { roomNumber, floor, type, capacity, monthlyFee, status } = req.body || {};

    if (roomNumber !== undefined) {
      const normalizedNumber = String(roomNumber).trim();
      if (!normalizedNumber) {
        return res.status(400).json({ message: 'Room number is required' });
      }
      if (normalizedNumber !== room.roomNumber) {
        const duplicate = await Room.findOne({ roomNumber: normalizedNumber });
        if (duplicate) {
          return res.status(400).json({ message: 'Room number already exists' });
        }
      }
      room.roomNumber = normalizedNumber;
    }

    if (floor !== undefined) room.floor = floor;
    if (type !== undefined) room.type = type;

    if (capacity !== undefined) {
      const nextCapacity = Number(capacity);
      if (Number.isNaN(nextCapacity) || nextCapacity < 1) {
        return res.status(400).json({ message: 'Capacity must be at least 1' });
      }
      if (nextCapacity < room.occupiedCount) {
        return res.status(400).json({
          message: `Capacity cannot be less than occupied count (${room.occupiedCount})`,
        });
      }
      room.capacity = nextCapacity;
    }

    if (monthlyFee !== undefined) room.monthlyFee = monthlyFee;

    if (status !== undefined) {
      if (status === 'available' && room.occupiedCount >= room.capacity) {
        return res.status(400).json({ message: 'Full room cannot be marked available' });
      }
      room.status = status;
    } else if (room.status !== 'maintenance') {
      room.status = room.occupiedCount >= room.capacity ? 'full' : 'available';
    }

    const updatedRoom = await room.save();
    res.status(200).json(updatedRoom);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid room ID' });
    }
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Room number already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

const deleteRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const hasStudents = room.occupiedCount > 0 || (await Student.exists({ room: room._id }));
    if (hasStudents) {
      return res.status(400).json({
        message: 'Cannot delete room while students are allocated to it',
      });
    }

    await room.deleteOne();
    res.status(200).json({ message: 'Room deleted successfully' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid room ID' });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createRoom, getRooms, updateRoom, deleteRoom };