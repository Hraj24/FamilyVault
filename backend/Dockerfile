# Build stage
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app

# Copy pom first and download dependencies (cached layer)
COPY pom.xml .
RUN mvn dependency:resolve -B 2>/dev/null || true
RUN mvn dependency:resolve-plugins -B 2>/dev/null || true

# Copy source and build
COPY src ./src
RUN mvn package -DskipTests -B -q

# Runtime stage
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Install Tesseract OCR
RUN apk add --no-cache tesseract-ocr tesseract-ocr-data-eng

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

ENV JAVA_OPTS="-Xms256m -Xmx512m"
ENV TESSDATA_PATH="/usr/share/tessdata"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
