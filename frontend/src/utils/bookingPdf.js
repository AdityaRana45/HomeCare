import { jsPDF } from 'jspdf';

export function downloadBookingPdf(booking, currentUser = null) {
  if (!booking) return;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('HomeMaintenance', 16, 17);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Official Booking Confirmation & Payment Receipt', 16, 26);

  // Reset text style
  doc.setTextColor(15, 23, 42);
  let y = 48;

  const addSectionTitle = (title) => {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(5, 150, 105);
    doc.text(title, 16, y);
    y += 3;
    doc.setDrawColor(226, 232, 240);
    doc.line(16, y, pageWidth - 16, y);
    y += 8;
    doc.setTextColor(15, 23, 42);
  };

  const addRow = (label, value) => {
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, 16, y);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(String(value || '-'), pageWidth - 78);
    doc.text(lines, 66, y);
    y += Math.max(7, lines.length * 5.5);
  };

  // Summary
  addSectionTitle(`Booking #${booking.id}`);
  addRow('Status', String(booking.status || '').replace(/_/g, ' ').toUpperCase());
  addRow('Payment Status', String(booking.payment_status || '').toUpperCase());
  addRow('Booked On', booking.created_at ? new Date(booking.created_at).toLocaleString() : '-');
  if (booking.stripe_payment_intent_id) {
    addRow('Stripe Ref', booking.stripe_payment_intent_id);
  }
  if (booking.stripe_refund_id) {
    addRow('Refund Ref', booking.stripe_refund_id);
  }

  y += 4;
  addSectionTitle('Service & Worker Details');
  addRow('Service', booking.service?.title || '-');
  addRow('Category', booking.service?.category || '-');
  addRow('Duration', booking.service?.duration || '-');
  addRow('Assigned Worker', booking.worker?.name || '-');
  addRow('Schedule', `${booking.scheduled_date || '-'}  |  ${booking.scheduled_time || '-'}`);

  y += 4;
  addSectionTitle('Customer & Visit Address');
  addRow('Customer Name', booking.customer?.name || currentUser?.name || '-');
  addRow('Contact Phone', booking.contact_phone || booking.customer?.phone || currentUser?.phone || '-');
  const fullAddr = [booking.address, booking.landmark, booking.city, booking.state]
    .filter(Boolean)
    .join(', ');
  addRow('Visit Address', `${fullAddr}${booking.pincode ? ` - ${booking.pincode}` : ''}`);
  if (booking.notes) {
    addRow('Notes', booking.notes);
  }

  y += 4;
  addSectionTitle('Payment Breakdown (Escrow)');
  addRow('Amount Paid', `INR ${Number(booking.total_amount || 0).toFixed(2)}`);
  if (booking.payment_status === 'refunded') {
    addRow('Cancellation Fee (10%)', `INR ${Number(booking.cancellation_fee || 0).toFixed(2)}`);
    addRow('Refunded Amount', `INR ${Number(booking.refund_amount || booking.total_amount || 0).toFixed(2)}`);
  } else {
    addRow('Platform Fee (20%)', `INR ${Number(booking.platform_fee || 0).toFixed(2)}`);
    addRow('Worker Payout (80%)', `INR ${Number(booking.worker_earning || 0).toFixed(2)}`);
  }

  // Footer box
  y += 8;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(16, y, pageWidth - 32, 22, 3, 3, 'F');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const footerText =
    'Escrow Policy: Your payment is safely held by HomeMaintenance. It is 100% auto-refunded if the worker declines or if you cancel before acceptance. 80% is released to the worker once you confirm work completion.';
  doc.text(doc.splitTextToSize(footerText, pageWidth - 40), 20, y + 8);

  doc.save(`HomeMaintenance-Booking-${booking.id}.pdf`);
}
