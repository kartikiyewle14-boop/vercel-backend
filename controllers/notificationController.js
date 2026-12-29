const { sendUnpaidReminders } = require('../services/reminderService');

const sendReminders = async (req, res) => {
  try {
    const result = await sendUnpaidReminders();
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { sendReminders };