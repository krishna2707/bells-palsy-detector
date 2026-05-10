import { useState } from 'react';
import { Activity, Camera, History } from 'lucide-react';
import Detector from './components/Detector';
import Dashboard from './components/Dashboard';
import ExerciseModule from './components/ExerciseModule';

function App() {
  const [activeTab, setActiveTab] = useState<'detector' | 'exercise' | 'history'>('detector');

  return (
    <div className="app-container">
      <header className="nav-header">
        <div className="flex items-center gap-2">
          <Activity color="var(--primary-color)" size={32} />
          <h1>Bell's Palsy Tracker</h1>
        </div>
        <nav className="nav-links">
          <button
            className={`btn ${activeTab === 'detector' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('detector')}
          >
            <Camera size={20} />
            Scan
          </button>
          <button
            className={`btn ${activeTab === 'exercise' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('exercise')}
          >
            <Activity size={20} />
            Exercises
          </button>
          <button
            className={`btn ${activeTab === 'history' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('history')}
          >
            <History size={20} />
            Progress
          </button>
        </nav>
      </header>

      <main className="glass-card flex w-full flex-col" style={{ minHeight: '65vh' }}>
        {activeTab === 'detector' && (
          <div className="flex flex-col items-center justify-center w-full" style={{ flex: 1 }}>
            <h2>Live Asymmetry Scan</h2>
            <p className="mb-4">Position your face clearly in the camera view to calculate your current asymmetry score.</p>
            <div className="w-full flex justify-center">
              <Detector />
            </div>
          </div>
        )}
        {activeTab === 'exercise' && (
          <div className="flex flex-col items-center justify-center w-full" style={{ flex: 1 }}>
            <ExerciseModule />
          </div>
        )}
        {activeTab === 'history' && (
          <div className="flex flex-col w-full" style={{ flex: 1 }}>
            <Dashboard />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
