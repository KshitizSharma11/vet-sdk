# Veterinary Chatbot SDK

A plug-and-play veterinary chatbot widget for websites built with the MERN stack (MongoDB, Express, React, Node.js).

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v18+)
- Docker (recommended for MongoDB) or a local MongoDB instance
- Google Gemini API Key

### 1. MongoDB Setup (via Docker)
Run the following command to start a MongoDB container:
```bash
docker run -d --name vet-chatbot-mongo -p 27017:27017 mongo:latest
```

### 2. Backend Setup
```bash
cd backend
npm install

# Configure environment
cp .env.example .env # or create manually
# Ensure GEMINI_API_KEY is set in .env

# Start server
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run build
```

### 4. Integration
Include the built script in your HTML and initialize:
```html
<script src="./frontend/dist/assets/vet-chatbot.js"></script>
<script>
  window.VetChatbot.init({
    apiUrl: 'http://localhost:5000/api/chat',
    greeting: 'Hi! How can I help your pet today?'
  });
</script>
```

---

## 🏗️ Architecture Overview

The project follows a decoupled client-server architecture:

- **Frontend (SDK)**: A React-based micro-app bundled into a single JavaScript file using Vite. It utilizes a Shadow DOM-like approach (via scoped CSS) to prevent style bleeding when embedded in third-party sites.
- **Backend (API)**: A Node.js/Express server that acts as an orchestrator between the user, the database (MongoDB), and the AI (Google Gemini).
- **Communication Layer**: RESTful APIs over HTTP.
- **AI Service**: Google Generative AI (`gemini-2.5-flash`) for natural language understanding and response generation.
- **State Machine**: A custom state management logic in the backend to handle multi-step appointment booking flows.

### Database Schema (UML)

```mermaid
classDiagram
    class Conversation {
        +String sessionId
        +Array messages
        +Object context
        +Object flowState
        +Date createdAt
        +Date updatedAt
    }
    class Message {
        +String sender
        +String text
        +Date timestamp
    }
    class Appointment {
        +String ownerName
        +String petName
        +String phone
        +Date date
        +String sessionId
        +Date createdAt
    }
    
    Conversation *-- Message : contains
    Conversation "1" -- "0..1" Appointment : leads to (via sessionId)
```

---

## 🛠️ API Reference

### 💬 Chat & Booking
**Endpoint**: `POST /api/chat`  
**Description**: Primary endpoint for both general Q&A and the multi-step appointment booking flow.

**Request Body**:
```json
{
  "sessionId": "string",
  "message": "string",
  "context": { "optional": "metadata" }
}
```

**Responses**:
- `200 OK`: Returns the AI response or next prompt in the booking flow.
- `500 Error`: Internal processing failure.

### 📜 Conversation History
**Endpoint**: `GET /api/chat/history/:sessionId`  
**Description**: Retrieves the full conversation transcript, current flow state, and associated metadata for a specific session.

**Path Parameters**:
- `sessionId`: The unique identifier for the chat session.

**Responses**:
- `200 OK`: Returns the full `Conversation` object (messages, state, timestamps).
- `404 Not Found`: Session ID does not exist.

---

## ⚖️ Key Decisions & Trade-offs

| Decision | Rationale | Trade-off |
| :--- | :--- | :--- |
| **Backend-driven Flow** | The booking state is managed in the backend `Conversation` model. | Increased latency per message as the backend must verify the current state before responding. |
| **Regex + AI Intent Detection** | Using regex for primary intent triggers (booking/cancel) ensures reliability and speed for common commands. | Can be brittle for very complex phrasing, though mitigated by AI fallback. |
| **Single-file SDK Bundle** | Makes integration "plug-and-play" for users with zero configuration required. | Larger initial JS payload (approx 240KB) compared to a multi-chunk approach. |
| **Shadow DOM-lite Scoped CSS** | Used unique class prefixes (`vet-chat-*`) instead of a full Shadow DOM to ensure better compatibility with various browser environments. | Risk of global styles still affecting the widget if a host site uses extremely aggressive `!important` resets. |

---

## 📝 Assumptions

1. **Session-based Tracking**: We assume the client provides a unique `sessionId`. In a real-world scenario, this might be tied to a browser cookie or user account.
2. **Single Clinic Focus**: The current logic assumes the chatbot serves one veterinary clinic. Multi-tenant support would require schema changes.
3. **Connectivity**: The chatbot requires a constant internet connection to reach both the host API and the Google Gemini service.
4. **Natural Language Stability**: We assume users will follow relatively standard conversational patterns for dates and names.

---

## 🔮 Future Improvements

1. **Multi-tenant Support**: Allow a single backend instance to serve multiple different clinics with distinct configurations.
2. **Real Calendar Integration**: Connect to Google Calendar or Outlook API to check actual availability instead of just database-level conflicts.
3. **File Uploads**: Allow users to send photos of their pets' symptoms for better context (to be shared with the vet).
4. **Proactive Follow-ups**: Implement a background worker to send reminders for booked appointments via SMS (Twilio integration).
5. **Human Fallback**: Add a "Chat with an Agent" button that handsoff the session to a human dashboard if the AI cannot help.
6. **Voice Support**: Integrate Web Speech API for voice-to-text queries.

---

## License
ISC
