export function calcLineTotal(quantity, unitPaise) {
  return quantity * unitPaise;
}

export function calcPayment(totalAmountPaise, amountPaidPaise) {
  if (amountPaidPaise > totalAmountPaise) {
    const err = new Error('Amount paid cannot exceed total amount');
    err.statusCode = 400;
    throw err;
  }
  const dueAmountPaise = totalAmountPaise - amountPaidPaise;
  let paymentStatus = 'unpaid';
  if (amountPaidPaise === 0) paymentStatus = 'unpaid';
  else if (dueAmountPaise === 0) paymentStatus = 'paid';
  else paymentStatus = 'partial';
  return { dueAmountPaise, paymentStatus };
}

export function calcOrderPayment(totalPaise, amountPaidPaise) {
  if (amountPaidPaise > totalPaise) {
    const err = new Error('Amount paid cannot exceed total');
    err.statusCode = 400;
    throw err;
  }
  const dueAmountPaise = totalPaise - amountPaidPaise;
  let paymentStatus = 'Unpaid';
  if (amountPaidPaise === 0) paymentStatus = 'Unpaid';
  else if (dueAmountPaise === 0) paymentStatus = 'Paid';
  else paymentStatus = 'Partially Paid';
  return { dueAmountPaise, paymentStatus };
}
