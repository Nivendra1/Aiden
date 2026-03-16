# AIDEN System Architecture

AIDEN follows a modern, agentic architecture designed for high availability and low latency.

```mermaid
graph TD
    subgraph "Frontend (Next.js 15)"
        UI[Futuristic UI / Framer Motion]
        Voice[Web Speech API / Live Audio]
        Vis[Procedural Circuit Generator]
    end

    subgraph "Backend (Node.js/Express)"
        Router[API Gateway]
        SDK[Google GenAI SDK]
        Logic[Agentic Intelligence Engine]
        JSON[Robust Extraction Layer]
        FS[Google Cloud Firestore]
    end

    subgraph "Google Generative AI"
        G2[Gemini 2.0 Flash]
        G1[Gemini 1.5 Flash]
        GP[Gemini 1.5 Pro]
    end

    UI -->|JSON API| Router
    Voice -->|Audio Stream| UI
    Router --> Logic
    Logic --> SDK
    SDK -->|Live Response| G2
    SDK -->|Fallback| G1
    SDK -->|Pro Reasoning| GP
    Logic --> FS
    Logic --> JSON
    JSON -->|Spec| Vis
```

## Data Flow
1. **Input**: User speaks or types an IoT requirement.
2. **Analysis**: The Backend detects the "Build" intent.
3. **Drafting**: Gemini/Gemma generates an "Engineering Spec" (JSON) and a "Creative Design Story".
4. **Validation**: The JSON is cleaned and extracted using the Bracket-Counting Scanner.
5. **Visualization**: The Frontend renders the circuit and code in real-time.
