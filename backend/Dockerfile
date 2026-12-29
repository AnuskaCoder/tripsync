FROM eclipse-temurin:21-jdk-alpine AS builder

WORKDIR /app

RUN apk add --no-cache maven

COPY .mvn/ .mvn/
COPY mvnw pom.xml lombok.config ./
RUN mvn dependency:go-offline -B

COPY src/ src/
RUN mvn package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine
LABEL org.opencontainers.image.source="https://github.com/AnuskaCoder/Tripsync"

WORKDIR /app

RUN addgroup -g 1000 -S tripsync && \
    adduser -u 1000 -S tripsync -G tripsync

COPY --from=builder /app/target/*.jar app.jar

RUN chown -R tripsync:tripsync /app

USER tripsync

EXPOSE 8080

ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=50.0 -XX:+UseContainerSupport -Djava.security.egd=file:/dev/./urandom"

ENTRYPOINT ["java", "-jar", "app.jar"]
