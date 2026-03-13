FROM python:3.12-alpine
WORKDIR /app
RUN pip install --no-cache-dir paho-mqtt
COPY alerter.py .
EXPOSE 8888
CMD ["python", "alerter.py"]
