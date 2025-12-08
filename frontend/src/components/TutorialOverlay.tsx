import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, HelpCircle, Sparkles } from 'lucide-react';
import { tutorialSteps, TutorialStep } from '../config/tutorialSteps';

interface TutorialOverlayProps {
    isActive: boolean;
    onComplete: () => void;
    onSkip: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ isActive, onComplete, onSkip }) => {
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
    const navigate = useNavigate();
    const location = useLocation();
    const tooltipRef = useRef<HTMLDivElement>(null);

    const currentStep = tutorialSteps[currentStepIndex];

    useEffect(() => {
        if (!isActive) return;

        // Navigate to the step's route if specified
        if (currentStep.route && location.pathname !== currentStep.route) {
            navigate(currentStep.route);
        }

        let observer: ResizeObserver | null = null;
        let element: Element | null = null;

        const updateTarget = () => {
            if (currentStep.targetSelector) {
                element = document.querySelector(currentStep.targetSelector);
                if (element) {
                    const rect = element.getBoundingClientRect();
                    setTargetRect(rect);

                    // Only scroll if the element is not fully in view
                    const isInViewport = (
                        rect.top >= 0 &&
                        rect.left >= 0 &&
                        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
                        rect.right <= (window.innerWidth || document.documentElement.clientWidth)
                    );

                    if (!isInViewport) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                } else {
                    setTargetRect(null);
                }
            } else {
                setTargetRect(null);
            }
        };

        // Initial check
        // Small delay to allow for route transitions
        const initialTimer = setTimeout(() => {
            updateTarget();
            if (element) {
                observer = new ResizeObserver(updateTarget);
                observer.observe(element);
                observer.observe(document.body); // Also watch body for general layout shifts
            }
        }, 100);

        window.addEventListener('resize', updateTarget);
        window.addEventListener('scroll', updateTarget, true); // Capture scroll events

        return () => {
            clearTimeout(initialTimer);
            if (observer) observer.disconnect();
            window.removeEventListener('resize', updateTarget);
            window.removeEventListener('scroll', updateTarget, true);
        };
    }, [currentStepIndex, isActive, currentStep, navigate, location]);

    const handleNext = () => {
        if (currentStepIndex < tutorialSteps.length - 1) {
            setCurrentStepIndex(currentStepIndex + 1);
        } else {
            onComplete();
        }
    };

    const handlePrevious = () => {
        if (currentStepIndex > 0) {
            setCurrentStepIndex(currentStepIndex - 1);
        }
    };

    // Smart positioning logic
    const getTooltipPosition = () => {
        if (!targetRect || currentStep.position === 'center') {
            return {
                top: '50%',
                left: '50%',
                x: '-50%',
                y: '-50%'
            };
        }

        const tooltipWidth = 400; // Approximate width
        const tooltipHeight = 250; // Approximate height
        const offset = 24;
        const padding = 16;

        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        let pos = currentStep.position || 'bottom';

        // Check if preferred position fits, otherwise flip
        if (pos === 'bottom' && targetRect.bottom + tooltipHeight + offset > viewportHeight) pos = 'top';
        if (pos === 'top' && targetRect.top - tooltipHeight - offset < 0) pos = 'bottom';
        if (pos === 'right' && targetRect.right + tooltipWidth + offset > viewportWidth) pos = 'left';
        if (pos === 'left' && targetRect.left - tooltipWidth - offset < 0) pos = 'right';

        switch (pos) {
            case 'top':
                return {
                    top: targetRect.top - offset,
                    left: targetRect.left + targetRect.width / 2,
                    x: '-50%',
                    y: '-100%'
                };
            case 'bottom':
                return {
                    top: targetRect.bottom + offset,
                    left: targetRect.left + targetRect.width / 2,
                    x: '-50%',
                    y: '0%'
                };
            case 'left':
                return {
                    top: targetRect.top + targetRect.height / 2,
                    left: targetRect.left - offset,
                    x: '-100%',
                    y: '-50%'
                };
            case 'right':
                return {
                    top: targetRect.top + targetRect.height / 2,
                    left: targetRect.right + offset,
                    x: '0%',
                    y: '-50%'
                };
            default:
                return { top: '50%', left: '50%', x: '-50%', y: '-50%' };
        }
    };

    if (!isActive) return null;

    const tooltipPos = getTooltipPosition();
    const padding = 8;

    // SVG Mask dimensions
    const maskX = targetRect ? targetRect.left - padding : 0;
    const maskY = targetRect ? targetRect.top - padding : 0;
    const maskWidth = targetRect ? targetRect.width + padding * 2 : 0;
    const maskHeight = targetRect ? targetRect.height + padding * 2 : 0;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[9999] pointer-events-none">
                {/* SVG Overlay with Mask */}
                <svg className="absolute inset-0 w-full h-full pointer-events-auto">
                    <defs>
                        <mask id="tutorial-mask">
                            <rect x="0" y="0" width="100%" height="100%" fill="white" />
                            {targetRect && (
                                <motion.rect
                                    initial={false}
                                    animate={{
                                        x: maskX,
                                        y: maskY,
                                        width: maskWidth,
                                        height: maskHeight,
                                        rx: 12
                                    }}
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                    fill="black"
                                />
                            )}
                        </mask>
                    </defs>
                    <rect
                        x="0"
                        y="0"
                        width="100%"
                        height="100%"
                        fill="rgba(0, 0, 0, 0.7)"
                        mask="url(#tutorial-mask)"
                    />
                </svg>

                {/* Pulsing Beacon */}
                {targetRect && (
                    <motion.div
                        className="absolute border-2 border-stripe-400 rounded-xl pointer-events-none"
                        initial={false}
                        animate={{
                            top: maskY,
                            left: maskX,
                            width: maskWidth,
                            height: maskHeight,
                        }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    >
                        <motion.div
                            className="absolute inset-0 rounded-xl border-2 border-stripe-400"
                            animate={{
                                scale: [1, 1.2, 1],
                                opacity: [1, 0, 1]
                            }}
                            transition={{
                                duration: 2,
                                repeat: Infinity,
                                ease: "easeInOut"
                            }}
                        />
                    </motion.div>
                )}

                {/* Glassmorphism Tooltip */}
                <motion.div
                    key={currentStepIndex}
                    ref={tooltipRef}
                    initial={{ opacity: 0, scale: 0.9, y: 10 }}
                    animate={{
                        opacity: 1,
                        scale: 1,
                        y: 0,
                        top: tooltipPos.top,
                        left: tooltipPos.left,
                        x: tooltipPos.x,
                        y: tooltipPos.y
                    }}
                    exit={{ opacity: 0, scale: 0.9, y: 10 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="absolute pointer-events-auto w-full max-w-md"
                >
                    <div className="bg-white/90 backdrop-blur-xl border border-white/50 p-6 rounded-3xl shadow-2xl ring-1 ring-black/5">
                        {/* Close button */}
                        <button
                            onClick={onSkip}
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-100 rounded-full"
                        >
                            <X size={18} />
                        </button>

                        {/* Content */}
                        <div className="mb-6">
                            <div className="flex items-center mb-3">
                                <div className="bg-gradient-to-br from-stripe-500 to-purple-600 w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg mr-3">
                                    <Sparkles size={20} />
                                </div>
                                <h3 className="text-xl font-bold text-slate-800">{currentStep.title}</h3>
                            </div>
                            <p className="text-slate-600 leading-relaxed text-sm">{currentStep.description}</p>
                        </div>

                        {/* Progress Bar */}
                        <div className="mb-6">
                            <div className="flex justify-between text-xs font-medium text-slate-500 mb-2">
                                <span>Step {currentStepIndex + 1} of {tutorialSteps.length}</span>
                                <span>{Math.round(((currentStepIndex + 1) / tutorialSteps.length) * 100)}%</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <motion.div
                                    className="h-full bg-gradient-to-r from-stripe-500 to-purple-500 rounded-full"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${((currentStepIndex + 1) / tutorialSteps.length) * 100}%` }}
                                    transition={{ duration: 0.5 }}
                                />
                            </div>
                        </div>

                        {/* Navigation */}
                        <div className="flex justify-between items-center">
                            <button
                                onClick={handlePrevious}
                                disabled={currentStepIndex === 0}
                                className="px-4 py-2 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center text-sm font-medium"
                            >
                                <ChevronLeft size={16} className="mr-1" />
                                Back
                            </button>

                            <button
                                onClick={handleNext}
                                className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-semibold hover:bg-slate-800 hover:shadow-lg hover:-translate-y-0.5 transition-all flex items-center text-sm group"
                            >
                                {currentStepIndex === tutorialSteps.length - 1 ? 'Finish' : 'Next'}
                                {currentStepIndex < tutorialSteps.length - 1 && (
                                    <ChevronRight size={16} className="ml-1 group-hover:translate-x-0.5 transition-transform" />
                                )}
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};
