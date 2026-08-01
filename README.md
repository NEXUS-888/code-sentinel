# Code Sentinel

Code Sentinel is an advanced code similarity, plagiarism detection, and project integrity analysis platform designed for hackathons, academic environments, and code reviews. It analyzes project submissions, calculates code similarity indices, monitors Git commit telemetry, and flags suspicious project pairs.

## 🚀 Key Features

- **📊 Central Dashboard**: Quick metrics on total project submissions, suspicious pairs, average similarity rates, and system alerts.
- **📁 Project Explorer**: Comprehensive breakdown of uploaded projects, detected programming languages, file counts, and commit histories.
- **🔍 Suspicious Pair Detection**: Automatic identification of high-similarity project pairs with similarity percentages and risk scoring.
- **⚔️ Side-by-Side Comparison**: Side-by-side file comparison viewer to inspect matching code segments, syntax tree similarity, and commit distribution.
- **📈 Git Telemetry Analysis**: Detects anomalous coding behaviors, such as massive single-commit code dumps vs. natural development progression.
- **📤 Easy Project Ingestion**: Upload repositories or compressed archives for automated scanning.

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **UI Components & Styling**: Tailwind CSS, shadcn/ui, Radix UI Primitives, Lucide Icons
- **State & Data Fetching**: TanStack React Query, React Router DOM
- **Charts & Metrics**: Recharts

## 🏁 Getting Started

### Prerequisites

Ensure you have Node.js (v18 or higher) and npm/bun installed.

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd code-sentinel
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:8080`.

## 📜 Available Scripts

- `npm run dev` - Starts the Vite development server.
- `npm run build` - Builds the application for production output.
- `npm run preview` - Locally preview the production build.
- `npm run lint` - Runs ESLint code quality checks.

## 📄 License

This project is licensed under the MIT License.
