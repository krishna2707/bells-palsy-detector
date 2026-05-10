import { useState, useEffect, useRef } from 'react';
import { Activity, CheckCircle2, Play, Square } from 'lucide-react';
import { useWebcam } from '../hooks/useWebcam';
import { useFaceLandmarker } from '../hooks/useFaceLandmarker';
import { evaluateExerciseSignal } from '../utils/scoring';
import { FaceLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';

const EXERCISES = [
    { id: 'eyebrow_raise', name: 'Eyebrow Raise', reps: 10, hold: 3, signal: 'Brow height > threshold', threshold: 0.7 },
    { id: 'eye_blink', name: 'Forced Eye Blink', reps: 15, hold: 1, signal: 'Eyelid distance < threshold', threshold: 0.7 },
    { id: 'cheek_puff', name: 'Cheek Puff', reps: 10, hold: 5, signal: 'Cheek width ratio', threshold: 0.7 },
    { id: 'smile', name: 'Smile / Snarl', reps: 10, hold: 3, signal: 'Mouth corner displacement', threshold: 0.7 },
    { id: 'whistle', name: 'Whistle Shape', reps: 10, hold: 3, signal: 'Lip aperture ratio', threshold: 0.7 },
    { id: 'nose_wrinkle', name: 'Nose Wrinkle', reps: 10, hold: 2, signal: 'Nose/lip compression', threshold: 0.7 }
];

function ActiveExerciseScreen({ exerciseId, onBack }: { exerciseId: string, onBack: () => void }) {
    const selectedExercise = EXERCISES.find(e => e.id === exerciseId);
    const [sessionActive, setSessionActive] = useState(false);
    const [repsDone, setRepsDone] = useState(0);
    const [signalStrength, setSignalStrength] = useState(0);
    const [isHolding, setIsHolding] = useState(false);

    const { videoRef, isReady, error: webcamError } = useWebcam();
    const { landmarker, isLoading, error: aiError } = useFaceLandmarker();

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const holdStartTimeRef = useRef<number | null>(null);
    const lastRepTimeRef = useRef<number>(0);
    const lastUIUpdateTimeRef = useRef<number>(0);

    const toggleSession = () => {
        if (!sessionActive) {
            setRepsDone(0);
            setSignalStrength(0);
            setIsHolding(false);
            holdStartTimeRef.current = null;
            setSessionActive(true);
        } else {
            setSessionActive(false);
        }
    };

    // Prediction Loop
    useEffect(() => {
        let animationFrameId: number;
        let lastVideoTime = -1;

        async function predict() {
            if (sessionActive && selectedExercise && videoRef.current && canvasRef.current && landmarker && isReady) {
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

                        if (results.faceLandmarks && results.faceLandmarks.length > 0) {
                            const landmarks = results.faceLandmarks[0];
                            const drawingUtils = new DrawingUtils(ctx);

                            const currentlyHolding = holdStartTimeRef.current !== null;
                            const highlightColor = currentlyHolding ? "#30FF30" : "#E0E0E0";
                            drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_TESSELATION, { color: "#C0C0C040", lineWidth: 1 });
                            if (exerciseId === 'smile' || exerciseId === 'whistle') {
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LIPS, { color: highlightColor, lineWidth: 3 });
                            } else if (exerciseId === 'eye_blink' || exerciseId === 'eyebrow_raise') {
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE, { color: highlightColor, lineWidth: 3 });
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LEFT_EYE, { color: highlightColor, lineWidth: 3 });
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW, { color: highlightColor, lineWidth: 3 });
                                drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW, { color: highlightColor, lineWidth: 3 });
                            }

                            let rawSig = evaluateExerciseSignal(exerciseId, landmarks);
                            // Avoid floating point jitter
                            const sig = Math.max(0, Math.min(1.0, rawSig));

                            const now = Date.now();
                            if (now - lastUIUpdateTimeRef.current > 150) { // Throttle react updates
                                setSignalStrength(sig);
                                lastUIUpdateTimeRef.current = now;
                            }

                            const targetThreshold = selectedExercise.threshold || 0.5;

                            if (sig > targetThreshold) {
                                if (!holdStartTimeRef.current) {
                                    holdStartTimeRef.current = now;
                                    // only setState if changed
                                    setIsHolding(true);
                                } else {
                                    const holdDuration = (now - holdStartTimeRef.current) / 1000;
                                    if (holdDuration >= selectedExercise.hold) {
                                        if (now - lastRepTimeRef.current > 2000) {
                                            setRepsDone(r => Math.min(r + 1, selectedExercise.reps));
                                            lastRepTimeRef.current = now;
                                            holdStartTimeRef.current = null;
                                            setIsHolding(false);
                                        }
                                    }
                                }
                            } else {
                                // Add a tiny 200ms grace period so tracking flicker doesn't instant-kill the hold
                                if (holdStartTimeRef.current && (now - holdStartTimeRef.current > 200)) {
                                    holdStartTimeRef.current = null;
                                    setIsHolding(false);
                                }
                            }
                        } else {
                            // No face detected, reset holding just in case
                            holdStartTimeRef.current = null;
                            if (isHolding) setIsHolding(false);
                        }
                        ctx.restore();
                    }
                }
            }
            animationFrameId = requestAnimationFrame(predict);
        }

        if (sessionActive && isReady && landmarker) {
            predict();
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            holdStartTimeRef.current = null;
        };
    }, [sessionActive, exerciseId, isReady, landmarker, videoRef, selectedExercise]); // Note: removed isHolding from dependencies to prevent re-instantiating the loop

    return (
        <div className="flex-col w-full gap-4 mt-4 relative">
            <button className="btn btn-outline mb-4 w-fit" onClick={onBack}>
                &larr; Back to Exercises
            </button>
            <div className="glass-card flex-col gap-4">
                <h2>{selectedExercise?.name}</h2>
                <div className="flex gap-4 mb-4">
                    <span className="glass-card px-4 py-2" style={{ borderRadius: 8 }}>{selectedExercise?.reps} Target Reps</span>
                    <span className="glass-card px-4 py-2" style={{ borderRadius: 8 }}>{selectedExercise?.hold}s Target Hold</span>
                </div>

                <div className="flex" style={{ flexDirection: 'column', gap: '1rem', width: '100%' }}>
                    <div className="glass-card exercise-viewport">

                        {(webcamError || aiError) ? (
                            <div className="overlay-full">
                                <div className="text-danger mb-2">Error Accessing Required Hardware/Models</div>
                                <p className="text-muted text-sm">{webcamError || aiError}</p>
                            </div>
                        ) : null}

                        {!sessionActive && !(webcamError || aiError) && (
                            <div className="overlay-full">
                                <Activity size={48} color="rgba(255,255,255,0.7)" style={{ marginBottom: '1rem' }} />
                                <p style={{ color: "white" }}>Ensure your face is clearly visible.<br />Click 'Start Session' to begin tracking.</p>
                            </div>
                        )}

                        {isLoading && sessionActive && (
                            <div className="overlay-full" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
                                <div className="loader mb-4" />
                                <span style={{ color: "white" }}>Warming up AI...</span>
                            </div>
                        )}

                        <video
                            ref={videoRef}
                            className="camera-feed"
                            playsInline
                            style={{ transform: "scaleX(-1)", opacity: 0.6, visibility: sessionActive ? 'visible' : 'hidden' }}
                        />

                        {sessionActive && (
                            <canvas
                                ref={canvasRef}
                                className="camera-feed"
                                style={{ transform: "scaleX(-1)", zIndex: 10, pointerEvents: 'none' }}
                            />
                        )}

                        {sessionActive && !isLoading && (
                            <>
                                <div className="tracking-badge">
                                    <div className="pulse-dot" style={{ backgroundColor: isHolding ? '#34d399' : '#fbbf24' }} />
                                    {isHolding ? 'GOOD HOLD' : 'LIVE TRACKING'}
                                </div>

                                <div className="hud-bottom">
                                    <div className="flex justify-between items-center" style={{ marginBottom: '0.5rem' }}>
                                        <div className="rep-counter">
                                            {repsDone} / {selectedExercise?.reps}
                                        </div>
                                        {isHolding && (
                                            <span className="text-emerald" style={{ animation: 'simple-pulse 1s infinite', fontWeight: 'bold' }}>Keep Holding!</span>
                                        )}
                                    </div>

                                    <div className="progress-bar-container">
                                        <div
                                            className="progress-bar-threshold"
                                            style={{ width: `${(selectedExercise?.threshold || 0.5) * 100}%` }}
                                        />
                                        <div
                                            className="progress-bar-fill"
                                            style={{ width: `${Math.min(100, signalStrength * 100)}%` }}
                                        />
                                    </div>
                                    <div className="flex justify-between text-muted" style={{ fontSize: '0.75rem' }}>
                                        <span>Signal: {Math.round(signalStrength * 100)}</span>
                                        <span>Target Threshold is Marked <span className="text-amber">Orange</span></span>
                                    </div>

                                    {repsDone >= (selectedExercise?.reps || 0) && (
                                        <div className="flex justify-center items-center gap-2" style={{ marginTop: '0.5rem', backgroundColor: 'rgba(52, 211, 153, 0.2)', padding: '0.5rem', borderRadius: '4px', color: '#34d399', fontWeight: 'bold' }}>
                                            <CheckCircle2 /> Goal Reached!
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                <div className="flex justify-center mt-6 border-t border-white/10 pt-6">
                    <button onClick={toggleSession} className={`btn ${sessionActive ? 'btn-outline bg-red-500/10 text-red-400 border-red-500/20' : 'btn-primary'}`}>
                        {sessionActive ? <><Square size={20} /> Pause Session</> : <><Play size={20} /> Start Session</>}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function ExerciseModule() {
    const [activeExercise, setActiveExercise] = useState<string | null>(null);

    return (
        <div className="w-full h-full flex flex-col gap-4">
            {!activeExercise ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 w-full">
                    {EXERCISES.map(ex => (
                        <div
                            key={ex.id}
                            className="glass-card flex flex-col items-center justify-between gap-4 cursor-pointer hover:bg-white/5 transition-all"
                            onClick={() => setActiveExercise(ex.id)}
                        >
                            <Activity size={32} color="var(--secondary-color)" />
                            <h3 className="text-center">{ex.name}</h3>
                            <p className="text-muted text-center text-sm">{ex.reps} Reps • {ex.hold}s Hold</p>
                            <button className="btn btn-outline w-full mt-2">Select Exercise</button>
                        </div>
                    ))}
                </div>
            ) : (
                <ActiveExerciseScreen exerciseId={activeExercise} onBack={() => setActiveExercise(null)} />
            )}
        </div>
    );
}
