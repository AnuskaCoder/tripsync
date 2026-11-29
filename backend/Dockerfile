FROM eclipse-temurin:21-jdk-alpine AS builder

WORKDIR /app

RUN apk add --no-cache curl unzip

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN sh mvnw dependency:go-offline -B

COPY src/ src/
RUN sh mvnw package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

RUN addgroup -g 1000 -S tripsync && \
    adduser -u 1000 -S tripsync -G tripsync

COPY --from=builder /app/target/*.jar app.jar

RUN chown -R tripsync:tripsync /app

USER tripsync

EXPOSE 8080

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+UseContainerSupport -Djava.security.egd=file:/dev/./urandom"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
