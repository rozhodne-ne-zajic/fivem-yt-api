dockerfile
FROM node:20-slim

# Instalace Pythonu, pip, git a yt-dlp + PO Token pluginu
RUN apt-get update && apt-get install -y python3 python3-pip git ca-certificates && \
    pip3 install --break-system-packages -U yt-dlp bgutil-ytdlp-pot-provider && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

# Sestaveni cele URL bez orezani prohlizecem
ENV REPO_HOST="github.com"
ENV REPO_PATH="Brainicism/bgutil-ytdlp-pot-provider.git"

WORKDIR /pot-server
RUN git clone --single-branch --branch 1.2.2 "https://${REPO_HOST}/${REPO_PATH}" . && \
    cd server && npm install && npx tsc

WORKDIR /app
COPY server.js .

EXPOSE 3000
CMD ["sh", "-c", "node /pot-server/server/build/main.js & node server.js"]
