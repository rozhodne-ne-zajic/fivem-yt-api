FROM node:20-slim

# Instalace Pythonu a yt-dlp primo pres pip (100% spolehlive, zadne HTML presmerovani)
RUN apt-get update && apt-get install -y python3 python3-pip ca-certificates && \
    pip3 install --break-system-packages -U yt-dlp && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY server.js .

EXPOSE 3000
CMD ["node", "server.js"]
