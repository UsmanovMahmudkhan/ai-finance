import React, { useState, useEffect } from 'react';
import { ReceiptUpload } from './components/ReceiptUpload';
import { Dashboard } from './components/Dashboard';
import { getUserReceipts, Receipt } from './api';

function App() {
    // Hardcoded user ID for MVP
    const USER_ID = 1;
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [receipts, setReceipts] = useState<Receipt[]>([]);

    useEffect(() => {
        getUserReceipts(USER_ID).then(setReceipts).catch(console.error);
    }, [refreshTrigger]);

    return (
        <div className="min-h-screen bg-stripe-50 text-slate-900 font-sans selection:bg-stripe-500/30">
            {/* Abstract Background Shapes */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute -top-[30%] -right-[10%] w-[70%] h-[70%] rounded-full bg-gradient-to-br from-stripe-200/40 to-stripe-500/20 blur-3xl animate-pulse-slow" />
                <div className="absolute top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tr from-blue-200/30 to-purple-200/30 blur-3xl animate-pulse-slow delay-1000" />
            </div>

            <div className="relative z-10 max-w-6xl mx-auto px-6 py-12">
                <header className="mb-16 text-center animate-fade-in">
                    <div className="inline-block mb-4 px-3 py-1 rounded-full bg-stripe-100 text-stripe-600 text-sm font-medium border border-stripe-200 shadow-sm">
                        AI-Powered Finance
                    </div>
                    <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-slate-900 mb-4">
                        Smart Receipt <span className="text-transparent bg-clip-text bg-gradient-to-r from-stripe-600 to-purple-600">Processing</span>
                    </h1>
                    <p className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed">
                        Instantly extract data, categorize expenses, and visualize your spending with enterprise-grade AI.
                    </p>
                </header>

                <div className="grid gap-12 animate-slide-up">
                    <ReceiptUpload userId={USER_ID} onUploadSuccess={() => setRefreshTrigger(prev => prev + 1)} />

                    <div className="space-y-6">
                        <div className="flex items-center justify-between border-b border-stripe-200 pb-4">
                            <h2 className="text-2xl font-bold text-slate-900">Recent Activity</h2>
                            <button className="text-sm font-medium text-stripe-600 hover:text-stripe-700 transition-colors">
                                View All
                            </button>
                        </div>
                        <Dashboard receipts={receipts} />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default App;
