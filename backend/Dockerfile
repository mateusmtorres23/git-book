FROM maven:3.9.16-eclipse-temurin-17-noble AS build
WORKDIR /build

COPY pom.xml ./
COPY src/ ./src/
RUN mvn -B -DskipTests package

FROM eclipse-temurin:17-jre-noble
WORKDIR /app

COPY --from=build /build/target/gitbook-*.jar ./app.jar

# Render exposes runtime secret files to group 1000.
USER 10001:1000
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
