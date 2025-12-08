import React, { useEffect, useRef, useState } from 'react';

type AssistantMessage = {
    id: string;
    role: 'user' | 'assistant' | 'system';
    text: string;
    final?: boolean;
};

const ASSISTANT_WS_URL = 'ws://localhost:8000/ws/multimodal/1'; // multimodal AI endpoint

export const AssistantVideoChat: React.FC = () => {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const [connected, setConnected] = useState(false);
    const [inputText, setInputText] = useState('');
    const [messages, setMessages] = useState<AssistantMessage[]>([]);
    const [isSendingMedia, setIsSendingMedia] = useState(false);
    const responseRef = useRef<string>('');

    // Setup camera + mic
    useEffect(() => {
        const setupMedia = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true,
                });
                mediaStreamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err) {
                console.error('Error accessing camera/mic', err);
            }
        };
        setupMedia();

        return () => {
            mediaStreamRef.current?.getTracks().forEach(t => t.stop());
        };
    }, []);

    // Connect WebSocket
    useEffect(() => {
        const ws = new WebSocket(ASSISTANT_WS_URL);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log('WS Open');
            setConnected(true);
            // Send initial context
            ws.send(JSON.stringify({
                type: 'set_context',
                user_data: {
                    total_spending: 2500,
                    top_category: 'Food',
                    active_goals: 3
                }
            }));
        };

        ws.onclose = (event) => {
            console.log('WS Close', event.code, event.reason);
            setConnected(false);
        };

        ws.onerror = (e) => {
            console.error('WebSocket error observed:', e);
        };

        ws.onmessage = (event) => {
            if (typeof event.data === 'string') {
                try {
                    const data = JSON.parse(event.data);

                    if (data.type === 'connected') {
                        setMessages(prev => [
                            ...prev,
                            {
                                id: `${Date.now()}-${Math.random()}`,
                                role: 'system',
                                text: data.message || 'Connected to AI assistant',
                                final: true,
                            },
                        ]);
                    } else if (data.type === 'response_chunk') {
                        // Accumulate response chunks
                        responseRef.current += data.text;
                    } else if (data.type === 'response_complete') {
                        // Add complete response to messages
                        if (responseRef.current.trim()) {
                            setMessages(prev => [
                                ...prev,
                                {
                                    id: `${Date.now()}-${Math.random()}`,
                                    role: 'assistant',
                                    text: responseRef.current.trim(),
                                    final: true,
                                },
                            ]);
                        }
                        responseRef.current = '';
                    } else if (data.type === 'error') {
                        setMessages(prev => [
                            ...prev,
                            {
                                id: `${Date.now()}-${Math.random()}`,
                                role: 'system',
                                text: data.message ?? 'Assistant error',
                                final: true,
                            },
                        ]);
                    }
                } catch (e) {
                    console.warn('Non-JSON assistant message', event.data);
                }
            }
        };

        return () => {
            ws.close();
        };
    }, []);

    // Simple periodic video frame capture -> send to server as base64 image
    useEffect(() => {
        if (!connected) return;

        let intervalId: number | null = null;

        const startSendingFrames = () => {
            if (!videoRef.current) return;
            const video = videoRef.current;
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            intervalId = window.setInterval(() => {
                if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
                canvas.width = video.videoWidth || 640;
                canvas.height = video.videoHeight || 360;
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(
                    blob => {
                        if (!blob) return;
                        const reader = new FileReader();
                        reader.onloadend = () => {
                            const base64 = (reader.result as string).split(',')[1];
                            const payload = {
                                type: 'process',
                                video_frame: base64,
                            };
                            wsRef.current?.send(JSON.stringify(payload));
                        };
                        reader.readAsDataURL(blob);
                    },
                    'image/jpeg',
                    0.6,
                );
            }, 1200); // ~1 frame per 1.2s to keep bandwidth reasonable
        };

        startSendingFrames();
        setIsSendingMedia(true);

        return () => {
            if (intervalId !== null) {
                window.clearInterval(intervalId);
            }
            setIsSendingMedia(false);
        };
    }, [connected]);

    const sendText = () => {
        if (!inputText.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        const content = inputText.trim();
        setMessages(prev => [
            ...prev,
            {
                id: `${Date.now()}-${Math.random()}`,
                role: 'user',
                text: content,
                final: true,
            },
        ]);
        wsRef.current.send(
            JSON.stringify({
                type: 'process',
                text: content,
            }),
        );
        setInputText('');
    };

    const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            sendText();
        }
    };

    return (
        <div className="grid md:grid-cols-[2fr,3fr] gap-6 items-start">
            <div className="space-y-4">
                <div className="relative rounded-2xl overflow-hidden bg-black shadow-lg border border-slate-800/60">
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-64 object-cover"
                    />
                    <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/60 text-xs text-slate-100 flex items-center space-x-2">
                        <span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
                        <span>{connected ? 'Assistant connected' : 'Connecting...'}</span>
                    </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                    This multimodal assistant watches your camera feed and listens to your questions in real time.
                    Keep questions short and clear so responses stay natural for text-to-speech.
                </p>
                <div className="flex items-center space-x-2 text-xs text-slate-500">
                    <span className={`h-2 w-2 rounded-full ${isSendingMedia ? 'bg-emerald-400' : 'bg-slate-400'}`} />
                    <span>Streaming video frames over a secure WebSocket</span>
                </div>
            </div>

            <div className="flex flex-col h-[400px] bg-white/70 backdrop-blur border border-slate-200 rounded-2xl shadow-lg">
                <div className="flex-1 overflow-y-auto px-4 pt-4 space-y-3">
                    {messages.map(m => (
                        <div
                            key={m.id}
                            className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${m.role === 'user'
                                ? 'ml-auto bg-stripe-500 text-white'
                                : m.role === 'assistant'
                                    ? 'mr-auto bg-slate-100 text-slate-900'
                                    : 'mx-auto bg-amber-50 text-amber-800 text-xs'
                                }`}
                        >
                            {m.text}
                        </div>
                    ))}
                    {messages.length === 0 && (
                        <div className="h-full flex items-center justify-center text-sm text-slate-500">
                            Ask something like “What do you see on my desk?” or “Help me compare these receipts.”
                        </div>
                    )}
                </div>
                <div className="border-t border-slate-200 px-3 py-2 flex items-center space-x-2 bg-white/80 rounded-b-2xl">
                    <input
                        type="text"
                        value={inputText}
                        onChange={e => setInputText(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Type to talk with the assistant..."
                        className="flex-1 px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-stripe-400 focus:border-transparent bg-white"
                    />
                    <button
                        onClick={sendText}
                        className="px-3 py-2 rounded-xl bg-stripe-500 text-white text-sm font-medium hover:bg-stripe-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={!connected || !inputText.trim()}
                    >
                        Send
                    </button>
                </div>
            </div>
        </div>
    );
};


