const Fee = require('../models/Fee');
const sendEmail = require('../utils/sendEmail');

const sendUnpaidReminders = async () => {
  const fees = await Fee.find({ status: 'unpaid' }).populate({
    path: 'student',
    populate: { path: 'user', select: 'name email' },
  });

  const byEmail = {};
  fees.forEach((fee) => {
    const user = fee.student?.user;
    if (!user || !user.email) return;

    if (!byEmail[user.email]) {
      byEmail[user.email] = { name: user.name, items: [], total: 0 };
    }
    byEmail[user.email].items.push(`${fee.month}: Rs. ${fee.amount}`);
    byEmail[user.email].total += fee.amount;
  });

  let sent = 0;
  let failed = 0;
  const previews = [];

  for (const [email, data] of Object.entries(byEmail)) {
    try {
      const text =
        `Hello ${data.name},\n\n` +
        `This is a reminder that you have unpaid hostel fees:\n\n` +
        `${data.items.join('\n')}\n\n` +
        `Total due: Rs. ${data.total}\n\n` +
        `Please pay at the earliest.\n\nHostelMate`;

      const { previewUrl } = await sendEmail({
        to: email,
        subject: 'HostelMate: Unpaid Fee Reminder',
        text,
      });

      sent += 1;
      if (previewUrl) previews.push(previewUrl);
    } catch (error) {
      failed += 1;
      console.log(`Email failed for ${email}: ${error.message}`);
    }
  }

  return {
    studentsWithDues: Object.keys(byEmail).length,
    sent,
    failed,
    previews,
  };
};

module.exports = { sendUnpaidReminders };