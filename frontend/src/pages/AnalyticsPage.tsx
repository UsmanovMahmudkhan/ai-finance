import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Area, AreaChart } from 'recharts';
import { getSpending } from '../api';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, DollarSign, Calendar, BarChart3 } from 'lucide-react';

export const AnalyticsPage = ({ userId }: { userId: number }) => {
    const [period, setPeriod] = useState<'day' | 'month' | 'year'>('month');
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        getSpending(userId, period)
            .then(setData)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [userId, period]);

    // Calculate summary statistics
    const totalSpending = data.reduce((sum, item) => sum + (item.total || 0), 0);
    const avgSpending = data.length > 0 ? totalSpending / data.length : 0;
    const maxSpending = data.length > 0 ? Math.max(...data.map(item => item.total || 0)) : 0;
    const minSpending = data.length > 0 ? Math.min(...data.map(item => item.total || 0)) : 0;

    // Calculate trend (comparing first half vs second half)
    const midpoint = Math.floor(data.length / 2);
    const firstHalfAvg = data.slice(0, midpoint).reduce((sum, item) => sum + (item.total || 0), 0) / (midpoint || 1);
    const secondHalfAvg = data.slice(midpoint).reduce((sum, item) => sum + (item.total || 0), 0) / (data.length - midpoint || 1);
    const trendPercentage = firstHalfAvg > 0 ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100 : 0;

    if (loading) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-stripe-500"></div>
        </div>
    );

    return (
        <div className="p-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-slate-800 flex items-center">
                        <BarChart3 className="mr-3 text-stripe-500" size={32} />
                        Spending Analytics
                    </h2>
                    <p className="text-slate-500 mt-2">Track your spending patterns over time</p>
                </div>
                <div className="flex space-x-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
                    {(['day', 'month', 'year'] as const).map((p) => (
                        <button
                            key={p}
                            onClick={() => setPeriod(p)}
                            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${period === p
                                ? 'bg-stripe-500 text-white shadow-md'
                                : 'text-slate-600 hover:bg-slate-50'
                                }`}
                        >
                            {p.charAt(0).toUpperCase() + p.slice(1)}ly
                        </button>
                    ))}
                </div>
            </div>

            {/* Summary Cards - Pure Liquid Glass */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative overflow-hidden rounded-[2rem] p-8 backdrop-blur-2xl bg-white/10 border border-white/20 shadow-2xl hover:shadow-3xl transition-all duration-300"
                    style={{
                        backdropFilter: 'blur(40px) saturate(180%)',
                        WebkitBackdropFilter: 'blur(40px) saturate(180%)',
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
                    }}
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 via-transparent to-transparent"></div>
                    <div className="absolute top-0 right-0 w-40 h-40 bg-blue-400/10 rounded-full blur-3xl"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="p-3 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20">
                                <DollarSign size={22} className="text-blue-600" />
                            </div>
                            <span className="text-[10px] font-bold text-slate-600/80 uppercase tracking-widest">Total</span>
                        </div>
                        <p className="text-5xl font-bold bg-gradient-to-br from-slate-900 to-slate-700 bg-clip-text text-transparent mb-2">
                            ${totalSpending.toFixed(2)}
                        </p>
                        <p className="text-sm text-slate-600/70 font-medium">Total spending</p>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="relative overflow-hidden rounded-[2rem] p-8 backdrop-blur-2xl bg-white/10 border border-white/20 shadow-2xl hover:shadow-3xl transition-all duration-300"
                    style={{
                        backdropFilter: 'blur(40px) saturate(180%)',
                        WebkitBackdropFilter: 'blur(40px) saturate(180%)',
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
                    }}
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-400/10 via-transparent to-transparent"></div>
                    <div className="absolute top-0 right-0 w-40 h-40 bg-purple-400/10 rounded-full blur-3xl"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="p-3 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20">
                                <Calendar size={22} className="text-purple-600" />
                            </div>
                            <span className="text-[10px] font-bold text-slate-600/80 uppercase tracking-widest">Average</span>
                        </div>
                        <p className="text-5xl font-bold bg-gradient-to-br from-slate-900 to-slate-700 bg-clip-text text-transparent mb-2">
                            ${avgSpending.toFixed(2)}
                        </p>
                        <p className="text-sm text-slate-600/70 font-medium">Per {period}</p>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="relative overflow-hidden rounded-[2rem] p-8 backdrop-blur-2xl bg-white/10 border border-white/20 shadow-2xl hover:shadow-3xl transition-all duration-300"
                    style={{
                        backdropFilter: 'blur(40px) saturate(180%)',
                        WebkitBackdropFilter: 'blur(40px) saturate(180%)',
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
                    }}
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-green-400/10 via-transparent to-transparent"></div>
                    <div className="absolute top-0 right-0 w-40 h-40 bg-green-400/10 rounded-full blur-3xl"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="p-3 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20">
                                <TrendingUp size={22} className="text-green-600" />
                            </div>
                            <span className="text-[10px] font-bold text-slate-600/80 uppercase tracking-widest">Highest</span>
                        </div>
                        <p className="text-5xl font-bold bg-gradient-to-br from-slate-900 to-slate-700 bg-clip-text text-transparent mb-2">
                            ${maxSpending.toFixed(2)}
                        </p>
                        <p className="text-sm text-slate-600/70 font-medium">Peak spending</p>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="relative overflow-hidden rounded-[2rem] p-8 backdrop-blur-2xl bg-white/10 border border-white/20 shadow-2xl hover:shadow-3xl transition-all duration-300"
                    style={{
                        backdropFilter: 'blur(40px) saturate(180%)',
                        WebkitBackdropFilter: 'blur(40px) saturate(180%)',
                        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
                    }}
                >
                    <div className={`absolute inset-0 bg-gradient-to-br ${trendPercentage > 0 ? 'from-red-400/10' : 'from-emerald-400/10'} via-transparent to-transparent`}></div>
                    <div className={`absolute top-0 right-0 w-40 h-40 ${trendPercentage > 0 ? 'bg-red-400/10' : 'bg-emerald-400/10'} rounded-full blur-3xl`}></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="p-3 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20">
                                {trendPercentage > 0 ?
                                    <TrendingUp size={22} className="text-red-600" /> :
                                    <TrendingDown size={22} className="text-emerald-600" />
                                }
                            </div>
                            <span className="text-[10px] font-bold text-slate-600/80 uppercase tracking-widest">Trend</span>
                        </div>
                        <p className={`text-5xl font-bold bg-gradient-to-br ${trendPercentage > 0 ? 'from-red-600 to-red-800' : 'from-emerald-600 to-emerald-800'} bg-clip-text text-transparent mb-2`}>
                            {trendPercentage > 0 ? '+' : ''}{trendPercentage.toFixed(1)}%
                        </p>
                        <p className="text-sm text-slate-600/70 font-medium">
                            {trendPercentage > 0 ? 'Increasing' : 'Decreasing'}
                        </p>
                    </div>
                </motion.div>
            </div>

            {/* Main Chart */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
            >
                <h3 className="text-xl font-bold text-slate-800 mb-6">Spending Over Time</h3>
                <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        {period === 'month' ? (
                            <AreaChart data={data}>
                                <defs>
                                    <linearGradient id="colorSpending" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="month" stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: '12px',
                                        border: 'none',
                                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                                        padding: '12px'
                                    }}
                                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Spending']}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="total"
                                    stroke="#6366f1"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorSpending)"
                                />
                            </AreaChart>
                        ) : (
                            <BarChart data={data}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey={period === 'day' ? 'date' : 'year'} stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
                                <Tooltip
                                    cursor={{ fill: '#f8fafc' }}
                                    contentStyle={{
                                        borderRadius: '12px',
                                        border: 'none',
                                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                                        padding: '12px'
                                    }}
                                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Spending']}
                                />
                                <Bar dataKey="total" fill="#6366f1" radius={[8, 8, 0, 0]} />
                            </BarChart>
                        )}
                    </ResponsiveContainer>
                </div>
            </motion.div>
        </div>
    );
};
