# SKWAT — Performance Workout Tracker

SKWAT is a performance-oriented, high-contrast workout logging application designed for the "focused lifter." It bridges the gap between granular data entry and sophisticated training analytics, providing real-time insights into muscle distribution and training evolution.

## 🚀 Key Features

### 1. High-Performance Logger
*   **Rapid Entry:** Optimized numeric inputs for weights and repetitions.
*   **Active Session Timer:** Real-time workout duration tracking.
*   **Exercise Picker:** Searchable library with primary and secondary muscle visibility.
*   **Transactional Sync:** Full workout payloads (including all sets) are persisted atomically to the backend.

### 2. Advanced Analytics Dashboard
*   **Training Focus Evolution:** A stacked area chart visualizing how your training volume shifts across muscle groups over days, weeks, or months.
*   **Set Distribution Radar:** A custom-built "Training Web" that shows your volume balance across the body.
*   **Weighted Muscle Load:** Sophisticated attribution logic (100% Primary / 50% Secondary) provides a true picture of muscle fatigue and stimulus.
*   **Volume History:** Time-series tracking of total tonnage moved.

### 3. Security & Integration
*   **Stateless Auth:** JWT-based authentication with secure local storage.
*   **DTO Architecture:** Fully decoupled frontend/backend contract using specialized Data Transfer Objects.
*   **Responsive Design:** A modern, dark-mode UI optimized for visibility under fatigue and harsh gym lighting.

## 🛠 Tech Stack

*   **Frontend:** React 19 + Vite
*   **Styling:** Tailwind CSS v4 (Modern, utility-first)
*   **Data Management:** TanStack Query v5 (Optimistic UI & Cache Management)
*   **Icons:** Lucide React
*   **API:** Axios with Interceptor-based JWT injection

## 📦 Getting Started

### Prerequisites
*   Node.js (v18+)
*   The Skwat Spring Boot Backend running on `http://localhost:8080`

### Installation

1.  **Clone the repository**
    ```bash
    git clone <repository-url>
    cd skwat/frontend
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Start the development server**
    ```bash
    npm run dev
    ```

4.  **Build for production**
    ```bash
    npm run build
    ```

## 🏗 Architecture Highlights

*   **SVG Component Architecture:** Analytics charts (Radar, Stacked Area) are custom-built SVG components, ensuring zero dependency bloat and pixel-perfect performance.
*   **Weighted Attribution:** The application implements a unique 1.0/0.5 set attribution logic to correctly account for compound movements that tax secondary muscle groups.
*   **Timeframe Filtering:** Dynamic query parameters allow for instant switching between weekly, monthly, and yearly performance views.

---
*Built for the iron.*
