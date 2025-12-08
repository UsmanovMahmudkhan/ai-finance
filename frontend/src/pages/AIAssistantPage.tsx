import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Video, Mic, MicOff, VideoOff, MessageSquare, X, Sparkles } from 'lucide-react';

const WS_URL = 'ws://localhost:8000/ws/multimodal';

export const AIAssistantPage = ({ userId }: { userId: number }) => {
    const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'reconnecting'>('disconnected');
    const [isVideoOn, setIsVideoOn] = useState(false);
    const [isAudioOn, setIsAudioOn] = useState(false);
    const [messages, setMessages] = useState<Array<{ type: 'user' | 'ai'; text: string }>>([]);
    const [streamingResponse, setStreamingResponse] = useState('');
    const [error, setError] = useState<string | null>(null);

    // Derived state for backward compatibility and UI logic
    const isConnected = connectionStatus === 'connected';

    const ws = useRef<WebSocket | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const mediaStream = useRef<MediaStream | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const animationFrameRef = useRef<number>();
    // Use 'any' to avoid NodeJS namespace issues in browser environment if types are missing
    const heartbeatInterval = useRef<any>();
    const reconnectTimeout = useRef<any>();
    const reconnectAttempts = useRef(0);
    const MAX_RECONNECT_ATTEMPTS = 5;


    const responseRef = useRef('');
    const speechBuffer = useRef('');

    useEffect(() => {
        return () => {
            cleanupSession();
        };
    }, []);

    const cleanupSession = () => {
        disconnectWebSocket(true); // true = intentional disconnect
        stopMediaStream();
        if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
    };

    const speak = (text: string) => {
        // Check if audio is currently enabled (e.g., via a state variable or derived from mediaStream)
        // For now, we'll assume audio is always on if the session is active for TTS.
        // If you have a separate `isAudioOn` state for user control, you'd use it here.
        // if (!isAudioOn) return; // Uncomment if you re-introduce isAudioOn for TTS control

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

    const connectWebSocket = () => {
        if (ws.current?.readyState === WebSocket.OPEN) return;

        setConnectionStatus(prev => prev === 'reconnecting' ? 'reconnecting' : 'connecting');
        setError(null);

        ws.current = new WebSocket(`${WS_URL}/${userId}`);

        ws.current.onopen = () => {
            console.log('WS Open');
            setConnectionStatus('connected');
            reconnectAttempts.current = 0;
            startHeartbeat();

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
                handleStreamingTTS(data.text);
            } else if (data.type === 'response_complete') {
                const messageToAdd = responseRef.current;
                setMessages(prev => [...prev, { type: 'ai' as const, text: messageToAdd }]);

                // Speak any remaining text in buffer
                if (speechBuffer.current.trim()) {
                    speak(speechBuffer.current.trim());
                }

                responseRef.current = '';
                speechBuffer.current = '';
                setStreamingResponse('');
            } else if (data.type === 'pong') {
                // Heartbeat response, connection is healthy
            } else if (data.type === 'error') {
                console.error('AI Service Error:', data.message);
                setError(data.message);
            }
        };

        ws.current.onclose = (e) => {
            console.log('WS Close', e.code, e.reason);
            stopHeartbeat();

            // If strictly intentional disconnect, don't reconnect
            if (connectionStatus === 'disconnected') return;

            setConnectionStatus('disconnected');

            // Attempt reconnect if not normal closure
            if (e.code !== 1000 && reconnectAttempts.current < MAX_RECONNECT_ATTEMPTS) {
                const timeout = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 10000);
                console.log(`Reconnecting in ${timeout}ms... (Attempt ${reconnectAttempts.current + 1})`);
                setConnectionStatus('reconnecting');

                reconnectTimeout.current = setTimeout(() => {
                    reconnectAttempts.current++;
                    connectWebSocket();
                }, timeout);
            } else if (reconnectAttempts.current >= MAX_RECONNECT_ATTEMPTS) {
                setError("Unable to connect to AI service. Please try again later.");
            }
        };

        ws.current.onerror = (e) => {
            console.error('WS Error', e);
            // OnError usually precedes OnClose, so let OnClose handle the logic
        };
    };

    const startHeartbeat = () => {
        stopHeartbeat();
        heartbeatInterval.current = setInterval(() => {
            if (ws.current?.readyState === WebSocket.OPEN) {
                ws.current.send(JSON.stringify({ type: 'ping' }));
            }
        }, 30000); // 30s heartbeat
    };

    const stopHeartbeat = () => {
        if (heartbeatInterval.current) clearInterval(heartbeatInterval.current);
    };

    const handleStreamingTTS = (text: string) => {
        speechBuffer.current += text;
        const sentenceMatch = speechBuffer.current.match(/^(.+?([.?!]+))(\s+|$)/);
        if (sentenceMatch) {
            const sentence = sentenceMatch[1];
            speak(sentence.trim());
            speechBuffer.current = speechBuffer.current.substring(sentenceMatch[0].length);
        }
    };

    const disconnectWebSocket = (intentional = false) => {
        if (intentional) {
            setConnectionStatus('disconnected');
        }
        stopHeartbeat();
        ws.current?.close();
        ws.current = null;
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

                mediaRecorder.start(6000); // Send chunks every 6 seconds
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
            }, 10000); // Send every 10 seconds to avoid rate limits
        };

        sendFrame();
    };

    const handleStartSession = () => {
        connectWebSocket();
        startMediaStream();
    };

    const handleEndSession = () => {
        cleanupSession();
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
                                    disabled={connectionStatus === 'connecting' || connectionStatus === 'reconnecting'}
                                    className={`px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl font-semibold shadow-xl hover:shadow-2xl transition-all flex items-center space-x-2 ${(connectionStatus === 'connecting' || connectionStatus === 'reconnecting') ? 'opacity-70 cursor-not-allowed' : ''
                                        }`}
                                >
                                    {connectionStatus === 'reconnecting' ? (
                                        <>
                                            <Sparkles className="animate-spin" size={20} />
                                            <span>Reconnecting...</span>
                                        </>
                                    ) : connectionStatus === 'connecting' ? (
                                        <>
                                            <Sparkles className="animate-spin" size={20} />
                                            <span>Connecting...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Video size={20} />
                                            <span>Start Session</span>
                                        </>
                                    )}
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

                        {connectionStatus === 'connected' && (
                            <div className="flex items-center space-x-2 text-sm text-green-600">
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                <span>AI Assistant Active</span>
                            </div>
                        )}
                        {error && (
                            <div className="flex items-center space-x-2 text-sm text-red-600 mt-2">
                                <X size={16} />
                                <span>{error}</span>
                            </div>
                        )}
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

// Helper for UI to map status to legacy isConnected boolean
const useIsConnected = (status: string) => status === 'connected';
