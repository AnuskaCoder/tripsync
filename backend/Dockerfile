FROM eclipse-temurin:17-jdk-alpine AS builder

WORKDIR /app

RUN apk add --no-cache maven

COPY .mvn/ .mvn/
COPY mvnw pom.xml lombok.config ./
RUN mvn dependency:go-offline -B

COPY src/ src/
RUN mkdir -p src-delomboked && \
    java -jar /root/.m2/repository/org/projectlombok/lombok/1.18.32/lombok-1.18.32.jar delombok src -d src-delomboked && \
    rm -rf src && mv src-delomboked src
RUN mvn package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine

WORKDIR /app

RUN addgroup -g 1000 -S tripsync && \
    adduser -u 1000 -S tripsync -G tripsync

COPY --from=builder /app/target/*.jar app.jar

RUN chown -R tripsync:tripsync /app

USER tripsync

EXPOSE 8080

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+UseContainerSupport -Djava.security.egd=file:/dev/./urandom"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
