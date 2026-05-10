# Bell's Palsy Detector

**AI-Powered Facial Movement Analysis & Rehabilitation Guide**

*Note: This app was built from my own personal experience as I was diagnosed with Bells Palsy.*

## Overview

Bell's Palsy Detector is a browser-based, AI-powered tool designed to help Bell's Palsy patients track their recovery. It uses your webcam to detect and quantify facial asymmetry, guides you through standard rehabilitation exercises, and provides a longitudinal recovery tracker to visualize improvement over time.

**Privacy First:** All video processing happens entirely in your browser. No video data is ever uploaded to a server.

## Features

- **Webcam Face Mesh Overlay**: Real-time 468-point facial landmark detection using MediaPipe.
- **Asymmetry Score Engine**: Objectively measures facial asymmetry across different zones (eye, brow, mouth, cheek).
- **Exercise Mode**: Guided rehabilitation exercises with camera feedback and rep counting.
- **Recovery Progress Chart**: Visualizes daily asymmetry scores to track your recovery journey.
- **Local Session History**: Stores your session progress securely in your browser's local storage.

## Tech Stack

- **Frontend Framework**: [React](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **AI/ML**: [MediaPipe Face Mesh](https://developers.google.com/mediapipe/solutions/vision/face_landmarker)
- **Data Visualization**: [Chart.js](https://www.chartjs.org/)

## Getting Started

### Prerequisites

- Node.js installed on your machine
- A modern web browser with webcam support (Chrome recommended)

### Installation

1. Clone the repository
2. Navigate into the project directory:
   ```bash
   cd bells-palsy-detector
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open your browser and navigate to the local URL provided in the terminal (usually `http://localhost:5173`).

## Disclaimer

This is **NOT** a medical diagnostic device and makes no clinical diagnosis. It is intended as a supplementary tool for personal tracking. Always consult with a healthcare professional or physiotherapist for medical advice and treatment plans.
