const mongoose = require('mongoose');
const { calculate } = require('../../../helpers');

const read = async (Model, req, res) => {
  const { id } = req.params;

  // 1. Fetch the client
  const client = await Model.findOne({
    _id: id,
    removed: false,
  }).exec();

  if (!client) {
    return res.status(404).json({
      success: false,
      result: null,
      message: 'No document found',
    });
  }

  const InvoiceModel = mongoose.model('Invoice');
  const PaymentModel = mongoose.model('Payment');

  // 2. Fetch non-removed invoices and payments concurrently
  const [invoices, payments] = await Promise.all([
    InvoiceModel.find({
      client: id,
      removed: false,
    })
      .sort({ date: -1 })
      .exec(),
    PaymentModel.find({
      client: id,
      removed: false,
    })
      .populate('invoice', 'number year total credit paymentStatus')
      .sort({ date: -1 })
      .exec(),
  ]);

  // 3. Compute financial summary using currency.js (via helpers.calculate)
  let totalBilled = 0;
  let totalPaid = 0;
  let totalOverdue = 0;
  let overdueCount = 0;

  const now = new Date();

  invoices.forEach((inv) => {
    totalBilled = calculate.add(totalBilled, inv.total || 0);

    const isExpired = inv.expiredDate ? new Date(inv.expiredDate) < now : false;
    const isUnpaidOrPartially = inv.paymentStatus !== 'paid';

    if (inv.isOverdue || (isExpired && isUnpaidOrPartially)) {
      const remainingOnInvoice = calculate.sub(inv.total || 0, inv.credit || 0);
      if (remainingOnInvoice > 0) {
        totalOverdue = calculate.add(totalOverdue, remainingOnInvoice);
        overdueCount++;
      }
    }
  });

  payments.forEach((pay) => {
    totalPaid = calculate.add(totalPaid, pay.amount || 0);
  });

  const totalOutstanding = calculate.sub(totalBilled, totalPaid);

  const financialSummary = {
    totalBilled,
    totalPaid,
    totalOutstanding: totalOutstanding > 0 ? totalOutstanding : 0,
    totalOverdue,
    overdueCount,
  };

  // 4. Return result envelope with backward compatibility (spread client properties)
  const result = {
    ...client.toObject(),
    invoices,
    payments,
    financialSummary,
  };

  return res.status(200).json({
    success: true,
    result,
    message: 'Successfully found client profile',
  });
};

module.exports = read;
