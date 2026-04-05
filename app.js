// Core Elements
const roleSelect = document.getElementById('role-select');
const themeToggle = document.getElementById('theme-toggle');
const views = document.querySelectorAll('.view-section');
const navItems = document.querySelectorAll('.nav-item');
const pageTitle = document.getElementById('page-title');
const currencyInput = document.getElementById('currency-input');
const currencyList = document.getElementById('currency-list');
const btnDeepInsights = document.getElementById('btn-deep-insights');
const aiModal = document.getElementById('ai-modal');
const btnCloseAiModal = document.getElementById('btn-close-ai-modal');
const aiModalContent = document.getElementById('ai-modal-content');

// Dashboard Elements
const elTotalBalance = document.getElementById('total-balance');
const elTotalIncome = document.getElementById('total-income');
const elTotalExpenses = document.getElementById('total-expenses');
const elInsightsList = document.getElementById('insights-list');

// Transactions Elements
const btnAddTx = document.getElementById('btn-add-tx');
const searchTx = document.getElementById('search-tx');
const filterType = document.getElementById('filter-type');
const dateFrom = document.getElementById('date-from');
const dateTo = document.getElementById('date-to');
const filteredTotals = document.getElementById('filtered-totals');
const btnExportPdf = document.getElementById('btn-export-pdf');
const txTbody = document.getElementById('tx-tbody');
const adminCols = document.querySelectorAll('.admin-only-col');

// Modal Elements
const modal = document.getElementById('tx-modal');
const txForm = document.getElementById('tx-form');
const btnCancelTx = document.getElementById('btn-cancel-tx');
const txCategorySelect = document.getElementById('tx-category');
const modalTitle = document.getElementById('modal-title');

// Category Populater
categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    txCategorySelect.appendChild(opt);
});

// Chart Instances
let balanceChart = null;
let expenseChart = null;

// Initialize App
function init() {
    lucide.createIcons();
    
    // Set initial values from store
    roleSelect.value = store.role;
    if(currencyInput) currencyInput.value = store.currency;
    applyTheme();
    
    // Subscriptions
    store.subscribe(() => {
        applyRole();
        applyTheme();
        renderDashboard();
        renderTransactions();
    });

    // Event Listeners
    setupEventListeners();
    
    // Initial Render & Dynamic Overrides
    applyRole();
    renderDashboard();
    renderTransactions();
    
    // Fetch live world currency mappings
    populateCurrencies();
}

async function populateCurrencies() {
    try {
        const [exRes, countryRes] = await Promise.all([
            fetch('https://api.exchangerate-api.com/v4/latest/USD'),
            fetch('https://restcountries.com/v3.1/all?fields=name,currencies')
        ]);
        
        const data = await exRes.json();
        const countries = await countryRes.json();
        
        // Map Codes to Countries
        const codeMap = {};
        countries.forEach(c => {
            if(c.currencies) {
                Object.keys(c.currencies).forEach(code => {
                    if(!codeMap[code]) codeMap[code] = [];
                    codeMap[code].push(c.name.common);
                });
            }
        });

        if(data && data.rates) {
            store.exchangeRates = data.rates;
            
            currencyList.innerHTML = ''; // reset
            Object.keys(data.rates).forEach(code => {
                const opt = document.createElement('option');
                const countryList = codeMap[code] ? codeMap[code].join(', ') : 'Unknown Region';
                // e.g., "INR - India" 
                opt.value = `${code} - ${countryList}`;
                currencyList.appendChild(opt);
            });
            // Re-fire formatting with loaded rates
            store.notify();
        }
    } catch(e) {
        console.error('API failure during currency sync.', e);
    }
}

function applyTheme() {
    if (store.theme === 'dark') {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
    // Re-render charts to pick up color changes
    if(balanceChart) renderCharts();
}

function applyRole() {
    const isAdmin = store.role === 'admin';
    btnAddTx.style.display = isAdmin ? 'block' : 'none';
    
    // Show/hide admin column in table
    const displayStyle = isAdmin ? 'table-cell' : 'none';
    adminCols.forEach(col => col.style.display = displayStyle);
    
    const actionCells = document.querySelectorAll('.action-cell');
    actionCells.forEach(cell => cell.style.display = displayStyle);
}

function setupEventListeners() {
    // Navigation
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            
            const viewId = item.getAttribute('data-view');
            views.forEach(v => v.classList.remove('active-view'));
            document.getElementById(`view-${viewId}`).classList.add('active-view');
            pageTitle.textContent = viewId.charAt(0).toUpperCase() + viewId.slice(1);
            
            if(viewId === 'overview') renderCharts();
        });
    });

    // Top Controls
    roleSelect.addEventListener('change', (e) => store.setRole(e.target.value));
    
    if(currencyInput) currencyInput.addEventListener('change', (e) => {
        // Since value is "INR - India", safely extract first 3 characters
        const val = e.target.value.substring(0, 3).toUpperCase();
        if(store.exchangeRates[val]) {
            store.setCurrency(val);
        }
    });

    themeToggle.addEventListener('click', () => store.toggleTheme());
    
    if(btnDeepInsights) btnDeepInsights.addEventListener('click', generateDeepInsights);
    if(btnCloseAiModal) btnCloseAiModal.addEventListener('click', () => aiModal.classList.remove('active'));

    // Tx Filters
    searchTx.addEventListener('input', () => renderTransactions());
    filterType.addEventListener('change', () => renderTransactions());
    dateFrom.addEventListener('change', () => renderTransactions());
    dateTo.addEventListener('change', () => renderTransactions());

    btnExportPdf.addEventListener('click', () => {
        const tableContent = document.querySelector('.table-container');
        html2pdf().set({
            margin: 10,
            filename: 'Zorvyn_Transactions.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
        }).from(tableContent).save();
    });

    // Modal
    btnAddTx.addEventListener('click', () => {
        txForm.reset();
        document.getElementById('tx-id').value = '';
        modalTitle.textContent = 'Add Transaction';
        modal.classList.add('active');
    });

    btnCancelTx.addEventListener('click', () => modal.classList.remove('active'));

    txForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('tx-id').value;
        const txObj = {
            desc: document.getElementById('tx-desc').value,
            amount: parseFloat(document.getElementById('tx-amount').value),
            type: document.getElementById('tx-type').value,
            category: document.getElementById('tx-category').value,
            date: document.getElementById('tx-date').value
        };

        if (id) {
            store.editTransaction(id, txObj);
        } else {
            store.addTransaction(txObj);
        }
        modal.classList.remove('active');
    });
}

// Global functions for inline Edit/Delete buttons
window.editTx = function(id) {
    const tx = store.transactions.find(t => t.id === id);
    if(tx) {
        document.getElementById('tx-id').value = tx.id;
        document.getElementById('tx-desc').value = tx.desc;
        document.getElementById('tx-amount').value = tx.amount;
        document.getElementById('tx-type').value = tx.type;
        document.getElementById('tx-category').value = tx.category;
        document.getElementById('tx-date').value = tx.date;
        
        modalTitle.textContent = 'Edit Transaction';
        modal.classList.add('active');
    }
};

window.deleteTx = function(id) {
    if(confirm('Are you sure you want to delete this transaction?')) {
        store.deleteTransaction(id);
    }
};

// Calculations
function calculateDashboardData() {
    let income = 0, expenses = 0;
    
    store.transactions.forEach(t => {
        if(t.type === 'income') income += t.amount;
        else expenses += t.amount;
    });

    return { balance: income - expenses, income, expenses };
}

function processMonthlyData() {
        // Group by month
        const data = {};
        store.transactions.filter(t => t.type === 'expense').forEach(t => {
            const date = new Date(t.date);
            const key = date.toLocaleString('default', { month: 'short' });
            data[key] = (data[key] || 0) + t.amount;
        });
        return data; 
}

// Rendering
function formatCurrency(amount) {
    // Only extract the core 3-letter currency code from the store (handles legacy "INR - India" formats)
    const storedCur = store.currency || 'USD';
    const curCode = storedCur.substring(0, 3).toUpperCase();
    
    const rate = store.exchangeRates[curCode] || 1;
    const finalAmount = amount * rate; 
    
    try {
        // Native browser translation dynamically assigns proper symbol ($ € ₹ £ ¥ etc) based on code
        return new Intl.NumberFormat(undefined, { style: 'currency', currency: curCode }).format(finalAmount);
    } catch(err) {
        // Fallback for weird codes
        return curCode + " " + finalAmount.toFixed(2);
    }
}

function renderDashboard() {
    const { balance, income, expenses } = calculateDashboardData();
    elTotalBalance.textContent = formatCurrency(balance);
    elTotalIncome.textContent = formatCurrency(income);
    elTotalExpenses.textContent = formatCurrency(expenses);

    renderCharts();
    renderInsights();
}

function renderInsights() {
    const expensesByCategory = {};
    const currentMonthExpenses = 0; // Simplified for demo
    
    store.transactions.forEach(t => {
        if(t.type === 'expense') {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        }
    });

    let highestCat = 'None';
    let highestAmt = 0;
    for(const [cat, amt] of Object.entries(expensesByCategory)) {
        if(amt > highestAmt) { highestAmt = amt; highestCat = cat; }
    }

    elInsightsList.innerHTML = `
        <li>
            <i data-lucide="alert-circle" class="insight-icon"></i>
            <div>
                <strong>Highest Spending Categoy:</strong><br/>
                <span style="color:var(--text-muted)">Your largest expense area is <b>${highestCat}</b> at ${formatCurrency(highestAmt)}.</span>
            </div>
        </li>
        <li>
            <i data-lucide="zap" class="insight-icon"></i>
            <div>
                <strong>Actionable Tip:</strong><br/>
                <span style="color:var(--text-muted)">Since you spent significantly on ${highestCat}, consider setting a budget alert for this category next month.</span>
            </div>
        </li>
    `;
    lucide.createIcons();
}

function renderCharts() {
    const textColor = getComputedStyle(document.body).getPropertyValue('--text-main');
    const borderColor = getComputedStyle(document.body).getPropertyValue('--border-color');
    const primaryStr = getComputedStyle(document.body).getPropertyValue('--primary').trim();
    // basic mapping for chartjs to read hex correctly since our vars are hex.
    
    const isDark = store.theme === 'dark';

    // Expense Pie Chart Data
    const expensesByCategory = {};
    store.transactions.filter(t => t.type === 'expense').forEach(t => {
        expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
    });

    const labels = Object.keys(expensesByCategory);
    const data = Object.values(expensesByCategory);

    if(expenseChart) expenseChart.destroy();
    
    const ctxExpense = document.getElementById('expenseChart').getContext('2d');
    expenseChart = new Chart(ctxExpense, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'],
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            cutout: '75%',
            plugins: {
                legend: { position: 'bottom', labels: { color: textColor } }
            }
        }
    });

    // Balance Trend Line Chart Data
    // We'll calculate a running balance sorted by date
    const sortedTx = [...store.transactions].sort((a,b) => new Date(a.date) - new Date(b.date));
    let runBal = 0;
    const balanceData = sortedTx.map(t => {
        runBal += (t.type === 'income' ? t.amount : -t.amount);
        return { date: t.date, bal: runBal };
    });

    if(balanceChart) balanceChart.destroy();
    const ctxBalance = document.getElementById('balanceChart').getContext('2d');
    
    balanceChart = new Chart(ctxBalance, {
        type: 'line',
        data: {
            labels: balanceData.map(d => d.date),
            datasets: [{
                label: 'Balance',
                data: balanceData.map(d => d.bal),
                borderColor: primaryStr || '#6366f1',
                tension: 0.4,
                pointBackgroundColor: primaryStr || '#6366f1',
                fill: true,
                backgroundColor: (context) => {
                    const chart = context.chart;
                    const {ctx, chartArea} = chart;
                    if (!chartArea) return null;
                    const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
                    gradient.addColorStop(0, isDark ? 'rgba(99, 102, 241, 0)' : 'rgba(79, 70, 229, 0)');
                    gradient.addColorStop(1, isDark ? 'rgba(99, 102, 241, 0.4)' : 'rgba(79, 70, 229, 0.4)');
                    return gradient;
                }
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { grid: { color: borderColor }, ticks: { color: textColor } },
                x: { grid: { display: false }, ticks: { color: textColor } }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}

function renderTransactions() {
    const searchTerm = searchTx.value.toLowerCase();
    const typeFilter = filterType.value;
    const fromVal = dateFrom.value;
    const toVal = dateTo.value;
    const isAdmin = store.role === 'admin';

    let filterIncome = 0;
    let filterExpense = 0;

    let filtered = store.transactions.filter(t => {
        const matchesSearch = t.desc.toLowerCase().includes(searchTerm) || t.category.toLowerCase().includes(searchTerm);
        const matchesType = typeFilter === 'all' || t.type === typeFilter;
        
        let matchesDate = true;
        if(fromVal && t.date < fromVal) matchesDate = false;
        if(toVal && t.date > toVal) matchesDate = false;

        const isMatch = matchesSearch && matchesType && matchesDate;
        
        if (isMatch) {
            if (t.type === 'income') filterIncome += t.amount;
            else filterExpense += t.amount;
        }
        return isMatch;
    });

    filteredTotals.innerHTML = `<span style="color:var(--success)">Profit: ${formatCurrency(filterIncome)}</span> | <span style="color:var(--danger)">Expense: ${formatCurrency(filterExpense)}</span>`;

    // sort descending by date
    filtered.sort((a,b) => new Date(b.date) - new Date(a.date));

    txTbody.innerHTML = '';
    
    if(filtered.length === 0) {
        txTbody.innerHTML = `<tr><td colspan="${isAdmin ? 5 : 4}" style="text-align:center; padding: 40px; color: var(--text-muted)">No transactions found.</td></tr>`;
        return;
    }

    filtered.forEach(t => {
        const tr = document.createElement('tr');
        
        const actionHtml = isAdmin ? `
            <td class="action-cell">
                <button class="action-btn" onclick="editTx('${t.id}')"><i data-lucide="edit-2"></i></button>
                <button class="action-btn delete" onclick="deleteTx('${t.id}')"><i data-lucide="trash-2"></i></button>
            </td>
        ` : `<td class="action-cell" style="display:none;"></td>`;

        tr.innerHTML = `
            <td>${t.date}</td>
            <td style="font-weight:500;">${t.desc}</td>
            <td><span class="badge ${t.type}">${t.category}</span></td>
            <td class="tx-amount ${t.type}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}</td>
            ${actionHtml}
        `;
        txTbody.appendChild(tr);
    });

    lucide.createIcons();
}

function generateDeepInsights() {
    const txs = store.transactions;
    if(txs.length === 0) {
        aiModalContent.innerHTML = `<p>Not enough data for insights.</p>`;
        aiModal.classList.add('active');
        return;
    }

    let income = 0;
    let expense = 0;
    const catMap = { income: {}, expense: {} };

    txs.forEach(t => {
        if(t.type === 'income') {
            income += t.amount;
            catMap.income[t.category] = (catMap.income[t.category] || 0) + t.amount;
        } else {
            expense += t.amount;
            catMap.expense[t.category] = (catMap.expense[t.category] || 0) + t.amount;
        }
    });

    const totalVol = income + expense;
    const profitPct = totalVol === 0 ? 0 : ((income / totalVol) * 100).toFixed(1);
    const lossPct = totalVol === 0 ? 0 : ((expense / totalVol) * 100).toFixed(1);

    // Find top categories
    const topIncCat = Object.keys(catMap.income).reduce((a, b) => catMap.income[a] > catMap.income[b] ? a : b, 'None');
    const topExpCat = Object.keys(catMap.expense).reduce((a, b) => catMap.expense[a] > catMap.expense[b] ? a : b, 'None');

    let trajectory = expense > income ? 'Negative' : 'Positive';
    
    // AI Strategy Narrative
    let narrative = "";
    if (trajectory === 'Negative') {
        narrative = `Your deficit is primarily driven by <strong>${topExpCat}</strong>, capturing a massive ${lossPct}% overall volume share. <br/><br/>
        <em>AI Action Plan:</em> Immediately temporarily halt speculative spend in ${topExpCat}. Conduct a micro-audit of these recent transactions. Predictive trajectory indicates compounding compounding structural loss if ${topExpCat} velocity is not reduced by at least 15% within 14 days. Limit the drain and allow <strong>${topIncCat}</strong> momentum to catch up.`;
    } else {
        narrative = `Your financial trajectory is fundamentally healthy, led strongly by <strong>${topIncCat}</strong> generating excellent yield. <br/><br/>
        <em>AI Action Plan:</em> You have an operational buffer. Consider aggressively reinvesting your ${profitPct}% excess volume back into ${topIncCat} mechanisms to sustain this momentum, while continuing to strict-cap ${topExpCat} limits. Future stability is highly probable.`;
    }

    aiModalContent.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
            <div style="background: rgba(16,185,129,0.1); border: 1px solid var(--success); padding: 16px; border-radius: 12px; color: var(--success); text-align: center;">
                <h4 style="margin-bottom:8px;">Total Profit Share</h4>
                <h2 style="font-size: 32px;">${profitPct}%</h2>
                <small>Top Engine: ${topIncCat}</small>
            </div>
            <div style="background: rgba(239,68,68,0.1); border: 1px solid var(--danger); padding: 16px; border-radius: 12px; color: var(--danger); text-align: center;">
                <h4 style="margin-bottom:8px;">Total Loss Share</h4>
                <h2 style="font-size: 32px;">${lossPct}%</h2>
                <small>Main Drain: ${topExpCat}</small>
            </div>
        </div>

        <div style="background: var(--bg-surface); padding: 20px; border-radius: 12px; border: 1px solid var(--border-color); border-left: 4px solid var(--primary);">
            <h4 style="color: var(--primary); margin-bottom: 12px; font-size:16px;">AI Strategic Action Plan</h4>
            <p style="color: var(--text-main); font-size: 14px; line-height: 1.6;">${narrative}</p>
        </div>
    `;

    aiModal.classList.add('active');
    lucide.createIcons();
}

// Start
init();
