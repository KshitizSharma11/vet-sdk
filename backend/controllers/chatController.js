const Conversation = require('../models/Conversation');
const Appointment = require('../models/Appointment');
const { generateResponse } = require('../services/geminiService');

// Regex patterns for intent detection
const BOOKING_INTENT_REGEX = /(book|schedule|make|need|want).*(app?oi|visit|consult|meet|reserv)/i;
const CANCEL_INTENT_REGEX = /(cancel|stop|reset|start over|restart|nevermind)/i;
const PHONE_REGEX = /^[\d\s\-\(\)\+]+$/;

// Simple date parser - handles common formats and relative dates
const parseDateInput = (input) => {
  const trimmed = input.trim().toLowerCase();
  const now = new Date();
  
  // Try parsing as ISO date or standard format first
  let parsed = new Date(input);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }
  
  // Handle relative dates like "tomorrow"
  if (trimmed.includes('tomorrow')) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Try to extract time
    const timeMatch = trimmed.match(/(\d{1,2})\s*(am|pm|:)/i);
    if (timeMatch) {
      const hour = parseInt(timeMatch[1]);
      const isPM = trimmed.includes('pm');
      tomorrow.setHours(isPM && hour !== 12 ? hour + 12 : hour, 0, 0, 0);
    } else {
      tomorrow.setHours(10, 0, 0, 0); // Default to 10 AM
    }
    return tomorrow;
  }
  
  // Handle "today"
  if (trimmed.includes('today')) {
    const today = new Date(now);
    const timeMatch = trimmed.match(/(\d{1,2})\s*(am|pm)/i);
    if (timeMatch) {
      const hour = parseInt(timeMatch[1]);
      const isPM = trimmed.includes('pm');
      today.setHours(isPM && hour !== 12 ? hour + 12 : hour, 0, 0, 0);
    }
    return today;
  }
  
  // Handle "next week"
  if (trimmed.includes('next week')) {
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    nextWeek.setHours(10, 0, 0, 0);
    return nextWeek;
  }
  
  // Try common patterns like "January 15 at 2 PM"
  const monthDayTimeMatch = trimmed.match(/(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?\s+(?:at\s+)?(\d{1,2})\s*(am|pm)/i);
  if (monthDayTimeMatch) {
    const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    const month = monthNames.indexOf(monthDayTimeMatch[1].toLowerCase());
    const day = parseInt(monthDayTimeMatch[2]);
    let hour = parseInt(monthDayTimeMatch[3]);
    const isPM = monthDayTimeMatch[4].toLowerCase() === 'pm';
    
    if (isPM && hour !== 12) hour += 12;
    if (!isPM && hour === 12) hour = 0;
    
    const date = new Date(now.getFullYear(), month, day, hour, 0, 0, 0);
    
    // If the date is in the past, assume next year
    if (date < now) {
      date.setFullYear(date.getFullYear() + 1);
    }
    
    return date;
  }
  
  return null; // Couldn't parse
};

const handleChat = async (req, res) => {
  try {
    const { sessionId, message, context } = req.body;

    if (!sessionId || !message) {
      return res.status(400).json({ error: 'sessionId and message are required' });
    }

    // 1. Retrieve or Create Conversation
    let conversation = await Conversation.findOne({ sessionId });
    if (!conversation) {
      conversation = new Conversation({ sessionId, context: context || {} });
    } else if (context) {
        // Update context if provided (SDK might send it later)
         conversation.context = { ...conversation.context, ...context };
    }

    if (!conversation.messages) {
        conversation.messages = [];
    }

    // 2. Add User Message to DB
    conversation.messages.push({ sender: 'user', text: message });
    
    // 3. Process Logic
    let botResponseText = '';
    
    // Check current flow state
    const currentFlow = conversation.flowState ? 
                        JSON.parse(JSON.stringify(conversation.flowState)) : 
                        { step: 'idle', data: {} };

    // Check for cancellation intent at any point
    if (currentFlow.step !== 'idle' && CANCEL_INTENT_REGEX.test(message)) {
      conversation.flowState = { step: 'idle', data: {} };
      botResponseText = "No problem! I've cancelled the booking. How else can I help you?";
    } else if (currentFlow.step !== 'idle') {
      // We are in a booking flow
      const result = await handleBookingFlow(currentFlow, message, conversation);
      botResponseText = result.response;
      conversation.flowState = result.nextState;
      
      if (result.appointmentCreated) {
        // Save appointment with parsed date
        try {
          const appt = new Appointment({
            ...result.data,
            sessionId,
            date: result.data.dateTime // Already a Date object from handleBookingFlow
          });
          await appt.save();
        } catch (error) {
          console.error('Appointment save error:', error);
          botResponseText = "I had trouble saving your appointment. Please try again or contact us directly.";
        }
      }

    } else {
        // Idle state: Check for booking intent or answer question
        if (BOOKING_INTENT_REGEX.test(message)) {
            // Start booking flow
            conversation.flowState = { step: 'ask_owner_name', data: {} };
            botResponseText = "I can help you book an appointment. First, may I have your full name?";
            
            // Pre-fill if known from context, skipping step not implemented for simplicity yet, 
            // but we could auto-advance. Let's keep it simple.
        } else {
            // General QA
            // Prepare history for Gemini (limit to last 10 messages to save tokens/context)
            const history = conversation.messages.slice(-10).map(m => ({
                role: m.sender === 'user' ? 'user' : 'model',
                parts: [{ text: m.text }]
            }));
            
            // Remove the last message we just added (the current user message) from history array passed to Gemini 
            // because `sendMessage` takes the new message as argument.
            // Actually `history` in `startChat` should be previous messages.
            history.pop(); 

            botResponseText = await generateResponse(history, message);
        }
    }

    // 4. Add Bot Response to DB
    conversation.messages.push({ sender: 'bot', text: botResponseText });
    await conversation.save();

    res.json({ response: botResponseText });

  } catch (error) {
    console.error('Chat Handler Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getHistory = async (req, res) => {
  try {
    const { sessionId } = req.params;
    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }
    const conversation = await Conversation.findOne({ sessionId });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    res.json(conversation);
  } catch (error) {
    console.error('Get History Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// Simple State Machine for Booking
const handleBookingFlow = async (currentState, input, conversation) => {
    // Ensure we have a valid state and data object
    const step = currentState.step || 'idle';
    const data = currentState.data || {};
    
    let nextState = { step, data: { ...data } };
    let response = '';
    let appointmentCreated = false;

    switch (step) {
        case 'ask_owner_name':
            if (input.trim().length < 2) {
                response = "Please provide a valid name (at least 2 characters).";
            } else {
                nextState.data.ownerName = input.trim();
                nextState.step = 'ask_pet_name';
                response = `Thanks, ${input.trim()}. What is your pet's name?`;
            }
            break;
        
        case 'ask_pet_name':
            if (input.trim().length < 1) {
                response = "Please provide your pet's name.";
            } else {
                nextState.data.petName = input.trim();
                nextState.step = 'ask_phone';
                response = `Got it, ${input.trim()} is a wonderful name! What is your phone number?`;
            }
            break;

        case 'ask_phone':
            // Validate phone format (simple check for digits, spaces, hyphens, parentheses)
            const cleanedPhone = input.trim().replace(/[\s\-\(\)]/g, '');
            if (!PHONE_REGEX.test(input.trim()) || cleanedPhone.length < 10) {
                response = "Please provide a valid phone number with at least 10 digits.";
            } else {
                nextState.data.phone = input.trim();
                nextState.step = 'ask_date';
                response = `Perfect! When would you like to come in? You can say something like "Tomorrow at 2 PM" or "January 15 at 10 AM".\n\nType "cancel" anytime to cancel this booking.`;
            }
            break;

        case 'ask_date':
            // Parse date with multiple approaches
            const parsedDate = parseDateInput(input);
            
            if (!parsedDate) {
                response = `I couldn't understand that date. Please try again with a format like "Tomorrow at 2 PM", "January 15 at 10 AM", or "2026-01-15 10:00".`;
            } else if (parsedDate < new Date()) {
                response = "That date appears to be in the past. Please provide a future date for your appointment.";
            } else {
                // Check for existing appointment at this time
                const existingAppointment = await Appointment.findOne({ date: parsedDate });
                
                if (existingAppointment) {
                    response = "I'm sorry, but it looks like that time slot is already taken. Could you please choose another date or time?";
                } else {
                    nextState.data.dateTime = parsedDate;
                    nextState.step = 'confirm_booking';
                    response = `Got it! Let's confirm your appointment details:
👤 **Name**: ${nextState.data.ownerName}
🐾 **Pet**: ${nextState.data.petName}
📞 **Phone**: ${nextState.data.phone}
📅 **Date/Time**: ${parsedDate.toLocaleString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric', 
                        hour: '2-digit', 
                        minute: '2-digit' 
                    })}

Does everything look correct? (Yes/No)`;
                }
            }
            break;

        case 'confirm_booking':
            const confirmation = input.trim().toLowerCase();
            if (confirmation.includes('yes') || confirmation === 'y' || confirmation.includes('correct') || confirmation.includes('sure')) {
                nextState.step = 'idle'; // Finished
                response = `Excellent! I have saved your appointment for ${nextState.data.petName}. We'll call you at ${nextState.data.phone} to confirm. Is there anything else I can help with?`;
                appointmentCreated = true;
            } else if (confirmation.includes('no') || confirmation === 'n') {
                nextState.step = 'idle';
                nextState.data = {};
                response = "No problem! I've discarded those details. How else can I help you today?";
            } else {
                response = "I'm sorry, I didn't catch that. Does the appointment info look correct? Please say 'Yes' to confirm or 'No' to cancel.";
            }
            break;

        default:
            nextState.step = 'idle';
            response = "I lost track of our booking. How can I help you?";
            break;
    }

    return { response, nextState, appointmentCreated, data: nextState.data };
};

module.exports = { handleChat, getHistory };
