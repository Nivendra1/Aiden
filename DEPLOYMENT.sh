#!/bin/bash
# AIDEN Automated Deployment Script (Google Cloud)

# 1. Project Config
PROJECT_ID="your-project-id"
REGION="us-central1"

# 2. Deploy Backend to Cloud Run
echo "Deploying AIDEN Backend to Cloud Run..."
cd backend
gcloud run deploy aiden-backend \
  --source . \
  --region $REGION \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=$GEMINI_API_KEY

# 3. Deploy Frontend (Placeholder for Firebase/Vercel)
echo "Frontend build prepared."
cd ../frontend
npm run build

echo "Deployment cycle complete."
