import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Video, Mic, MicOff, VideoOff, MessageSquare, X, Sparkles } from 'lucide-react';

const WS_URL = 'ws://localhost:8000/ws/multimodal';

export const AIAssistantPage = ({ userId }: { userId: number }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [isVideoOn, setIsVideoOn] = useState(false);
    const [isAudioOn, setIsAudioOn] = useState(false);
    const [messages, setMessages] = useState<Array<{ type: 'user' | 'ai'; text: string }>>([]);
    const [streamingResponse, setStreamingResponse] = useState('');

    const ws = useRef<WebSocket | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const mediaStream = useRef<MediaStream | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const animationFrameRef = useRef<number>();

    const responseRef = useRef('');

    useEffect(() => {
        return () => {
            disconnectWebSocket();
            stopMediaStream();
        };
    }, []);

    const speechBuffer = useRef('');

    const connectWebSocket = () => {
        ws.current = new WebSocket(`${WS_URL}/${userId}`);

        ws.current.onopen = () => {
            console.log('WS Open');
            setIsConnected(true);
            // Send initial context
            ws.current?.send(JSON.stringify({
                type: 'set_context',
                user_data: {
                    total_spending: 2500,
                    top_category: 'Food',
                    active_goals: 3
                }
            }));
        };

        ws.current.onmessage = (event) => {
            const data = JSON.parse(event.data);

            if (data.type === 'response_chunk') {
                responseRef.current += data.text;
                setStreamingResponse(responseRef.current);

                // Streaming TTS Logic
                speechBuffer.current += data.text;
                // Regex for sentence endings (. ? ! followed by space or end)
                // Note: simplified regex, might fail on "Dr. Smith" etc, but good enough for demo
                const sentenceMatch = speechBuffer.current.match(/^(.+?([.?!]+))(\s+|$)/);
                if (sentenceMatch) {
                    const sentence = sentenceMatch[1];
                    speak(sentence.trim());
                    // Remove spoken sentence from buffer (keep the rest)
                    speechBuffer.current = speechBuffer.current.substring(sentenceMatch[0].length);
                }

            } else if (data.type === 'response_complete') {
                const messageToAdd = responseRef.current;
                setMessages(prev => [...prev, { type: 'ai' as const, text: messageToAdd }]);

                // Speak any remaining text in buffer (e.g. no final punctuation)
                if (speechBuffer.current.trim()) {
                    speak(speechBuffer.current.trim());
                }

                responseRef.current = '';
                speechBuffer.current = '';
                setStreamingResponse('');
            }
        };

        ws.current.onclose = (e) => {
            console.log('WS Close', e.code, e.reason);
            setIsConnected(false);
        };

        ws.current.onerror = (e) => {
            console.error('WS Error', e);
        };
    };

    const speak = (text: string) => {
        if (!isAudioOn) return;

        // Cancel any current speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        // Select a pleasant voice if available (optional optimization)
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha'));
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    };

    const disconnectWebSocket = () => {
        ws.current?.close();
        ws.current = null;
        setIsConnected(false);
        window.speechSynthesis.cancel();
    };

    const startMediaStream = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480 },
                audio: true
            });

            mediaStream.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }

            setIsVideoOn(true);
            setIsAudioOn(true);

            // Start sending video frames immediately
            captureAndSendFrames();

            // Attempt to setup MediaRecorder for audio
            try {
                let mimeType = 'audio/webm';
                if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
                    mimeType = 'audio/webm;codecs=opus';
                } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
                    mimeType = 'audio/mp4';
                }

                console.log('Using MediaRecorder mimeType:', mimeType);
                const mediaRecorder = new MediaRecorder(stream, { mimeType });
                mediaRecorderRef.current = mediaRecorder;

                mediaRecorder.ondataavailable = async (event) => {
                    if (event.data.size > 0 && ws.current?.readyState === WebSocket.OPEN && isAudioOn) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                            const base64Audio = (reader.result as string).split(',')[1];
                            // Send audio chunk
                            ws.current?.send(JSON.stringify({
                                type: 'process',
                                audio_chunk: base64Audio
                            }));
                        };
                        reader.readAsDataURL(event.data);
                    }
                };

                mediaRecorder.start(4000); // Send chunks every 4 seconds
            } catch (audioErr) {
                console.error('Audio recording setup failed (video only mode):', audioErr);
                setIsAudioOn(false);
            }

        } catch (error) {
            console.error('Error accessing media devices:', error);
            setIsVideoOn(false);
            setIsAudioOn(false);
        }
    };

    const stopMediaStream = () => {
        if (mediaStream.current) {
            mediaStream.current.getTracks().forEach(track => track.stop());
            mediaStream.current = null;
        }
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current = null;
        }
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
        setIsVideoOn(false);
        setIsAudioOn(false);
    };

    const captureAndSendFrames = () => {
        if (!videoRef.current || !ws.current || ws.current.readyState !== WebSocket.OPEN) return;

        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');

        const sendFrame = () => {
            if (ctx && videoRef.current && videoRef.current.readyState === 4) {
                // Only draw and send if video is ready (HAVE_ENOUGH_DATA)
                ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
                const imageData = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];

                ws.current?.send(JSON.stringify({
                    type: 'process',
                    video_frame: imageData
                }));
            }

            // Schedule next frame
            setTimeout(() => {
                if (ws.current?.readyState === WebSocket.OPEN) {
                    requestAnimationFrame(sendFrame);
                }
            }, 2000); // Send every 2 seconds
        };

        sendFrame();
    };

    const handleStartSession = () => {
        connectWebSocket();
        startMediaStream();
    };

    const handleEndSession = () => {
        disconnectWebSocket();
        stopMediaStream();
        setMessages([]);
        window.speechSynthesis.cancel();
    };

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-800 flex items-center">
                    <Sparkles className="mr-3 text-purple-500" size={32} />
                    AI Financial Assistant
                </h2>
                <p className="text-slate-500 mt-2">Real-time video chat with your AI financial advisor</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Video Feed */}
                <div className="lg:col-span-2">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-slate-900 rounded-3xl overflow-hidden shadow-2xl aspect-video relative"
                    >
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover"
                        />

                        {!isVideoOn && (
                            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-purple-900 to-indigo-900">
                                <div className="text-center">
                                    <VideoOff size={64} className="mx-auto mb-4 text-white/50" />
                                    <p className="text-white/70">Camera off</p>
                                </div>
                            </div>
                        )}

                        {/* Controls */}
                        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex items-center space-x-4">
                            {!isConnected ? (
                                <button
                                    onClick={handleStartSession}
                                    className="px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl font-semibold shadow-xl hover:shadow-2xl transition-all flex items-center space-x-2"
                                >
                                    <Video size={20} />
                                    <span>Start Session</span>
                                </button>
                            ) : (
                                <>
                                    <button
                                        onClick={() => setIsAudioOn(!isAudioOn)}
                                        className={`p-4 rounded-xl ${isAudioOn ? 'bg-white/20' : 'bg-red-500'} backdrop-blur-sm transition-all`}
                                    >
                                        {isAudioOn ? <Mic size={20} className="text-white" /> : <MicOff size={20} className="text-white" />}
                                    </button>
                                    <button
                                        onClick={handleEndSession}
                                        className="px-6 py-4 bg-red-600 text-white rounded-2xl font-semibold hover:bg-red-700 transition-all"
                                    >
                                        End Session
                                    </button>
                                </>
                            )}
                        </div>
                    </motion.div>
                </div>

                {/* Chat/Transcript */}
                <div className="lg:col-span-1">
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-white rounded-3xl shadow-xl p-6 h-[500px] flex flex-col"
                    >
                        <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
                            <MessageSquare className="mr-2 text-purple-500" size={24} />
                            Conversation
                        </h3>

                        <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                            {messages.map((msg, idx) => (
                                <div
                                    key={idx}
                                    className={`p-3 rounded-2xl ${msg.type === 'ai'
                                        ? 'bg-purple-50 border border-purple-200'
                                        : 'bg-slate-50 border border-slate-200'
                                        }`}
                                >
                                    <p className="text-sm text-slate-700">{msg.text}</p>
                                </div>
                            ))}

                            {streamingResponse && (
                                <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 animate-pulse">
                                    <p className="text-sm text-slate-700">{streamingResponse}</p>
                                </div>
                            )}
                        </div>

                        {isConnected && (
                            <div className="flex items-center space-x-2 text-sm text-green-600">
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                <span>AI Assistant Active</span>
                            </div>
                        )}
                    </motion.div>
                </div>
            </div>
        </div>
    );
};
