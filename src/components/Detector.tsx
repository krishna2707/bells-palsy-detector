import { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';
import { useWebcam } from '../hooks/useWebcam';
import { useFaceLandmarker } from '../hooks/useFaceLandmarker';
import { computeAsymmetry } from '../utils/scoring';

export default function Detector() {
    const { videoRef, isReady, error } = useWebcam();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const { landmarker, isLoading, error: landmarkerError } = useFaceLandmarker();
    const [currentScore, setCurrentScore] = useState<any>(null);
    // Prediction loop
    useEffect(() => {
        let animationFrameId: number;
        let lastVideoTime = -1;

        async function predict() {
            if (videoRef.current && canvasRef.current && landmarker && isReady) {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                const ctx = canvas.getContext("2d");

                if (ctx) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;

                    let startTimeMs = performance.now();
                    if (lastVideoTime !== video.currentTime) {
                        lastVideoTime = video.currentTime;
                        const results = landmarker.detectForVideo(video, startTimeMs);

                        ctx.save();
                        ctx.clearRect(0, 0, canvas.width, canvas.height);

                        // Draw mesh
                        if (results.faceLandmarks && results.faceLandmarks.length > 0) {
                            const drawingUtils = new DrawingUtils(ctx);
                            for (const landmarks of results.faceLandmarks) {
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_TESSELATION, {
                                    color: "#C0C0C070",
                                    lineWidth: 1
                                });
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE, { color: "#FF3030" });
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LEFT_EYE, { color: "#30FF30" });
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, { color: "#E0E0E0" });
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LIPS, { color: "#E0E0E0" });
                            }

                            // Compute custom score
                            const scoreData = computeAsymmetry(results.faceLandmarks[0]);
                            setCurrentScore(scoreData);
                        }
                        ctx.restore();
                    }
                }
            }
            animationFrameId = requestAnimationFrame(predict);
        }

        if (isReady && landmarker) {
            predict();
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
        };
    }, [isReady, landmarker, videoRef]);

    if (error || landmarkerError) {
        return <div className="glass-card" style={{ borderColor: 'var(--danger)' }}>{error || landmarkerError}</div>;
    }

    return (
        <div className="flex-col w-full h-full gap-4 relative">
            <div className="relative w-full overflow-hidden rounded-xl" style={{ maxHeight: '60vh', minHeight: '60vh', backgroundColor: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center z-10" style={{ background: 'rgba(0,0,0,0.6)', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                        <div className="flex-col items-center text-center">
                            <div className="loader mx-auto mb-4" />
                            <p className="text-white">Loading AI Models...</p>
                        </div>
                    </div>
                )}
                <video
                    ref={videoRef}
                    className="camera-feed"
                    playsInline
                    style={{ transform: "scaleX(-1)" }}
                />
                <canvas
                    ref={canvasRef}
                    className="camera-feed"
                    style={{ transform: "scaleX(-1)", zIndex: 10, pointerEvents: 'none' }}
                />
            </div>

            {currentScore && (
                <div className="glass-card mt-4 flex justify-between items-center w-full">
                    <div>
                        <h3>Current Asymmetry</h3>
                        <div className="flex gap-4 mb-2 mt-2">
                            <span className="text-muted" style={{ fontSize: '0.9rem' }}>Eye: {currentScore.details.eye.toFixed(1)}%</span>
                            <span className="text-muted" style={{ fontSize: '0.9rem' }}>Brow: {currentScore.details.brow.toFixed(1)}%</span>
                            <span className="text-muted" style={{ fontSize: '0.9rem' }}>Mouth: {currentScore.details.mouth.toFixed(1)}%</span>
                            <span className="text-muted" style={{ fontSize: '0.9rem' }}>Cheek: {currentScore.details.cheek.toFixed(1)}%</span>
                        </div>
                    </div>
                    <div className="flex-col items-center text-center">
                        <div style={{ fontSize: '2.5rem', fontWeight: 700, color: currentScore.severity === 'Normal' ? 'var(--success)' : currentScore.severity === 'Mild' ? 'var(--warning)' : 'var(--danger)' }}>
                            {currentScore.score.toFixed(1)}%
                        </div>
                        <p className="text-muted" style={{ textTransform: 'uppercase', letterSpacing: 2, fontSize: '0.8rem' }}>{currentScore.severity}</p>
                    </div>
                </div>
            )}
        </div>
    );
}
