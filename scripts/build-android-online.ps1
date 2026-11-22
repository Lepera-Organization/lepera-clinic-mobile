# Run from an isolated build copy with Java/Android SDK configured.
# Signing credentials must be supplied privately through environment variables.
param([string]$Architectures = 'arm64-v8a,x86_64', [string]$NativeInitScript = '')
$ErrorActionPreference = 'Stop'
foreach ($name in @('LEPERAPIA_KEYSTORE','LEPERAPIA_STORE_PASSWORD','LEPERAPIA_KEY_ALIAS','LEPERAPIA_KEY_PASSWORD')) {
    if (-not [Environment]::GetEnvironmentVariable($name)) { throw "Missing signing variable: $name" }
}
$env:LEPERAPIA_ONLINE_BUILD = '1'
$env:EXPO_PUBLIC_REQUIRE_API_URL = '1'
$env:EXPO_PUBLIC_LEPERAPIA_LAN_PREVIEW = '0'
$env:EXPO_PUBLIC_API_URL = 'https://lepera-clinic-backend.vercel.app/api'
$env:NODE_ENV = 'production'
$env:CI = '1'
Push-Location (Split-Path $PSScriptRoot -Parent)
try {
    & npx.cmd expo prebuild --platform android --no-install
    if ($LASTEXITCODE -ne 0) { throw 'Android generation failed' }
    $signing = Join-Path $PSScriptRoot 'android-release.init.gradle'
    Push-Location android
    try {
        $buildArgs = @(':app:assembleRelease', "-PreactNativeArchitectures=$Architectures", '--max-workers=2', '--no-daemon', '-I', $signing)
        if ($NativeInitScript) { $buildArgs += @('-I', $NativeInitScript) }
        & .\gradlew.bat @buildArgs
        if ($LASTEXITCODE -ne 0) { throw 'Android build failed' }
    } finally { Pop-Location }
} finally { Pop-Location }
