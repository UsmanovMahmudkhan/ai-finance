import React, { useState, useEffect } from 'react';
import { getGoals, generateGoals, createGoal, Goal } from '../api';
import { motion } from 'framer-motion';
import { Target, TrendingUp, Sparkles, Plus, Info, Upload } from 'lucide-react';

export const GoalsPage = ({ userId }: { userId: number }) => {
    const [goals, setGoals] = useState<Goal[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        loadGoals();
    }, [userId]);

    const loadGoals = () => {
        getGoals(userId).then(setGoals).catch(console.error).finally(() => setLoading(false));
    };

    const handleGenerateGoals = async () => {
        setGenerating(true);
        try {
            const result = await generateGoals(userId);
            if (result.goals) {
                for (const goalData of result.goals) {
                    await createGoal(userId, {
                        ...goalData,
                        currentAmount: 0,
                        status: 'ACTIVE' as const
                    });
                }
                loadGoals();
            }
        } catch (error) {
            console.error(error);
        } finally {
            setGenerating(false);
        }
    };

    const getProgress = (goal: Goal) => {
        return Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
    };

    if (loading) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-stripe-500"></div>
        </div>
    );

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-slate-800 flex items-center">
                        <Target className="mr-3 text-stripe-500" />
                        Savings Goals
                    </h2>
                    <p className="text-slate-500 mt-2">Track your progress toward financial freedom</p>
                </div>
                <button
                    onClick={handleGenerateGoals}
                    disabled={generating}
                    className="px-6 py-3 bg-gradient-to-r from-stripe-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all flex items-center space-x-2 disabled:opacity-50"
                >
                    <Sparkles size={20} />
                    <span>{generating ? 'Generating...' : 'AI Generate Goals'}</span>
                </button>
            </div>

            {/* Informational Banner */}
            {goals.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-5"
                >
                    <div className="flex items-start space-x-3">
                        <div className="bg-blue-500 rounded-full p-2 flex-shrink-0">
                            <Info size={20} className="text-white" />
                        </div>
                        <div className="flex-1">
                            <h4 className="font-bold text-blue-900 mb-1">How Goal Tracking Works</h4>
                            <p className="text-sm text-blue-700 leading-relaxed">
                                Your goals update automatically when you upload receipts! The <strong>current amount</strong> shows your spending this month in each category.
                                Upload receipts to track your progress toward staying within your budget targets.
                            </p>
                            <div className="mt-3 flex items-center space-x-2 text-xs text-blue-600">
                                <Upload size={14} />
                                <span className="font-medium">Upload receipts → Goals update automatically</span>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}

            {goals.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl shadow-lg border border-slate-100">
                    <div className="w-24 h-24 bg-stripe-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Target className="text-stripe-500" size={40} />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-700 mb-2">No goals yet</h3>
                    <p className="text-slate-500 mb-6">Let AI create personalized savings goals for you</p>
                    <button
                        onClick={handleGenerateGoals}
                        disabled={generating}
                        className="px-6 py-3 bg-stripe-500 text-white rounded-xl font-semibold hover:bg-stripe-600 transition-colors inline-flex items-center space-x-2"
                    >
                        <Plus size={20} />
                        <span>Create Goals</span>
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {goals.map((goal, index) => (
                        <motion.div
                            key={goal.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100 hover:shadow-xl transition-all"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex-1">
                                    <h3 className="font-bold text-slate-800 text-lg mb-1">{goal.title}</h3>
                                    <span className="text-xs px-2 py-1 bg-stripe-100 text-stripe-600 rounded-full font-medium">
                                        {goal.category}
                                    </span>
                                </div>
                                <TrendingUp className="text-green-500" size={24} />
                            </div>

                            <div className="mb-4">
                                <div className="flex justify-between text-sm mb-2">
                                    <span className="text-slate-500">Progress</span>
                                    <span className="font-bold text-stripe-600">{getProgress(goal).toFixed(0)}%</span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${getProgress(goal)}%` }}
                                        transition={{ duration: 1, delay: index * 0.1 + 0.3 }}
                                        className="h-full bg-gradient-to-r from-stripe-500 to-purple-500 rounded-full"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-between items-baseline mb-2">
                                <div>
                                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Spent This Month</p>
                                    <span className="text-2xl font-bold text-slate-800">
                                        ${goal.currentAmount.toFixed(2)}
                                    </span>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Budget Target</p>
                                    <span className="text-sm text-slate-600 font-semibold">
                                        ${goal.targetAmount.toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            <div className="text-xs text-slate-400 mt-4 pt-3 border-t border-slate-100">
                                <div className="flex justify-between">
                                    <span>Deadline:</span>
                                    <span className="font-medium">{new Date(goal.deadline).toLocaleDateString()}</span>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
};
