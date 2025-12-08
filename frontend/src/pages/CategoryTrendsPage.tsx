import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getCategoryTrends, getCategorySpending, CategoryTrendData } from '../api';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { TrendingUp, Calendar, DollarSign } from 'lucide-react';

export const CategoryTrendsPage = ({ userId }: { userId: number }) => {
    const [searchParams] = useSearchParams();
    const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.get('category') || '');
    const [trends, setTrends] = useState<CategoryTrendData[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState<number>(6); // months

    useEffect(() => {
        // Load available categories
        getCategorySpending(userId)
            .then(data => {
                const cats = data.map((item: any) => item.category);
                setCategories(cats);
                if (!selectedCategory && cats.length > 0) {
                    setSelectedCategory(cats[0]);
                }
            })
            .catch(console.error);
    }, [userId]);

    useEffect(() => {
        if (selectedCategory) {
            setLoading(true);
            getCategoryTrends(userId, selectedCategory)
                .then(setTrends)
                .catch(console.error)
                .finally(() => setLoading(false));
        }
    }, [userId, selectedCategory]);

    if (loading && !trends.length) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-stripe-500"></div>
        </div>
    );

    // Filter by time range
    const filteredTrends = trends.slice(-timeRange);

    // Calculate statistics
    const amounts = filteredTrends.map(t => t.total);
    const average = amounts.length > 0 ? amounts.reduce((a, b) => a + b, 0) / amounts.length : 0;
    const max = amounts.length > 0 ? Math.max(...amounts) : 0;
    const min = amounts.length > 0 ? Math.min(...amounts) : 0;

    // Calculate trend direction
    const getTrendDirection = () => {
        if (amounts.length < 2) return 'stable';
        const firstHalf = amounts.slice(0, Math.floor(amounts.length / 2));
        const secondHalf = amounts.slice(Math.floor(amounts.length / 2));
        const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

        if (secondAvg > firstAvg * 1.1) return 'increasing';
        if (secondAvg < firstAvg * 0.9) return 'decreasing';
        return 'stable';
    };

    const trendDirection = getTrendDirection();

    // Month-over-month comparison
    const monthOverMonth = filteredTrends.map((trend, index) => {
        if (index === 0) return { ...trend, change: 0 };
        const prevAmount = filteredTrends[index - 1].total;
        const change = ((trend.total - prevAmount) / prevAmount) * 100;
        return { ...trend, change };
    });

    return (
        <div className="p-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center mb-2">
                    <TrendingUp className="mr-3 text-stripe-500" size={32} />
                    <h2 className="text-3xl font-bold text-slate-800">Category Trends</h2>
                </div>
                <p className="text-slate-500">Deep dive into your spending patterns over time</p>
            </div>

            {/* Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Category</label>
                    <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-stripe-500 bg-white"
                    >
                        {categories.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Time Range</label>
                    <select
                        value={timeRange}
                        onChange={(e) => setTimeRange(Number(e.target.value))}
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-stripe-500 bg-white"
                    >
                        <option value={3}>Last 3 Months</option>
                        <option value={6}>Last 6 Months</option>
                        <option value={12}>Last 12 Months</option>
                    </select>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100"
                >
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Average</p>
                        <DollarSign className="text-blue-500" size={20} />
                    </div>
                    <p className="text-2xl font-bold text-slate-800">${average.toFixed(2)}</p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                    className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100"
                >
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Maximum</p>
                        <TrendingUp className="text-red-500" size={20} />
                    </div>
                    <p className="text-2xl font-bold text-slate-800">${max.toFixed(2)}</p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100"
                >
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Minimum</p>
                        <TrendingUp className="text-green-500 rotate-180" size={20} />
                    </div>
                    <p className="text-2xl font-bold text-slate-800">${min.toFixed(2)}</p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100"
                >
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Trend</p>
                        <Calendar className="text-purple-500" size={20} />
                    </div>
                    <p className={`text-2xl font-bold capitalize ${trendDirection === 'increasing' ? 'text-red-600' :
                            trendDirection === 'decreasing' ? 'text-green-600' :
                                'text-slate-600'
                        }`}>
                        {trendDirection}
                    </p>
                </motion.div>
            </div>

            {/* Trend Chart */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 mb-8"
            >
                <h3 className="text-xl font-bold text-slate-800 mb-6">Spending Over Time</h3>
                <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={filteredTrends}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="month" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                formatter={(value: number) => `$${value.toFixed(2)}`}
                            />
                            <Line
                                type="monotone"
                                dataKey="total"
                                stroke="#6366f1"
                                strokeWidth={3}
                                dot={{ r: 6, fill: '#6366f1' }}
                                activeDot={{ r: 8 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </motion.div>

            {/* Month-over-Month Comparison */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100"
            >
                <h3 className="text-xl font-bold text-slate-800 mb-6">Month-over-Month Changes</h3>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-200">
                                <th className="text-left py-3 px-4 text-sm font-bold text-slate-700">Month</th>
                                <th className="text-right py-3 px-4 text-sm font-bold text-slate-700">Amount</th>
                                <th className="text-right py-3 px-4 text-sm font-bold text-slate-700">Change</th>
                            </tr>
                        </thead>
                        <tbody>
                            {monthOverMonth.map((item, index) => (
                                <tr key={item.month} className="border-b border-slate-100 hover:bg-slate-50">
                                    <td className="py-3 px-4 text-sm text-slate-800">{item.month}</td>
                                    <td className="py-3 px-4 text-sm text-slate-800 text-right font-semibold">
                                        ${item.total.toFixed(2)}
                                    </td>
                                    <td className="py-3 px-4 text-sm text-right">
                                        {index === 0 ? (
                                            <span className="text-slate-400">-</span>
                                        ) : (
                                            <span className={`font-semibold ${item.change > 0 ? 'text-red-600' :
                                                    item.change < 0 ? 'text-green-600' :
                                                        'text-slate-600'
                                                }`}>
                                                {item.change > 0 ? '+' : ''}{item.change.toFixed(1)}%
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        </div>
    );
};
