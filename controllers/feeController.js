const PDFDocument = require('pdfkit');
const Fee = require('../models/Fee');
const Student = require('../models/Student');

// @desc   नवीन Bill Generate करणे (Admin)
// @route  POST /api/fees
const createFee = async (req, res) => {
  try {
    const { studentId, month, amount } = req.body || {};

    if (!studentId) {
      return res.status(400).json({ message: 'Student ID is required' });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const fee = await Fee.create({ student: studentId, month, amount });
    res.status(201).json(fee);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid student ID' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// @desc   स्वतःचे सगळे Bills बघणे (Student)
// @route  GET /api/fees/my
const getMyFees = async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const fees = await Fee.find({ student: student._id }).sort({ createdAt: -1 });
    res.status(200).json(fees);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc   सगळे Bills बघणे (Admin)
// @route  GET /api/fees
const getAllFees = async (req, res) => {
  try {
    const fees = await Fee.find()
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ createdAt: -1 });

    res.status(200).json(fees);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc   Payment Status बदलणे (Admin)
// @route  PUT /api/fees/:id/pay
const markAsPaid = async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.id);
    if (!fee) {
      return res.status(404).json({ message: 'Fee record not found' });
    }

    if (fee.status === 'paid') {
      return res.status(400).json({ message: 'Fee is already marked as paid' });
    }

    fee.status = 'paid';
    fee.paidOn = new Date();
    await fee.save();

    res.status(200).json(fee);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid fee ID' });
    }
    res.status(500).json({ message: error.message });
  }
};

// @desc   Fee Receipt PDF download करणे
// @route  GET /api/fees/:id/receipt
const downloadReceipt = async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.id).populate({
      path: 'student',
      populate: [
        { path: 'user', select: 'name email' },
        { path: 'room', select: 'roomNumber type' },
      ],
    });

    if (!fee) {
      return res.status(404).json({ message: 'Fee record not found' });
    }

    // Student फक्त स्वतःचं receipt घेऊ शकतो, Admin कोणाचंही
    const isOwner = fee.student?.user?._id?.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'You cannot access this receipt' });
    }

    if (fee.status !== 'paid') {
      return res.status(400).json({ message: 'Receipt is available only for paid fees' });
    }

    const doc = new PDFDocument({ margin: 50 });

    doc.on('error', (err) => {
      console.error('PDF generation error:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Could not generate receipt PDF' });
      } else {
        res.end();
      }
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${fee._id}.pdf`);

    doc.pipe(res);

    doc.fontSize(22).text('HostelMate', { align: 'center' });
    doc.fontSize(14).text('Fee Payment Receipt', { align: 'center' });
    doc.moveDown(2);

    const line = (label, value) => {
      doc.fontSize(12).text(`${label}: ${value}`);
      doc.moveDown(0.5);
    };

    line('Receipt No', fee._id.toString());
    line('Student Name', fee.student?.user?.name || '-');
    line('Email', fee.student?.user?.email || '-');
    line('Room', fee.student?.room ? fee.student.room.roomNumber : 'Not allocated');
    line('Fee For', fee.month);
    line('Amount Paid', `Rs. ${fee.amount}`);
    line('Paid On', fee.paidOn ? new Date(fee.paidOn).toLocaleDateString() : '-');
    line('Status', 'PAID');

    doc.moveDown(2);
    doc.fontSize(10).text('This is a computer generated receipt.', { align: 'center' });

    doc.end();
  } catch (error) {
    if (res.headersSent) {
      return res.end();
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid fee ID' });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createFee, getMyFees, getAllFees, markAsPaid, downloadReceipt };