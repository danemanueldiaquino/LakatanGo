
# Build stage
FROM maven:3.9-eclipse-temurin-25 AS build

WORKDIR /app

COPY . .

RUN if [ -f "./mvnw" ]; then \
      chmod +x ./mvnw && ./mvnw -B clean package -DskipTests; \
    else \
      mvn -B clean package -DskipTests; \
    fi

# Runtime stage
FROM eclipse-temurin:25-jre

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
