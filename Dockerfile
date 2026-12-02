FROM node:20-slim

# Instalace Pythonu, pip, git a yt-dlp + PO Token pluginu pro obejiti blokace datacentra
RUN apt-get update && apt-get install -y python3 python3-pip git ca-certificates && \
    pip3 install --break-system-packages -U yt-dlp bgutil-ytdlp-pot-provider && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

# Stazeni a sestaveni PO Token serveru (generuje tokeny pro YouTube na pozadi)
WORKDIR /pot-server
RUN git clone --single-branch --branch 1.2.2 https://github.com . && \
    cd server && npm install && npx tsc

WORKDIR /app
COPY server.js .

EXPOSE 3000
# Spusti zaroven PO Token server na pozadi i vase YouTube Audio API
CMD ["sh", "-c", "node /pot-server/server/build/main.js & node server.js"]
