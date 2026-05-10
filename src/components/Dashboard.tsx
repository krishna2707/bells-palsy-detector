import { useEffect, useState, useRef } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Download, AlertCircle } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

interface ScoreRecord {
    date: string;
    score: number;
}

export default function Dashboard() {
    const [history, setHistory] = useState<ScoreRecord[]>([]);
    const chartRef = useRef<any>(null);

    useEffect(() => {
        // Attempt to load from localStorage
        try {
            const stored = localStorage.getItem('bells_palsy_history');
            if (stored) {
                setHistory(JSON.parse(stored));
            } else {
                // dummy mock data for UI visual demonstration purposes up to 90 days.
                const mockData: ScoreRecord[] = [];
                let currScore = 65; // started poorly
                for (let i = 89; i >= 0; i--) {
                    const d = new Date();
                    d.setDate(d.getDate() - i);
                    mockData.push({
                        date: d.toLocaleDateString(),
                        score: Math.max(0, currScore + (Math.random() * 5 - 2.5))
                    });
                    currScore -= 0.5; // slow recovery
                }
                setHistory(mockData);
                localStorage.setItem('bells_palsy_history', JSON.stringify(mockData));
            }
        } catch (e) {
            console.error(e);
        }
    }, []);

    const downloadSnapshot = () => {
        if (chartRef.current) {
            const url = chartRef.current.toBase64Image();
            const a = document.createElement('a');
            a.href = url;
            a.download = `Recovery_Progress_${new Date().toISOString().split('T')[0]}.png`;
            a.click();
        }
    };

    const currentScore = history.length > 0 ? history[history.length - 1].score : 0;

    const chartData = {
        labels: history.map(h => h.date),
        datasets: [
            {
                label: 'Asymmetry %',
                data: history.map(h => h.score),
                borderColor: 'rgb(59, 130, 246)',
                backgroundColor: 'rgba(59, 130, 246, 0.2)',
                fill: true,
                tension: 0.4
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                grid: {
                    color: 'rgba(255, 255, 255, 0.1)'
                },
                ticks: {
                    color: '#94a3b8'
                }
            },
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    color: '#94a3b8',
                    maxRotation: 45,
                    minRotation: 45
                }
            }
        },
        plugins: {
            legend: {
                labels: {
                    color: '#f8fafc'
                }
            }
        }
    };

    return (
        <div className="flex-col w-full gap-4">
            <div className="glass-card flex justify-between items-center mb-4">
                <div>
                    <h3 className="mb-2">Recovery Tracker (90 Days)</h3>
                    <p className="text-muted">A longitudinal view of your asymmetry scoring.</p>
                </div>
                <button onClick={downloadSnapshot} className="btn btn-outline" title="Export as PNG">
                    <Download size={20} /> Export Progress
                </button>
            </div>

            <div className="glass-card" style={{ height: '400px' }}>
                {history.length > 0 ? (
                    <Line ref={chartRef} data={chartData} options={chartOptions} />
                ) : (
                    <div className="h-full flex items-center justify-center">
                        <span className="text-muted"><AlertCircle className="inline-block mr-2" /> No history data recorded yet. Take a scan!</span>
                    </div>
                )}
            </div>

            <div className="flex gap-4 mt-4">
                <div className="glass-card" style={{ flex: 1 }}>
                    <h4 className="text-muted" style={{ textTransform: 'uppercase', fontSize: '0.8rem' }}>Baseline Score (Day 1)</h4>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                        {history.length > 0 ? history[0].score.toFixed(1) : '--'}%
                    </div>
                </div>
                <div className="glass-card" style={{ flex: 1 }}>
                    <h4 className="text-muted" style={{ textTransform: 'uppercase', fontSize: '0.8rem' }}>Current Score (Today)</h4>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: currentScore < 30 ? 'var(--success)' : 'white' }}>
                        {history.length > 0 ? currentScore.toFixed(1) : '--'}%
                    </div>
                </div>
            </div>
        </div>
    );
}
