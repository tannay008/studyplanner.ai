const { spawn, execSync } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

console.log('\n========================================================');
console.log('   StudyFlow - Intelligent Self-Healing Launcher');
console.log('========================================================\n');

// 1. Kill potentially stuck processes holding our ports
function killStuckProcesses() {
    console.log('[1/4] Clearing "Zombie" processes on ports 5000 and 5173...');
    const ports = [5000, 5173];
    
    ports.forEach(port => {
        try {
            const cmd = process.platform === 'win32' 
                ? `netstat -ano | findstr :${port}` 
                : `lsof -i :${port} -t`;
            
            const output = execSync(cmd, { encoding: 'utf8' }).trim();
            if (output) {
                const lines = output.split('\n');
                lines.forEach(line => {
                    const parts = line.trim().split(/\s+/);
                    // On Windows netstat, the PID is the last element
                    const pid = parts[parts.length - 1];
                    if (pid && !isNaN(pid) && pid !== '0' && pid !== process.pid.toString()) {
                        console.log(`      Found process ${pid} on port ${port}. Terminating...`);
                        try {
                            execSync(process.platform === 'win32' ? `taskkill /F /PID ${pid} /T` : `kill -9 ${pid}`, { stdio: 'ignore' });
                        } catch (err) {
                            // Might already be gone
                        }
                    }
                });
            }
        } catch (e) {
            // No process found on this port (execSync throws if no match)
        }
    });
    console.log('      Environment cleared.');
}

// 2. Start Services
function startServices() {
    console.log('[2/4] Initializing Backend (5000) and Dashboard (Static/Dev)...');
    
    // We check if we are in dev or prod mode based on NODE_ENV in backend/.env
    let isDev = false;
    try {
        const envPath = path.join(__dirname, 'backend', '.env');
        if (fs.existsSync(envPath)) {
            const env = fs.readFileSync(envPath, 'utf8');
            isDev = env.includes('NODE_ENV=development');
        }
    } catch (e) {}

    const cmd = 'npm';
    const args = ['run', 'dev'];

    const devProcess = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {
        cwd: process.cwd(),
        stdio: 'inherit',
        shell: true
    });

    devProcess.on('exit', (code) => {
        if (code !== 0 && code !== null) {
            console.warn(`\n[Launcher] Services died (code ${code}). Auto-restarting in 5 seconds...\n`);
            setTimeout(startServices, 5000);
        } else {
            console.log('\n[Launcher] Services stopped gracefully.\n');
        }
    });

    devProcess.on('error', (err) => {
        console.error('      [Launcher Error] Failed to start services:', err);
    });
}

// 3. Wait and Verify
async function verifyPort(port) {
    return new Promise((resolve) => {
        const timeout = setTimeout(() => resolve(false), 2000);
        const req = http.get(`http://localhost:${port}/api/health`, (res) => {
            clearTimeout(timeout);
            // Check if it's a JSON response (means backend logic is active)
            const isJson = res.headers['content-type']?.includes('application/json');
            if (res.statusCode === 200 && isJson) {
                resolve(true);
            } else {
                resolve(false);
            }
        });
        req.on('error', () => {
            clearTimeout(timeout);
            resolve(false);
        });
    });
}

async function monitorStartup() {
    console.log('[3/4] Port Verification in progress...');
    let backendReady = false;
    let attempts = 0;

    const interval = setInterval(async () => {
        attempts++;
        if (!backendReady) backendReady = await verifyPort(5000);

        if (backendReady) {
            clearInterval(interval);
            console.log('\n========================================================');
            console.log('   STATUS: ALL SYSTEMS GO! 🚀');
            console.log('   DASHBOARD READY AT: http://localhost:5000/app/');
            console.log('========================================================\n');
            
            // Auto-open only if not running in a silent background script
            if (!process.env.SILENT_MODE) {
                console.log('   Opening StudyFlow Dashboard...');
                const openCmd = process.platform === 'win32' ? 'start' : 'open';
                spawn(process.platform === 'win32' ? 'cmd.exe' : 'sh', 
                      process.platform === 'win32' ? ['/c', 'start http://localhost:5000/app/'] : ['-c', 'open http://localhost:5000/app/']);
            }
        }

        if (attempts > 60) { // 60 seconds wait
            console.log('      [Waiting] Still preparing services... (Attempt ' + attempts + ')');
            attempts = 0;
        }
    }, 1000);
}

// 4. Persistence Setup (Informational)
function checkPersistence() {
    console.log('[4/4] Persistence check: You can use "setup_persistence.bat" to auto-start.');
}

// Execute Sequence
try {
    killStuckProcesses();
    startServices();
    monitorStartup();
    checkPersistence();
} catch (e) {
    console.error('CRITICAL ERROR: Failed to launch StudyFlow services.');
    console.error(e);
}

// Keep the process alive
process.stdin.resume();

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down StudyFlow services...');
    process.exit();
});
