FROM node:20-alpine

WORKDIR /app

COPY package.json .
RUN npm install

COPY exporter.js .

EXPOSE 9100

CMD ["npm", "start"]
