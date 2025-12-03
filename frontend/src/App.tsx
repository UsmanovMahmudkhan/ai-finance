import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { ReceiptUpload } from './components/ReceiptUpload';
import { Dashboard } from './components/Dashboard';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { InsightsPage } from './pages/InsightsPage';
import { GoalsPage } from './pages/GoalsPage';
import { getUserReceipts, Receipt } from './api';
import { LayoutDashboard, BarChart2, Lightbulb, Target } from 'lucide-react';

function AppContent() {
    // Hardcoded user ID for MVP
    const USER_ID = 1;
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [receipts, setReceipts] = useState<Receipt[]>([]);
    const location = useLocation();

    useEffect(() => {
        getUserReceipts(USER_ID).then(setReceipts).catch(console.error);
    }, [refreshTrigger]);

    const NavLink = ({ to, icon: Icon, children }: { to: string; icon: any; children: React.ReactNode }) => {
        const isActive = location.pathname === to;
        return (
            <Link
                to={to}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-all ${isActive
                    ? 'bg-stripe-500 text-white shadow-md'
                    : 'text-slate-600 hover:bg-white hover:text-stripe-600'
                    }`}
            >
                <Icon size={20} />
                <span className="font-medium">{children}</span>
            </Link>
        );
    };

    return (
        <div className="min-h-screen bg-stripe-50 text-slate-900 font-sans selection:bg-stripe-500/30">
            {/* Abstract Background Shapes */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute -top-[30%] -right-[10%] w-[70%] h-[70%] rounded-full bg-gradient-to-br from-stripe-200/40 to-stripe-500/20 blur-3xl animate-pulse-slow" />
                <div className="absolute top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-gradient-to-tr from-blue-200/30 to-purple-200/30 blur-3xl animate-pulse-slow delay-1000" />
            </div>

            <div className="relative z-10 max-w-6xl mx-auto px-6 py-8">
                <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <div className="inline-block mb-2 px-3 py-1 rounded-full bg-stripe-100 text-stripe-600 text-sm font-medium border border-stripe-200 shadow-sm">
                            AI-Powered Finance
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                            Smart Receipt <span className="text-transparent bg-clip-text bg-gradient-to-r from-stripe-600 to-purple-600">Processing</span>
                        </h1>
                    </div>

                    <nav className="flex space-x-2 bg-slate-100/50 p-1.5 rounded-2xl backdrop-blur-sm border border-white/50">
                        <NavLink to="/" icon={LayoutDashboard}>Dashboard</NavLink>
                        <NavLink to="/analytics" icon={BarChart2}>Analytics</NavLink>
                        <NavLink to="/insights" icon={Lightbulb}>Insights</NavLink>
                        <NavLink to="/goals" icon={Target}>Goals</NavLink>
                    </nav>
                </header>

                <Routes>
                    <Route path="/" element={
                        <div className="grid gap-12 animate-slide-up">
                            <ReceiptUpload userId={USER_ID} onUploadSuccess={() => setRefreshTrigger(prev => prev + 1)} />
                            <div className="space-y-6">
                                <div className="flex items-center justify-between border-b border-stripe-200 pb-4">
                                    <h2 className="text-2xl font-bold text-slate-900">Recent Activity</h2>
                                </div>
                                <Dashboard receipts={receipts} />
                            </div>
                        </div>
                    } />
                    <Route path="/analytics" element={<AnalyticsPage userId={USER_ID} />} />
                    <Route path="/insights" element={<InsightsPage userId={USER_ID} />} />
                    <Route path="/goals" element={<GoalsPage userId={USER_ID} />} />
                </Routes>
            </div>
        </div>
    );
}

function App() {
    return (
        <Router>
            <AppContent />
        </Router>
    );
}

export default App;
