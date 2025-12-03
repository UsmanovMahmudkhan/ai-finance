import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { getSpending } from '../api';
import { motion } from 'framer-motion';

export const AnalyticsPage = ({ userId }: { userId: number }) => {
    const [period, setPeriod] = useState<'day' | 'month' | 'year'>('month');
    const [data, setData] = useState<any[]>([]);

    useEffect(() => {
        getSpending(userId, period).then(setData).catch(console.error);
    }, [userId, period]);

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-bold text-slate-800">Spending Trends</h2>
                <div className="flex space-x-2 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                    {(['day', 'month', 'year'] as const).map((p) => (
                        <button
                            key={p}
                            onClick={() => setPeriod(p)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${period === p
                                    ? 'bg-stripe-500 text-white shadow-md'
                                    : 'text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            {p.charAt(0).toUpperCase() + p.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 h-[500px]"
            >
                <ResponsiveContainer width="100%" height="100%">
                    {period === 'month' ? (
                        <LineChart data={data}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="month" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                            />
                            <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, fill: '#6366f1' }} activeDot={{ r: 8 }} />
                        </LineChart>
                    ) : (
                        <BarChart data={data}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey={period === 'day' ? 'date' : 'year'} stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip
                                cursor={{ fill: '#f8fafc' }}
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                            />
                            <Bar dataKey="total" fill="#6366f1" radius={[8, 8, 0, 0]} />
                        </BarChart>
                    )}
                </ResponsiveContainer>
            </motion.div>
        </div>
    );
};
