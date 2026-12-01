# Install Node.js if not present, install dependencies, run tests, and start the dev server
# Save this as setup.ps1 and run it from PowerShell.

# Check for Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js is not installed. Please download and install it from https://nodejs.org/en/download/"
    exit 1
}

# Navigate to project root
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

# Install npm dependencies
Write-Host "Installing npm dependencies..."
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "npm install failed"; exit $LASTEXITCODE }

# Run tests
Write-Host "Running test suite..."
npm test
if ($LASTEXITCODE -ne 0) { Write-Host "Tests failed"; exit $LASTEXITCODE }

# Start dev server
Write-Host "Starting Vite dev server..."
npm run dev
