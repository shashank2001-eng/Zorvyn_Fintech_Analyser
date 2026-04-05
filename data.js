// Initial Mock Data (Fallback if no live data yet)
const initialTransactions = [
    { id: '1', desc: 'TechCorp Salary', amount: 4500, type: 'income', category: 'Salary', date: '2026-03-25' },
    { id: '2', desc: 'Grocery Store', amount: 120.50, type: 'expense', category: 'Food', date: '2026-03-26' },
];

const categories = ['Food', 'Utilities', 'Entertainment', 'Transport', 'Salary', 'Freelance', 'Investment', 'Trading Income', 'Other'];

// State Management Context-like class
class Store {
    constructor() {
        this.transactions = JSON.parse(localStorage.getItem('zorvyn_txs')) || initialTransactions;
        this.role = localStorage.getItem('zorvyn_role') || 'viewer';
        this.theme = localStorage.getItem('zorvyn_theme') || 'dark';
        this.currency = localStorage.getItem('zorvyn_currency') || 'USD';
        this.exchangeRates = { USD: 1 }; // Base mappings
        this.listeners = [];
        this.startLiveFeed();
    }

    subscribe(listener) {
        this.listeners.push(listener);
    }

    notify() {
        this.listeners.forEach(listener => listener());
    }

    save() {
        localStorage.setItem('zorvyn_txs', JSON.stringify(this.transactions));
        localStorage.setItem('zorvyn_role', this.role);
        localStorage.setItem('zorvyn_theme', this.theme);
        localStorage.setItem('zorvyn_currency', this.currency);
        this.notify();
    }

    addTransaction(tx) {
        this.transactions.push({ ...tx, id: Date.now().toString() });
        this.save();
    }

    editTransaction(id, updatedTx) {
        this.transactions = this.transactions.map(t => t.id === id ? { ...t, ...updatedTx } : t);
        this.save();
    }

    deleteTransaction(id) {
        this.transactions = this.transactions.filter(t => t.id !== id);
        this.save();
    }

    setRole(role) {
        this.role = role;
        this.save();
    }
    
    setCurrency(cur) {
        this.currency = cur;
        this.save();
    }

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        this.save();
    }

    startLiveFeed() {
        if(this.liveInterval) clearInterval(this.liveInterval);
        
        let lastId = null;

        // Poll a public API (Binance Trades for a mock 'organization' live tracking)
        // We poll every 4 seconds to avoid rate matching, simulating live continuous transactions
        this.liveInterval = setInterval(async () => {
            try {
                const response = await fetch('https://api.binance.com/api/v3/trades?symbol=BTCUSDT&limit=1');
                const data = await response.json();
                if(!data || !data[0]) return;

                const trade = data[0];

                if(trade.id !== lastId) {
                    lastId = trade.id;
                    const amount = parseFloat(trade.quoteQty);
                    
                    // Determine simulated income/expense based on maker/buyer
                    const isExpense = trade.isBuyerMaker;
                    
                    // Create multiple dynamic categories for richer charts
                    const expenseCats = ['Cloud Hosting', 'Marketing Ads', 'Hardware', 'Office Supplies', 'Legal Fees'];
                    const incomeCats = ['Client Retainer', 'SaaS Subscriptions', 'Trading Income'];
                    
                    // Pseudo-random select based on the last digit of the trade ID
                    const randomSuffix = parseInt(trade.id.toString().slice(-1));
                    
                    const newTx = {
                        id: trade.id.toString(),
                        desc: `Live API: BTC/USDT at ${parseFloat(trade.price).toFixed(2)}`,
                        amount: amount,
                        type: isExpense ? 'expense' : 'income',
                        category: isExpense ? expenseCats[randomSuffix % expenseCats.length] : incomeCats[randomSuffix % incomeCats.length],
                        // Format the date for the UI
                        date: new Date(trade.time).toISOString().split('T')[0]
                    };
                    
                    this.transactions.push(newTx);
                    
                    // Keep reasonable limit for memory 
                    if(this.transactions.length > 30) {
                        this.transactions.shift(); // Remove oldest
                    }
                    
                    this.save();
                }
            } catch(e) {
                console.error("Live API feed error:", e);
            }
        }, 4000);
    }
}

const store = new Store();
