// Simple in-memory mock storage
const mockStorage = {
  conversations: [],
  appointments: []
};

const mockModel = (collectionName) => {
  return class MockDocument {
    constructor(data) {
      Object.assign(this, data);
      this._collection = collectionName;
      if (collectionName === 'Conversation') {
          this.messages = this.messages || [];
          this.context = this.context || {};
          this.flowState = this.flowState || { step: 'idle', data: {} };
      }
    }

    async save() {
      if (this._collection === 'Conversation') {
        const existingIndex = mockStorage.conversations.findIndex(c => c.sessionId === this.sessionId);
        if (existingIndex >= 0) {
            mockStorage.conversations[existingIndex] = this;
        } else {
            mockStorage.conversations.push(this);
        }
      } else if (this._collection === 'Appointment') {
        mockStorage.appointments.push(this);
      }
      return this;
    }

    static async findOne(query) {
       if (collectionName === 'Conversation') {
           // Basic simulation of findOne for sessionId
           return mockStorage.conversations.find(c => c.sessionId === query.sessionId) || null;
       }
       return null;
    }
    
    static async create(data) {
        const doc = new MockDocument(data);
        await doc.save();
        return doc;
    }
  };
};

module.exports = {
    Conversation: mockModel('Conversation'),
    Appointment: mockModel('Appointment'),
    connectDB: async () => console.log('Mock DB Connected')
};
