const balanceEl = document.getElementById('balance');
const moneyPlusEl = document.getElementById('money-plus');
const moneyMinusEl = document.getElementById('money-minus');
const listEl = document.getElementById('list');
const form = document.getElementById('form');
const typeEl = document.getElementById('type');
const categoryEl = document.getElementById('category');
const textEl = document.getElementById('text');
const amountEl = document.getElementById('amount');
const dateEl = document.getElementById('date');
const searchEl = document.getElementById('search');
const filterCategoryEl = document.getElementById('filter-category');
const exportBtn = document.getElementById('export-btn');
const emptyChartMsg = document.getElementById('empty-chart-msg');

// Set default date to today
dateEl.valueAsDate = new Date();

let transactions = JSON.parse(localStorage.getItem('expense_tracker_v2')) || [];
let expenseChart = null;

function addTransaction(e) {
  e.preventDefault();

  const rawAmount = Math.abs(parseFloat(amountEl.value));
  const finalAmount = typeEl.value === 'expense' ? -rawAmount : rawAmount;

  const transaction = {
    id: Date.now(),
    text: textEl.value.trim(),
    amount: finalAmount,
    category: categoryEl.value,
    date: dateEl.value
  };

  transactions.unshift(transaction);
  saveAndRender();

  textEl.value = '';
  amountEl.value = '';
}

function removeTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveAndRender();
}

function saveAndRender() {
  localStorage.setItem('expense_tracker_v2', JSON.stringify(transactions));
  renderTransactions();
  updateTotals();
  updateChart();
}

function renderTransactions() {
  const searchTerm = searchEl.value.toLowerCase();
  const selectedCategory = filterCategoryEl.value;

  const filtered = transactions.filter(t => {
    const matchesSearch = t.text.toLowerCase().includes(searchTerm);
    const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  listEl.innerHTML = '';

  if (filtered.length === 0) {
    listEl.innerHTML = '<li style="justify-content:center;color:#64748b;border:none;">No transactions found.</li>';
    return;
  }

  filtered.forEach(t => {
    const isExpense = t.amount < 0;
    const sign = isExpense ? '-' : '+';
    const li = document.createElement('li');
    li.className = isExpense ? 'minus' : 'plus';

    li.innerHTML = `
      <div class="item-info">
        <strong>${t.text}</strong>
        <small>${t.category} • ${t.date}</small>
      </div>
      <div class="item-right">
        <span class="item-amount" style="color: ${isExpense ? '#dc2626' : '#16a34a'}">
          ${sign}₹${Math.abs(t.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
        <button class="delete-btn" onclick="removeTransaction(${t.id})">✕</button>
      </div>
    `;
    listEl.appendChild(li);
  });
}

function updateTotals() {
  const amounts = transactions.map(t => t.amount);
  const total = amounts.reduce((acc, val) => acc + val, 0);
  const income = amounts.filter(val => val > 0).reduce((acc, val) => acc + val, 0);
  const expense = amounts.filter(val => val < 0).reduce((acc, val) => acc + val, 0) * -1;

  balanceEl.innerText = `₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  moneyPlusEl.innerText = `+₹${income.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  moneyMinusEl.innerText = `-₹${expense.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

function updateChart() {
  const expenses = transactions.filter(t => t.amount < 0);
  const ctx = document.getElementById('expense-chart').getContext('2d');

  if (expenses.length === 0) {
    emptyChartMsg.style.display = 'block';
    if (expenseChart) expenseChart.destroy();
    return;
  }

  emptyChartMsg.style.display = 'none';

  const categoryTotals = {};
  expenses.forEach(t => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Math.abs(t.amount);
  });

  if (expenseChart) expenseChart.destroy();

  expenseChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(categoryTotals),
      datasets: [{
        data: Object.values(categoryTotals),
        backgroundColor: ['#4f46e5', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#64748b'],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right' }
      }
    }
  });
}

function exportToCSV() {
  if (transactions.length === 0) {
    alert('No transactions to export.');
    return;
  }

  const headers = ['Date,Description,Category,Amount (INR)'];
  const rows = transactions.map(t => `${t.date},"${t.text}",${t.category},${t.amount}`);
  const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', 'my-expenses.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

form.addEventListener('submit', addTransaction);
searchEl.addEventListener('input', renderTransactions);
filterCategoryEl.addEventListener('change', renderTransactions);
exportBtn.addEventListener('click', exportToCSV);

saveAndRender();
