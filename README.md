# AIDEN - Agentic Intelligence for Design, Engineering, and Networks

AIDEN is a voice-first multimodal AI platform where users speak to an intelligent agent that can automatically switch between four distinct modes:

- **Build Mode**: Assembles complete IoT hardware systems from plain English descriptions.
- **Explore Mode**: Researches real-world technology news and connects it to working simulations.
- **Learn Mode**: Teaches students while building their projects.
- **Research Mode**: Goes deep for professional teams.

## Tech Stack

- **Frontend**: Next.js (React)
- **Backend**: Node.js on Google Cloud Run
- **Voice**: Gemini Live API
- **Agents**: Google GenAI SDK
- **Hosting & Database**: Firebase / Firestore

## Project Structure

This repository is organized into distinct services:

- `/frontend` - The Next.js web application for the AIDEN user interface.
- `/backend` - The Node.js Express server handling the Google GenAI SDK, real-time requests, and voice interactions.

## Setup Instructions

1. Copy `.env.example` to `.env` and fill in your API credentials.
2. Install dependencies in `/frontend` and `/backend`.
3. Follow the README docs inside each directory for local development.
