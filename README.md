# AIDEN: Agentic Intelligence for Design, Engineering, and Networks

AIDEN is an advanced IoT Creative Director and Lead Engineer AI Agent built for the **Gemini Live Agent Challenge**. It bridge the gap between imagination and physical hardware by generating complete, verified IoT solutions from plain English descriptions.

## 🚀 Vision
AIDEN doesn't just "chat"; it builds. Whether you need a smart irrigation system or a complex (mocked) defense perimeter, AIDEN narrates the design vision, architecturally maps the solution, and generates production-ready code.

## 🛠️ Tech Stack
- **Frontend**: Next.js 15+, TailwindCSS, Framer Motion (Futuristic Multimodal UI).
- **Backend**: Node.js, Express (Resilient Model Rotation Engine).
- **AI Models**: 
    - **Primary**: Gemini 2.0 Flash (Live Response).
    - **Fallback**: Gemini 1.5 Flash, Gemma-3 (Highly Precise Engineering).
- **SDK**: Official `@google/generative-ai` SDK.
- **Multimodal**: Web Speech API (Voice Interaction) + Real-time Procedural Circuit Visualization.
- **Google Cloud Services**:
    - **Google Cloud Run**: Managed backend execution.
    - **Firestore**: Persistent storage for AI-generated System Review Reports.
    - **Cloud Build**: Automated CI/CD pipeline (Bonus Points).

## 📝 Project Summary
AIDEN (Agentic Intelligence for Design, Engineering, and Networks) empowers engineers to prototype complex IoT systems using natural language. It leverages Gemini's reasoning to not only generate specifications but also to "think" through the circuit logic, creating a multimodal bridge between a user's voice and a visual schematic.

## 💡 Findings & Learnings
- **Model Rotation Strategy**: Using Gemini 2.0 Flash as the primary live agent allows for sub-second latency, while falling back to Gemini 1.5 Pro for complex "Review" tasks ensures high engineering precision.
- **Agentic Resilience**: Implementing a "Review Agent" that sanity-checks the primary agent's output significantly reduced JSON extraction errors.
- **GCP Synergy**: Integrating Firestore with Cloud Run provides a serverless, scalable environment that easily handles rapid prototyping cycles.

## 🏗️ Spin-up Instructions

### Prerequisites
- Node.js v18+
- A Google Gemini API Key

### Installation

1. **Clone the repository**:
   ```bash
   git clone <your-repo-link>
   cd aiden
   ```

2. **Configure Environment**:
   Create a `.env` file in the root:
   ```env
   GEMINI_API_KEY=your_actual_api_key_here
   ```

3. **Backend Setup**:
   ```bash
   cd backend
   npm install
   cd src
   node index.js
   ```

4. **Frontend Setup**:
   ```bash
   cd ../../frontend
   npm install
   npm run dev
   ```

5. **Access the App**:
   Open [https://aiden-platform-42a40.web.app](https://aiden-platform-42a40.web.app)

## 📡 Architecture
See [ARCHITECTURE.md](./ARCHITECTURE.md) for a detailed system diagram.

## ☁️ Google Cloud Deployment
AIDEN is deployed using a production-grade serverless architecture:
- **Backend**: Containerized Node.js app running on **Google Cloud Run**.
- **Database**: **Firestore** stores historical reviews and audit logs.
- **CI/CD**: `cloudbuild.yaml` automates the build/deploy cycle on every push.

Check the [deployment script](./DEPLOYMENT.sh) and [build config](./cloudbuild.yaml) for infrastructure-as-code proofs.
