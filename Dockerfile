FROM node:20-slim

# Instalace Pythonu, curl a nejnovejsiho yt-dlp pro Linux
RUN apt-get update && apt-get install -y python3 curl ca-certificates && \
    curl -L https://github.com -o /usr/local/bin/yt-dlp && \
    chmod a+rx /usr/local/bin/yt-dlp && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY server.js .

EXPOSE 3000
CMD ["node", "server.js"]
