import React, { useState, useEffect } from 'react';
import { getPredictions, PredictionResponse } from '../api';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Area, AreaChart } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Sparkles, AlertCircle } from 'lucide-react';

export const PredictionsPage = ({ userId }: { userId: number }) => {
    const [predictions, setPredictions] = useState<PredictionResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string>('all');

    useEffect(() => {
        getPredictions(userId)
            .then(setPredictions)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [userId]);

    if (loading) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-stripe-500"></div>
        </div>
    );

    if (!predictions) return (
        <div className="text-center py-20">
            <AlertCircle className="mx-auto text-slate-400 mb-4" size={48} />
            <p className="text-slate-600">Unable to load predictions. Please try again later.</p>
        </div>
    );

    // Prepare chart data
    const chartData = Object.entries(predictions.total_predicted || {}).map(([month, total]) => ({
        month: month.substring(5), // Get MM from YYYY-MM
        total: total
    }));

    // Get unique categories
    const categories = Array.from(new Set(predictions.predictions.map(p => p.category)));

    // Filter predictions by category
    const filteredPredictions = selectedCategory === 'all'
        ? predictions.predictions
        : predictions.predictions.filter(p => p.category === selectedCategory);

    // Group by category for category chart
    const categoryChartData = categories.map(category => {
        const categoryPreds = predictions.predictions.filter(p => p.category === category);
        const avgPrediction = categoryPreds.reduce((sum, p) => sum + p.predicted_amount, 0) / categoryPreds.length;
        return {
            category,
            average: avgPrediction
        };
    });

    const getTrendIcon = (trend: string) => {
        switch (trend.toLowerCase()) {
            case 'up': return <TrendingUp className="text-red-500" size={20} />;
            case 'down': return <TrendingDown className="text-green-500" size={20} />;
            default: return <Minus className="text-slate-400" size={20} />;
        }
    };

    const getConfidenceColor = (confidence: string) => {
        switch (confidence.toLowerCase()) {
            case 'high': return 'bg-green-100 text-green-700 border-green-200';
            case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'low': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center mb-2">
                    <Sparkles className="mr-3 text-purple-500" size={32} />
                    <h2 className="text-3xl font-bold text-slate-800">Spending Predictions</h2>
                </div>
                <p className="text-slate-500">AI-powered forecasts for your future expenses</p>
            </div>

            {/* Overall Insights */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-purple-600 to-indigo-700 p-8 rounded-3xl shadow-xl text-white mb-8"
            >
                <h3 className="text-xl font-bold mb-4 flex items-center">
                    <Sparkles className="mr-2" size={24} />
                    Key Insights
                </h3>
                <div className="space-y-3">
                    {predictions.overall_insights?.map((insight, index) => (
                        <div key={index} className="flex items-start bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/20">
                            <span className="bg-white/20 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mr-3 flex-shrink-0 mt-0.5">
                                {index + 1}
                            </span>
                            <p className="text-sm font-medium">{insight}</p>
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* Total Predicted Spending Chart */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 mb-8"
            >
                <h3 className="text-xl font-bold text-slate-800 mb-6">Total Predicted Spending (Next 6 Months)</h3>
                <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="month" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                formatter={(value: number) => `$${value.toFixed(2)}`}
                            />
                            <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </motion.div>

            {/* Category Filter */}
            <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">Filter by Category</label>
                <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-stripe-500 bg-white"
                >
                    <option value="all">All Categories</option>
                    {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                    ))}
                </select>
            </div>

            {/* Predictions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPredictions.map((pred, index) => (
                    <motion.div
                        key={`${pred.month}-${pred.category}`}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05 }}
                        className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100 hover:shadow-xl transition-all"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div>
                                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">{pred.month}</p>
                                <h4 className="text-lg font-bold text-slate-800 mt-1">{pred.category}</h4>
                            </div>
                            {getTrendIcon(pred.trend)}
                        </div>

                        <div className="mb-4">
                            <p className="text-3xl font-bold text-stripe-600">${pred.predicted_amount.toFixed(2)}</p>
                            <p className="text-xs text-slate-400 mt-1">
                                Range: ${pred.lower_bound.toFixed(2)} - ${pred.upper_bound.toFixed(2)}
                            </p>
                        </div>

                        <div className="flex items-center justify-between">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getConfidenceColor(pred.confidence)}`}>
                                {pred.confidence.toUpperCase()} Confidence
                            </span>
                            <span className="text-xs text-slate-500 capitalize">{pred.trend} trend</span>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};
