import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatINR, formatDate } from './formatters';

export const downloadTransactionReceipt = (txn) => {
  const doc = new jsPDF();
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text('PaySphere — Transaction Receipt', 14, 22);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('Academic Demo Digital Payment Platform (INR)', 14, 29);

  autoTable(doc, {
    startY: 38,
    head: [['Field', 'Details']],
    body: [
      ['Transaction ID', txn.transactionId],
      ['Reference Number', txn.referenceNumber],
      ['Status', txn.status],
      ['Type', txn.type.replace('_', ' ')],
      ['Payment Method', txn.paymentMethod],
      ['Amount', formatINR(txn.amount)],
      ['Sender', txn.senderId ? `${txn.senderId.fullName} (@${txn.senderId.username})` : 'PaySphere Top-Up'],
      ['Receiver', txn.receiverId ? `${txn.receiverId.fullName} (@${txn.receiverId.username})` : '-'],
      ['Description', txn.description || 'N/A'],
      ['Date & Time', formatDate(txn.createdAt)],
    ],
    headStyles: { fillColor: [124, 58, 237] },
  });

  doc.save(`${txn.transactionId}.pdf`);
};

export const downloadWalletStatement = (user, entries) => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text('PaySphere — Wallet Ledger Statement', 14, 20);
  doc.setFontSize(10);
  doc.text(`Account Holder: ${user?.fullName} (@${user?.username})`, 14, 28);

  autoTable(doc, {
    startY: 36,
    head: [['Date', 'Type', 'Amount', 'Before', 'After', 'Txn ID']],
    body: entries.map((e) => [
      formatDate(e.createdAt),
      e.entryType,
      formatINR(e.amount),
      formatINR(e.balanceBefore),
      formatINR(e.balanceAfter),
      e.transactionId?.transactionId || '-',
    ]),
    headStyles: { fillColor: [15, 23, 42] },
    styles: { fontSize: 8 },
  });

  doc.save(`PaySphere_Statement_${user?.username}.pdf`);
};