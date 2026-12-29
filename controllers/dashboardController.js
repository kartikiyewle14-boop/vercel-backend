const Room = require('../models/Room');
const Student = require('../models/Student');
const Complaint = require('../models/Complaint');
const Fee = require('../models/Fee');

const getStats = async (req, res) => {
  try {
    const totalRooms = await Room.countDocuments();
    const fullRooms = await Room.countDocuments({ status: 'full' });
    const totalStudents = await Student.countDocuments();

    const bedStats = await Room.aggregate([
      {
        $group: {
          _id: null,
          totalBeds: { $sum: '$capacity' },
          occupiedBeds: { $sum: '$occupiedCount' },
        },
      },
    ]);

    const complaintStats = await Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const dueStats = await Fee.aggregate([
      { $match: { status: 'unpaid' } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]);

    const complaints = { pending: 0, inProgress: 0, resolved: 0 };
    complaintStats.forEach((item) => {
      if (item._id === 'pending') complaints.pending = item.count;
      if (item._id === 'in-progress') complaints.inProgress = item.count;
      if (item._id === 'resolved') complaints.resolved = item.count;
    });

    res.status(200).json({
      rooms: {
        total: totalRooms,
        full: fullRooms,
        totalBeds: bedStats[0]?.totalBeds || 0,
        occupiedBeds: bedStats[0]?.occupiedBeds || 0,
      },
      students: totalStudents,
      complaints,
      dues: {
        unpaidCount: dueStats[0]?.count || 0,
        unpaidAmount: dueStats[0]?.totalAmount || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getComplaintAnalytics = async (req, res) => {
  try{
    const byStatus = await Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const statusCounts = { pending: 0, 'in-progress': 0, resolved: 0 };
    byStatus.forEach((item) => {
      if (item._id in statusCounts) {
        statusCounts[item._id] = item.count;
      }
    });

    const total =
      statusCounts.pending + statusCounts['in-progress'] + statusCounts.resolved;

    const resolutionRate =
      total === 0 ? 0 : Math.round((statusCounts.resolved / total) * 100);

    const byMonth = await Complaint.aggregate([
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];

    const monthly = byMonth.map((item) => ({
      label: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      count: item.count,
    }));

    res.status(200).json({
      total,
      statusCounts,
      resolutionRate,
      monthly,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getStats, getComplaintAnalytics };