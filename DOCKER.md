# MongoDB Docker Management

This project uses a Docker container for MongoDB. Here are the essential commands:

## Container Information
- **Container Name**: `vet-chatbot-mongo`
- **Image**: `mongo:latest`
- **Port**: 27017 (host) → 27017 (container)
- **Container ID**: 1ba080790b66

## Common Commands

### Start MongoDB (if stopped)
```bash
docker start vet-chatbot-mongo
```

### Stop MongoDB
```bash
docker stop vet-chatbot-mongo
```

### Restart MongoDB
```bash
docker restart vet-chatbot-mongo
```

### Check Status
```bash
docker ps --filter name=vet-chatbot-mongo
```

### View Logs
```bash
docker logs vet-chatbot-mongo
docker logs -f vet-chatbot-mongo  # Follow logs in real-time
```

### Remove Container (if needed)
```bash
docker stop vet-chatbot-mongo
docker rm vet-chatbot-mongo
```

### Access MongoDB Shell
```bash
docker exec -it vet-chatbot-mongo mongosh
```

Once in the shell:
```javascript
// Switch to the database
use vet-chatbot

// View all conversations
db.conversations.find().pretty()

// View all appointments
db.appointments.find().pretty()

// Count documents
db.conversations.countDocuments()
db.appointments.countDocuments()

// Clear all data (if needed)
db.conversations.deleteMany({})
db.appointments.deleteMany({})
```

## Auto-start on System Boot

To make MongoDB start automatically when your system boots:

```bash
docker update --restart unless-stopped vet-chatbot-mongo
```

## Troubleshooting

### Port Already in Use
If port 27017 is already taken:
```bash
# Stop the container
docker stop vet-chatbot-mongo

# Remove it
docker rm vet-chatbot-mongo

# Create new container with different port
docker run -d --name vet-chatbot-mongo -p 27018:27017 mongo:latest

# Update .env to use new port
# MONGO_URI=mongodb://localhost:27018/vet-chatbot
```

### Container Won't Start
```bash
# Check logs for errors
docker logs vet-chatbot-mongo

# Remove and recreate
docker rm vet-chatbot-mongo
docker run -d --name vet-chatbot-mongo -p 27017:27017 mongo:latest
```

## Data Persistence

The current setup doesn't persist data when the container is removed. To add persistence:

```bash
# Stop and remove current container
docker stop vet-chatbot-mongo
docker rm vet-chatbot-mongo

# Create with volume for data persistence
docker run -d \
  --name vet-chatbot-mongo \
  -p 27017:27017 \
  -v vet-chatbot-data:/data/db \
  mongo:latest
```

Now your data will persist even if you remove and recreate the container.
