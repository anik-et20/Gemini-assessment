# Talk with Margaret

A voice role-play for care students. Margaret is a fictional 82-year-old with mild memory
loss who doesn't want a shower. React + FastAPI + Sarvam AI.

## Run it

You need Python 3.10+, Node 20.19+ and a Sarvam API key from https://dashboard.sarvam.ai

**Backend** (terminal 1)

    cd backend
    python -m venv .venv
    source .venv/bin/activate        # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    cp .env.example .env             # Windows: copy .env.example .env
    # put your key in .env
    uvicorn main:app --reload

**Frontend** (terminal 2)

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173 in Chrome and allow the microphone.

## Test

    cd backend
    pytest

The tests replace Sarvam with fakes, so they need no key and cost nothing.

## How a turn works

1. The browser records you and converts the audio to WAV.
2. Sarvam transcribes it, then judges tone and behaviours from the words and flags distress.
3. `state.py` updates Margaret's trust, agitation and stance.
4. Sarvam writes her reply, then voices it. If speech fails, the browser voice is used.

Change her character in `margaret.py` and how she reacts in `state.py`.

## Deploy

- **Backend (Render):** root `backend`, build `pip install -r requirements.txt`, start
  `uvicorn main:app --host 0.0.0.0 --port $PORT`. Set `SARVAM_API_KEY` and `ALLOWED_ORIGIN`
  (your Vercel address, no trailing slash).
- **Frontend (Vercel):** root `frontend`. Set `VITE_API_URL` to your Render address.

A public link has no login or rate limit, so anyone who finds it can use up your quota.
