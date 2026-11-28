// ---------- Default service rows (from your sample quotation) ----------
const defaultRows = [
  { desc: 'Lawn Care', freq: 'Weekly', unit: 7400, qty: 1 },
  { desc: 'Plant Care', freq: 'Weekly', unit: 4350, qty: 1 },
  { desc: 'Weed Control', freq: 'Weekly', unit: 5400, qty: 1 },
  { desc: 'Pest and Disease Control', freq: 'Monthly', unit: 6570, qty: 1 },
  { desc: 'Irrigation Maintenance', freq: 'Monthly', unit: 5430, qty: 1 },
  { desc: 'Seasonal Cleanup', freq: 'Monthly', unit: 6200, qty: 1 },
  { desc: 'Hedge Trimming', freq: 'Monthly', unit: 8700, qty: 1 },
  { desc: 'Soil Enrichment and Fertilization', freq: 'Monthly', unit: 6750, qty: 1 },
  { desc: 'Pathway and Patio Cleaning', freq: 'Monthly', unit: 12300, qty: 1 },
  { desc: 'Labor Charges (Including ESI & EPF)', freq: 'Monthly', unit: 21000, qty: 5 }
];

const serviceBody = document.getElementById('serviceBody');

function fmt(n) {
  return '\u20B9' + Math.round(n).toLocaleString('en-IN');
}

// ---------- Rows ----------
function addRow(row) {
  row = row || { desc: '', freq: 'Monthly', unit: 0, qty: 1 };
  const tr = document.createElement('tr');
  tr.innerHTML =
    '<td class="sl"></td>' +
    '<td><input type="text" class="desc" value="' + row.desc.replace(/"/g, '&quot;') + '"></td>' +
    '<td><input type="text" class="freq" value="' + row.freq + '"></td>' +
    '<td class="unit-cell">' +
      '<span class="unit-wrap"><input type="number" class="unit" value="' + row.unit + '"></span>' +
      '<input type="hidden" class="qty" value="' + row.qty + '">' +
    '</td>' +
    '<td class="amt">0</td>' +
    '<td class="remove-cell"><span class="remove-row" title="Remove this row">&times;</span></td>';
  serviceBody.appendChild(tr);
  tr.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', recalc); });
  tr.querySelector('.remove-row').addEventListener('click', function () { tr.remove(); recalc(); });
  recalc();
}

// ---------- Calculations ----------
function recalc() {
  let subtotal = 0;
  serviceBody.querySelectorAll('tr').forEach(function (tr, idx) {
    tr.querySelector('.sl').textContent = idx + 1;
    const unit = parseFloat(tr.querySelector('.unit').value) || 0;
    const qty = parseFloat(tr.querySelector('.qty').value) || 1;
    const amount = unit * qty;
    tr.querySelector('.amt').textContent = fmt(amount);
    subtotal += amount;
  });
  const cgst = Math.round(subtotal * 0.09);
  const sgst = Math.round(subtotal * 0.09);
  const total = subtotal + cgst + sgst;
  document.getElementById('subtotal').textContent = fmt(subtotal);
  document.getElementById('cgst').textContent = fmt(cgst);
  document.getElementById('sgst').textContent = fmt(sgst);
  document.getElementById('grandTotal').innerHTML = '<strong>' + fmt(total) + '</strong>';
  document.getElementById('amountWords').textContent = '\u201CRupees ' + numberToWords(total) + ' Only.\u201D';
}

// ---------- Amount in words (Indian system) ----------
function numberToWords(num) {
  num = Math.round(num);
  if (num === 0) return 'Zero';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function below100(n) {
    return n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : '');
  }
  function below1000(n) {
    let s = '';
    if (n >= 100) { s += ones[Math.floor(n / 100)] + ' Hundred'; n %= 100; if (n) s += ' and '; }
    if (n) s += below100(n);
    return s;
  }

  const parts = [];
  const crore = Math.floor(num / 10000000); num %= 10000000;
  const lakh = Math.floor(num / 100000); num %= 100000;
  const thousand = Math.floor(num / 1000); num %= 1000;
  if (crore) parts.push(below100(crore) + ' Crore');
  if (lakh) parts.push(below100(lakh) + ' Lakh');
  if (thousand) parts.push(below100(thousand) + ' Thousand');
  if (num) parts.push(below1000(num));
  return parts.join(' ');
}

// ---------- Save as PDF ----------
// Turns the number inputs into plain text for the PDF, hides every control,
// saves the two A4 pages, then puts the page back to normal.
function savePdf() {
  const element = document.getElementById('quotation');
  const quoteNo = document.getElementById('quoteNo').textContent.trim().replace(/[^\w-]/g, '_') || 'draft';

  document.body.classList.add('pdf-mode');

  // Show the unit cost as plain text, with the multiplier for rows that have a quantity (e.g. 21000 X 5)
  const swaps = [];
  serviceBody.querySelectorAll('tr').forEach(function (tr) {
    const unitInput = tr.querySelector('.unit');
    const qty = parseFloat(tr.querySelector('.qty').value) || 1;
    const unit = parseFloat(unitInput.value) || 0;
    const wrap = tr.querySelector('.unit-wrap');
    const original = wrap.innerHTML;
    wrap.textContent = qty > 1 ? unit + ' X ' + qty : unit.toLocaleString('en-IN');
    swaps.push({ wrap: wrap, original: original });
  });

  const opt = {
    margin: 0,
    filename: 'Quotation_' + quoteNo + '.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
    jsPDF: { unit: 'px', format: [794, 1122], orientation: 'portrait', hotfixes: ['px_scaling'] },
    pagebreak: { mode: ['css'], after: '.page-1' }
  };

  return html2pdf().set(opt).from(element).save().then(function () {
    swaps.forEach(function (s) { s.wrap.innerHTML = s.original; });
    serviceBody.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', recalc); });
    document.body.classList.remove('pdf-mode');
    recalc();
  });
}

// ---------- Buttons ----------
document.getElementById('addRowBtn').addEventListener('click', function () { addRow(); });
document.getElementById('pdfBtn').addEventListener('click', function () { savePdf(); });

// ---------- Start ----------
defaultRows.forEach(addRow);

// Default quotation date = today (dd-mm-yyyy); you can click and change it
(function () {
  const d = new Date();
  const p = function (n) { return String(n).padStart(2, '0'); };
  document.getElementById('quoteDate').textContent = p(d.getDate()) + '-' + p(d.getMonth() + 1) + '-' + d.getFullYear();
})();