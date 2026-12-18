FROM mcr.microsoft.com/playwright:v1.52.0-noble

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    ca-certificates \
    curl \
    fontconfig \
    fonts-dejavu-core \
    fonts-liberation \
    fonts-noto-core \
    fonts-noto-color-emoji \
    && mkdir -p /usr/local/share/fonts/custom \
    && curl -fsSL -o /usr/local/share/fonts/custom/Caveat-Bold.ttf "https://github.com/google/fonts/raw/main/ofl/caveat/static/Caveat-Bold.ttf" || true \
    && curl -fsSL -o /usr/local/share/fonts/custom/Caveat-Regular.ttf "https://github.com/google/fonts/raw/main/ofl/caveat/static/Caveat-Regular.ttf" || true \
    && curl -fsSL -o /usr/local/share/fonts/custom/PatrickHand-Regular.ttf "https://github.com/google/fonts/raw/main/ofl/patrickhand/PatrickHand-Regular.ttf" || true \
    && curl -fsSL -o /usr/local/share/fonts/custom/Inter-Bold.ttf "https://github.com/google/fonts/raw/main/ofl/inter/static/Inter_18pt-Bold.ttf" || true \
    && curl -fsSL -o /usr/local/share/fonts/custom/Inter-Regular.ttf "https://github.com/google/fonts/raw/main/ofl/inter/static/Inter_18pt-Regular.ttf" || true \
    && curl -fsSL -o /usr/local/share/fonts/custom/JetBrainsMono-Regular.ttf "https://github.com/google/fonts/raw/main/ofl/jetbrainsmono/fonts/ttf/JetBrainsMono-Regular.ttf" || true \
    && fc-cache -f -v \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json tsconfig.json ./
RUN npm install

COPY src ./src
RUN npm run build && npm prune --omit=dev

RUN mkdir -p /data/out /data/styles-cache

ENV NODE_ENV=production
ENV EXPLAINER_PORT=8792
ENV EXPLAINER_BIND=0.0.0.0
ENV EXPLAINER_OUTPUT=/data/out
ENV EXPLAINER_STYLES_CACHE=/data/styles-cache

EXPOSE 8792

CMD ["node", "dist/server.js"]
