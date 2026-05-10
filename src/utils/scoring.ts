export interface Landmark {
    x: number;
    y: number;
    z: number;
}

export function calculateDistance(lm1: Landmark, lm2: Landmark) {
    return Math.sqrt(Math.pow(lm1.x - lm2.x, 2) + Math.pow(lm1.y - lm2.y, 2));
}

// Calculate the Asymmetry Percentage
// Formula: |L - R| / max(L, R) * 100
export const calcRatio = (l: number, r: number) => {
    const m = Math.max(l, r);
    if (m === 0) return 0;
    return (Math.abs(l - r) / m) * 100;
};

export function evaluateExerciseSignal(exerciseId: string, landmarks: Landmark[]): number {
    if (!landmarks || landmarks.length === 0) return 0;

    switch (exerciseId) {
        case 'eyebrow_raise': {
            const lDistance = calculateDistance(landmarks[70], landmarks[159]);
            const rDistance = calculateDistance(landmarks[300], landmarks[386]);
            const scale = calculateDistance(landmarks[33], landmarks[133]) || 1;
            const val = ((lDistance + rDistance) / 2) / scale;
            return Math.max(0, (val - 0.7) * 2); // Maps ~0.7 to 0, ~1.2 to 1.0
        }
        case 'eye_blink': {
            const lOpenness = calculateDistance(landmarks[159], landmarks[145]);
            const rOpenness = calculateDistance(landmarks[386], landmarks[374]);
            const scale = calculateDistance(landmarks[33], landmarks[133]) || 1;
            const avgOpenness = ((lOpenness + rOpenness) / 2) / scale;
            return Math.max(0, 1 - (avgOpenness * 5)); // Higher when closed
        }
        case 'cheek_puff': {
            const puffWidth = calculateDistance(landmarks[205], landmarks[425]);
            const scale = calculateDistance(landmarks[234], landmarks[454]) || 1;
            const val = puffWidth / scale;
            return Math.max(0, (val - 0.5) * 3); // Maps 0.5 to 0, 0.8+ to 1.0
        }
        case 'smile': {
            const mouthWidth = calculateDistance(landmarks[61], landmarks[291]);
            const scale = calculateDistance(landmarks[234], landmarks[454]) || 1;
            const val = mouthWidth / scale;
            return Math.max(0, (val - 0.3) * 5); // Maps 0.3 to 0, 0.5 to 1.0
        }
        case 'whistle': {
            const mouthWidth = calculateDistance(landmarks[61], landmarks[291]);
            const mouthHeight = calculateDistance(landmarks[0], landmarks[17]);
            if (mouthWidth === 0) return 0;
            const val = mouthHeight / mouthWidth;
            return Math.max(0, (val - 0.1) * 2); // Maps 0.1 to 0, 0.6 to 1.0
        }
        case 'nose_wrinkle': {
            const dist = calculateDistance(landmarks[6], landmarks[0]);
            const scale = calculateDistance(landmarks[33], landmarks[133]) || 1;
            const val = dist / scale;
            return Math.max(0, (1 - val) * 2);
        }
        default:
            return 0;
    }
}


export function computeAsymmetry(landmarks: Landmark[]) {
    if (!landmarks || landmarks.length === 0) return null;

    // 1. Eye openness
    const lEye = calculateDistance(landmarks[159], landmarks[145]);
    const rEye = calculateDistance(landmarks[386], landmarks[374]);
    const eyeRatio = calcRatio(lEye, rEye);

    // 2. Eyebrow height (approx. to upper eyelid landmark)
    const lBrow = calculateDistance(landmarks[70], landmarks[159]);
    const rBrow = calculateDistance(landmarks[300], landmarks[386]);
    const browRatio = calcRatio(lBrow, rBrow);

    // 3. Mouth deviation from midline (approximated via nose tip 1)
    const lMouth = calculateDistance(landmarks[61], landmarks[1]);
    const rMouth = calculateDistance(landmarks[291], landmarks[1]);
    const mouthRatio = calcRatio(lMouth, rMouth);

    // 4. Cheek nasolabial deviation
    const lCheek = calculateDistance(landmarks[205], landmarks[1]);
    const rCheek = calculateDistance(landmarks[425], landmarks[1]);
    const cheekRatio = calcRatio(lCheek, rCheek);

    const composite = (eyeRatio + browRatio + mouthRatio + cheekRatio) / 4;

    let severity = 'Normal';
    if (composite > 30) severity = 'Significant';
    else if (composite >= 10) severity = 'Mild';

    // Return scores and derived scale
    return {
        score: composite,
        severity,
        details: {
            eye: eyeRatio,
            brow: browRatio,
            mouth: mouthRatio,
            cheek: cheekRatio
        }
    };
}
