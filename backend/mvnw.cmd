@echo off
REM Maven Wrapper script for Windows
REM Downloads Maven if not present and runs it

setlocal

set "MAVEN_PROJECTBASEDIR=%~dp0"
set "MAVEN_WRAPPER_PROPERTIES=%MAVEN_PROJECTBASEDIR%.mvn\wrapper\maven-wrapper.properties"

for /f "tokens=1,* delims==" %%a in ('findstr /i "distributionUrl" "%MAVEN_WRAPPER_PROPERTIES%"') do set "MAVEN_URL=%%b"

set "MAVEN_HOME=%MAVEN_PROJECTBASEDIR%.mvn\wrapper\maven"
set "MAVEN_CMD=%MAVEN_HOME%\bin\mvn.cmd"

if not exist "%MAVEN_CMD%" (
    echo Downloading Maven...
    mkdir "%MAVEN_HOME%" 2>nul
    powershell -Command "Invoke-WebRequest -Uri '%MAVEN_URL%' -OutFile '%TEMP%\maven.zip'"
    powershell -Command "Expand-Archive -Path '%TEMP%\maven.zip' -DestinationPath '%MAVEN_HOME%' -Force"
    for /d %%i in ("%MAVEN_HOME%\apache-maven-*") do (
        xcopy /s /e /y "%%i\*" "%MAVEN_HOME%\" >nul
        rmdir /s /q "%%i"
    )
    del "%TEMP%\maven.zip" 2>nul
)

"%MAVEN_CMD%" %*
