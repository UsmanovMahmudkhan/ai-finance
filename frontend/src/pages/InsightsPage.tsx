import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCategorySpending, getSuggestions } from '../api';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Lightbulb, TrendingUp, DollarSign } from 'lucide-react';

const COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#3b82f6'];

export const InsightsPage = ({ userId }: { userId: number }) => {
    const navigate = useNavigate();
    const [categories, setCategories] = useState<any[]>([]);
    const [suggestions, setSuggestions] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            getCategorySpending(userId),
            getSuggestions(userId)
        ]).then(([catData, suggData]) => {
            setCategories(catData);
            setSuggestions(suggData);
            setLoading(false);
        }).catch(console.error);
    }, [userId]);

    const handleCategoryClick = (category: string) => {
        navigate(`/category-trends?category=${encodeURIComponent(category)}`);
    };

    if (loading) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-stripe-500"></div>
        </div>
    );

    return (
        <div className="p-6 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Category Breakdown */}
            <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
            >
                <h3 className="text-2xl font-bold text-slate-800 mb-6 flex items-center">
                    <TrendingUp className="mr-2 text-stripe-500" />
                    Spending by Category
                </h3>
                <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={categories}
                                cx="50%"
                                cy="50%"
                                innerRadius={80}
                                outerRadius={140}
                                paddingAngle={5}
                                dataKey="total"
                                nameKey="category"
                                onClick={(data) => handleCategoryClick(data.category)}
                                style={{ cursor: 'pointer' }}
                            >
                                {categories.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <p className="text-sm text-slate-500 text-center mt-4">Click on a category to view detailed trends</p>
            </motion.div>

            {/* AI Suggestions */}
            <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
            >
                <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-8 rounded-3xl shadow-xl text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                    <h3 className="text-2xl font-bold mb-4 flex items-center relative z-10">
                        <Lightbulb className="mr-2 text-yellow-300" />
                        AI Financial Advisor
                    </h3>
                    <p className="text-indigo-100 mb-6 relative z-10">
                        {suggestions?.analysis || "Analyzing your spending patterns..."}
                    </p>

                    <div className="space-y-4 relative z-10">
                        {suggestions?.tips?.map((tip: string, index: number) => (
                            <div key={index} className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/20 flex items-start">
                                <span className="bg-white/20 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mr-3 flex-shrink-0 mt-0.5">
                                    {index + 1}
                                </span>
                                <p className="text-sm font-medium">{tip}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100">
                    <h4 className="font-bold text-slate-700 mb-4 flex items-center">
                        <DollarSign className="mr-2 text-green-500" />
                        Quick Stats
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 rounded-2xl">
                            <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Top Category</p>
                            <p className="text-lg font-bold text-slate-800 mt-1">
                                {categories.length > 0 ? categories.reduce((prev, current) => (prev.total > current.total) ? prev : current).category : 'N/A'}
                            </p>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-2xl">
                            <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Total Tracked</p>
                            <p className="text-lg font-bold text-slate-800 mt-1">
                                ${categories.reduce((sum, item) => sum + item.total, 0).toFixed(2)}
                            </p>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};
