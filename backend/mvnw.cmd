@echo off
REM Maven Wrapper Script for Windows

set MAVEN_VERSION=3.9.6
set MAVEN_HOME=%USERPROFILE%\.m2\wrapper\dists\apache-maven-%MAVEN_VERSION%-bin
set MAVEN_CMD=%MAVEN_HOME%\bin\mvn.bat

if not exist "%MAVEN_CMD%" (
    echo Downloading Maven %MAVEN_VERSION%...
    mkdir "%MAVEN_HOME%" 2>nul
    cd /d "%MAVEN_HOME%"
    curl -fsSL "https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/%MAVEN_VERSION%/apache-maven-%MAVEN_VERSION%-bin.zip" -o maven.zip
    tar -xf maven.zip
    move apache-maven-%MAVEN_VERSION%\* . >nul 2>&1
    rmdir /s /q apache-maven-%MAVEN_VERSION% 2>nul
    del maven.zip
)

"%MAVEN_CMD%" %*