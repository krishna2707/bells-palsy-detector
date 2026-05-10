import { useEffect, useRef, useState } from 'react';

export function useWebcam() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [isReady, setIsReady] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let activeStream: MediaStream | null = null;

        async function setupCamera() {
            try {
                const streamInfo = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                        facingMode: 'user'
                    },
                    audio: false
                });

                activeStream = streamInfo;
                setStream(streamInfo);

                if (videoRef.current) {
                    videoRef.current.srcObject = streamInfo;
                    videoRef.current.onloadedmetadata = () => {
                        videoRef.current?.play();
                        setIsReady(true);
                    };
                }
            } catch (err) {
                console.error('Error accessing webcam:', err);
                setError('Failed to access webcam. Please ensure permissions are granted.');
            }
        }

        setupCamera();

        return () => {
            if (activeStream) {
                activeStream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    return { videoRef, stream, isReady, error };
}
