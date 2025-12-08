import React, { useState, useCallback, useRef } from 'react';
import { Upload, X, FileText, CheckCircle, AlertCircle, Loader2, Camera } from 'lucide-react';
import { uploadReceipt } from '../api';
import { motion, AnimatePresence } from 'framer-motion';

interface ReceiptUploadProps {
    userId: number;
    onUploadSuccess: () => void;
}

export const ReceiptUpload: React.FC<ReceiptUploadProps> = ({ userId, onUploadSuccess }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setIsDragging(true);
        } else if (e.type === 'dragleave') {
            setIsDragging(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
            setError(null);
        }
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setError(null);
        }
    };

    const handleCameraCapture = () => {
        cameraInputRef.current?.click();
    };

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);
        setError(null);
        try {
            await uploadReceipt(userId, file);
            setSuccess(true);
            setFile(null);
            onUploadSuccess();
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            setError('Failed to upload receipt. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-xl mx-auto"
        >
            <div
                className="glass-card rounded-3xl p-8 border border-white/20 shadow-xl relative overflow-hidden"
                data-tutorial="upload-area"
            >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-stripe-300 via-stripe-500 to-stripe-300 opacity-50" />

                <div className="text-center mb-8">
                    <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600">
                        Upload Receipt
                    </h2>
                    <p className="text-slate-500 mt-2">Drag & drop or select your receipt image</p>
                </div>

                <AnimatePresence mode='wait'>
                    {!file ? (
                        <motion.div
                            key="dropzone"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            className={`
                                relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300
                                ${isDragging
                                    ? 'border-stripe-500 bg-stripe-50/50 scale-[1.02]'
                                    : 'border-slate-200 hover:border-stripe-400 hover:bg-slate-50/50'
                                }
                            `}
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input
                                ref={fileInputRef}
                                id="file-upload"
                                type="file"
                                className="hidden"
                                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/heic,.jpeg,.jpg,.png,.gif,.webp,.heic"
                                onChange={handleFileSelect}
                            />
                            <input
                                ref={cameraInputRef}
                                type="file"
                                className="hidden"
                                accept="image/*"
                                capture="environment"
                                onChange={handleFileSelect}
                            />
                            <div className="w-16 h-16 bg-stripe-100 text-stripe-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                                <Upload size={28} />
                            </div>
                            <p className="text-slate-600 font-medium">Click to upload or drag and drop</p>
                            <p className="text-slate-400 text-sm mt-1">PNG, JPG, GIF up to 10MB</p>

                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleCameraCapture();
                                }}
                                className="mt-4 px-4 py-2 bg-white border-2 border-stripe-300 text-stripe-600 rounded-xl font-medium hover:bg-stripe-50 transition-all flex items-center space-x-2 mx-auto"
                            >
                                <Camera size={20} />
                                <span>Take Photo</span>
                            </button>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="file-selected"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="bg-slate-50 rounded-2xl p-4 border border-slate-200"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm border border-slate-100">
                                        <FileText className="text-stripe-500" size={20} />
                                    </div>
                                    <div className="text-left">
                                        <p className="text-sm font-semibold text-slate-700 truncate max-w-[200px]">{file.name}</p>
                                        <p className="text-xs text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setFile(null)}
                                    className="p-2 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <button
                                onClick={handleUpload}
                                disabled={uploading}
                                className={`
                                    w-full py-3 rounded-xl font-semibold text-white shadow-lg shadow-stripe-500/20 
                                    flex items-center justify-center space-x-2 transition-all duration-300
                                    ${uploading
                                        ? 'bg-slate-400 cursor-not-allowed'
                                        : 'bg-gradient-to-r from-stripe-600 to-stripe-500 hover:from-stripe-500 hover:to-stripe-400 hover:shadow-stripe-500/30 active:scale-[0.98]'
                                    }
                                `}
                            >
                                {uploading ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} />
                                        <span>Processing...</span>
                                    </>
                                ) : (
                                    <>
                                        <Upload size={20} />
                                        <span>Process Receipt</span>
                                    </>
                                )}
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                <AnimatePresence>
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 p-3 bg-red-50 text-red-600 rounded-xl flex items-center text-sm border border-red-100"
                        >
                            <AlertCircle size={16} className="mr-2 flex-shrink-0" />
                            {error}
                        </motion.div>
                    )}

                    {success && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 p-3 bg-green-50 text-green-600 rounded-xl flex items-center text-sm border border-green-100"
                        >
                            <CheckCircle size={16} className="mr-2 flex-shrink-0" />
                            Receipt uploaded successfully!
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
};
