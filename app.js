/**
 * AeroShield - Air Quality Prediction & Monitoring Dashboard Logic
 * Core Frontend controller: routes, simulations, charts, map, and predictions.
 */

// ==========================================
// 1. Initial State & Station Definitions
// ==========================================
const STATE = {
    theme: 'dark',
    activeTab: 'dashboard',
    alertThreshold: 150,
    simulationSpeed: 'realtime', // 'realtime' (1x), 'demo' (10x), 'paused' (0x)
    selectedStation: 'all', // 'all', 'downtown', 'industrial', 'residential', 'highway', 'suburbs'
    notifications: [
        { id: 1, type: 'info', title: 'System Initialized', desc: 'AeroShield online and monitoring remote stations.', time: 'Just now', unread: true },
        { id: 2, type: 'warning', title: 'PM10 Alert', desc: 'Slight PM10 surge detected in industrial zone.', time: '10m ago', unread: true }
    ],
    browserNotifications: true,
    lastHeartbeat: new Date(),
    isLoggedIn: false,
    username: null
};

// Base coordinates for simulated state (Tamil Nadu, India)
const MAP_CENTER = [11.1271, 78.6569];

const STATIONS = {
    downtown: {
        id: 'downtown',
        name: 'Chennai (Kathipara)',
        type: 'Urban / Commercial',
        coords: [13.0084, 80.2036],
        basePollutants: { pm2_5: 45, pm10: 85, no2: 35, o3: 30, co: 1.1, so2: 5.5 },
        factors: { traffic: 1.8, industrial: 1.0, dispersion: 0.9 },
        weather: { temp: 32, humidity: 72, windSpeed: 12.2, windDir: 'NE', pressure: 1011, visibility: 6.5, rainChance: 15 },
        history: [],
        anomaly: null // 'fire', 'traffic-jam'
    },
    industrial: {
        id: 'industrial',
        name: 'Coimbatore (Gandhipuram)',
        type: 'Industrial / Manufacturing',
        coords: [11.0168, 76.9558],
        basePollutants: { pm2_5: 35, pm10: 72, no2: 24, o3: 28, co: 0.8, so2: 12.4 },
        factors: { traffic: 1.1, industrial: 1.9, dispersion: 0.9 },
        weather: { temp: 30, humidity: 65, windSpeed: 9.4, windDir: 'NE', pressure: 1012, visibility: 8.0, rainChance: 10 },
        history: [],
        anomaly: null
    },
    residential: {
        id: 'residential',
        name: 'Madurai (Mattuthavani)',
        type: 'Urban Green Space',
        coords: [9.9252, 78.1198],
        basePollutants: { pm2_5: 28, pm10: 60, no2: 18, o3: 35, co: 0.6, so2: 3.2 },
        factors: { traffic: 0.8, industrial: 0.4, dispersion: 1.1 },
        weather: { temp: 33, humidity: 55, windSpeed: 8.8, windDir: 'NE', pressure: 1010, visibility: 9.0, rainChance: 8 },
        history: [],
        anomaly: null
    },
    highway: {
        id: 'highway',
        name: 'Trichy (Chatram)',
        type: 'Transportation Trunk',
        coords: [10.7905, 78.7047],
        basePollutants: { pm2_5: 32, pm10: 68, no2: 22, o3: 32, co: 0.7, so2: 4.1 },
        factors: { traffic: 2.2, industrial: 0.7, dispersion: 1.0 },
        weather: { temp: 34, humidity: 58, windSpeed: 10.5, windDir: 'E', pressure: 1011, visibility: 7.5, rainChance: 12 },
        history: [],
        anomaly: null
    },
    suburbs: {
        id: 'suburbs',
        name: 'Salem (Five Roads)',
        type: 'Suburban Industrial Boundary',
        coords: [11.6643, 78.1460],
        basePollutants: { pm2_5: 25, pm10: 55, no2: 16, o3: 34, co: 0.5, so2: 2.8 },
        factors: { traffic: 0.6, industrial: 0.5, dispersion: 1.3 },
        weather: { temp: 31, humidity: 60, windSpeed: 11.5, windDir: 'NE', pressure: 1013, visibility: 8.0, rainChance: 5 },
        history: [],
        anomaly: null
    }
};

// ==========================================
// 2. Health Guideline Recommendations
// ==========================================
const HEALTH_GUIDELINES = {
    good: {
        general: [
            { icon: 'fa-check', title: 'Outdoor Activities Recommended', desc: 'Perfect time for hiking, running, or outdoor games.' },
            { icon: 'fa-house-user', title: 'Open Windows for Ventilation', desc: 'Inflow of fresh outdoor air improves indoor environment.' }
        ],
        sensitive: [
            { icon: 'fa-check', title: 'No Precautions Needed', desc: 'Enjoy normal outdoor exposure; air quality is ideal.' }
        ],
        elderly: [
            { icon: 'fa-face-smile', title: 'Great Day for Walks', desc: 'Perfect weather for park visits or stretching outdoors.' }
        ],
        outdoors: [
            { icon: 'fa-thumbs-up', title: 'Optimal Conditions', desc: 'Perform heavy manual labor or long outdoor shifts without concern.' }
        ]
    },
    moderate: {
        general: [
            { icon: 'fa-check', title: 'Normal Activities', desc: 'AQI is safe for outdoor activities; minor pollution.' },
            { icon: 'fa-window-maximize', title: 'Ventilation is Safe', desc: 'Feel free to air out rooms, though sensitive members should monitor.' }
        ],
        sensitive: [
            { icon: 'fa-mask', title: 'Consider Protective Gear', desc: 'If performing heavy activities outdoors, a simple mask helps sensitive asthmatics.' },
            { icon: 'fa-circle-question', title: 'Monitor Symptoms', desc: 'Watch for coughing, shortness of breath, or raw throat feelings.' }
        ],
        elderly: [
            { icon: 'fa-heart', title: 'Mild Precaution', desc: 'Avoid heavy running outdoors; opt for moderate pacing.' }
        ],
        outdoors: [
            { icon: 'fa-user-nurse', title: 'Standard Safety', desc: 'Stay hydrated; no major adjustments needed.' }
        ]
    },
    sensitive: {
        general: [
            { icon: 'fa-triangle-exclamation', title: 'Reduce Heavy Exertion', desc: 'Limit intense running or sports. Switch to walking.' }
        ],
        sensitive: [
            { icon: 'fa-ban', title: 'Avoid Outdoor Workouts', desc: 'Move cardiovascular exercises indoors.' },
            { icon: 'fa-mask', title: 'Wear Face Coverage', desc: 'Use an N95 mask if you must walk outside near busy roads.' },
            { icon: 'fa-wind', title: 'Run Air Purifier', desc: 'Turn on indoor filters to eliminate particulate infiltration.' }
        ],
        elderly: [
            { icon: 'fa-house-laptop', title: 'Stay Inside if Sensitive', desc: 'Keep children inside during mid-day ozone peaks.' }
        ],
        outdoors: [
            { icon: 'fa-clock', title: 'Take Frequent Breaks', desc: 'Rest inside air-conditioned rooms at regular intervals.' }
        ]
    },
    unhealthy: {
        general: [
            { icon: 'fa-ban', title: 'Avoid Strenuous Outdoors', desc: 'No outdoor sports or marathons. Move gym routines indoors.' },
            { icon: 'fa-mask', title: 'Wear Protective Masks', desc: 'N95 masks are highly recommended when commuting.' },
            { icon: 'fa-xmark', title: 'Close Windows', desc: 'Avoid opening windows to prevent particulate soot accumulation.' }
        ],
        sensitive: [
            { icon: 'fa-circle-exclamation', title: 'Stay Strictly Indoors', desc: 'Remain in air-filtered spaces. Keep asthma inhalers close.' }
        ],
        elderly: [
            { icon: 'fa-child', title: 'Protect Youth & Seniors', desc: 'Keep school play indoors. Senior walks should be postponed.' }
        ],
        outdoors: [
            { icon: 'fa-shield-halved', title: 'Mandatory PPE', desc: 'Wear N95 masks at all times. Shift managers should reduce exposure hours.' }
        ]
    }
};

// ==========================================
// 3. EPA Standard AQI Calculations
// ==========================================
/**
 * Calculate AQI component index based on EPA standard linear interpolation
 */
function calculateAqiIndex(concentration, breakpoints) {
    for (let i = 0; i < breakpoints.length; i++) {
        const bp = breakpoints[i];
        if (concentration >= bp.cMin && concentration <= bp.cMax) {
            return Math.round(
                ((bp.aqiMax - bp.aqiMin) / (bp.cMax - bp.cMin)) * (concentration - bp.cMin) + bp.aqiMin
            );
        }
    }
    // If concentration exceeds the highest breakpoint
    const maxBp = breakpoints[breakpoints.length - 1];
    return Math.round(maxBp.aqiMax);
}

// AQI Pollutant Breakpoints (EPA Standard)
const BREAKPOINTS = {
    pm2_5: [
        { cMin: 0.0, cMax: 12.0, aqiMin: 0, aqiMax: 50 },
        { cMin: 12.1, cMax: 35.4, aqiMin: 51, aqiMax: 100 },
        { cMin: 35.5, cMax: 55.4, aqiMin: 101, aqiMax: 150 },
        { cMin: 55.5, cMax: 150.4, aqiMin: 151, aqiMax: 200 },
        { cMin: 150.5, cMax: 250.4, aqiMin: 201, aqiMax: 300 },
        { cMin: 250.5, cMax: 500.4, aqiMin: 301, aqiMax: 500 }
    ],
    pm10: [
        { cMin: 0, cMax: 54, aqiMin: 0, aqiMax: 50 },
        { cMin: 55, cMax: 154, aqiMin: 51, aqiMax: 100 },
        { cMin: 155, cMax: 254, aqiMin: 101, aqiMax: 150 },
        { cMin: 255, cMax: 354, aqiMin: 151, aqiMax: 200 },
        { cMin: 355, cMax: 424, aqiMin: 201, aqiMax: 300 },
        { cMin: 425, cMax: 604, aqiMin: 301, aqiMax: 500 }
    ],
    no2: [
        { cMin: 0, cMax: 53, aqiMin: 0, aqiMax: 50 },
        { cMin: 54, cMax: 100, aqiMin: 51, aqiMax: 100 },
        { cMin: 101, cMax: 360, aqiMin: 101, aqiMax: 150 },
        { cMin: 361, cMax: 649, aqiMin: 151, aqiMax: 200 },
        { cMin: 650, cMax: 1249, aqiMin: 201, aqiMax: 300 },
        { cMin: 1250, cMax: 2049, aqiMin: 301, aqiMax: 500 }
    ],
    o3: [ // 8-hour ozone in ppb (concentration input is in ug/m3, we convert roughly: 1 ppb = 2 ug/m3)
        { cMin: 0, cMax: 54, aqiMin: 0, aqiMax: 50 },
        { cMin: 55, cMax: 70, aqiMin: 51, aqiMax: 100 },
        { cMin: 71, cMax: 85, aqiMin: 101, aqiMax: 150 },
        { cMin: 86, cMax: 105, aqiMin: 151, aqiMax: 200 },
        { cMin: 106, cMax: 200, aqiMin: 201, aqiMax: 300 },
        { cMin: 201, cMax: 600, aqiMin: 301, aqiMax: 500 }
    ],
    co: [ // mg/m3 -> ppm conversion (1 mg/m3 = ~0.87 ppm)
        { cMin: 0.0, cMax: 4.4, aqiMin: 0, aqiMax: 50 },
        { cMin: 4.5, cMax: 9.4, aqiMin: 51, aqiMax: 100 },
        { cMin: 9.5, cMax: 12.4, aqiMin: 101, aqiMax: 150 },
        { cMin: 12.5, cMax: 15.4, aqiMin: 151, aqiMax: 200 },
        { cMin: 15.5, cMax: 30.4, aqiMin: 201, aqiMax: 300 },
        { cMin: 30.5, cMax: 50.4, aqiMin: 301, aqiMax: 500 }
    ],
    so2: [
        { cMin: 0, cMax: 35, aqiMin: 0, aqiMax: 50 },
        { cMin: 36, cMax: 75, aqiMin: 51, aqiMax: 100 },
        { cMin: 76, cMax: 185, aqiMin: 101, aqiMax: 150 },
        { cMin: 186, cMax: 304, aqiMin: 151, aqiMax: 200 },
        { cMin: 305, cMax: 604, aqiMin: 201, aqiMax: 300 },
        { cMin: 605, cMax: 1004, aqiMin: 301, aqiMax: 500 }
    ]
};

/**
 * Calculate station parameters and final AQI
 */
function updateStationCalculations(station) {
    const p = station.basePollutants;
    
    // Convert current values to their individual AQI indices
    // Ozone O3: ug/m3 to ppb conversion divisor ~2
    const aqi_pm2_5 = calculateAqiIndex(p.pm2_5, BREAKPOINTS.pm2_5);
    const aqi_pm10 = calculateAqiIndex(p.pm10, BREAKPOINTS.pm10);
    const aqi_no2 = calculateAqiIndex(p.no2, BREAKPOINTS.no2);
    const aqi_o3 = calculateAqiIndex(p.o3 / 2, BREAKPOINTS.o3); 
    const aqi_co = calculateAqiIndex(p.co, BREAKPOINTS.co);
    const aqi_so2 = calculateAqiIndex(p.so2, BREAKPOINTS.so2);

    // Final AQI is the maximum of all pollutant indices
    const indices = [
        { name: 'PM2.5', val: aqi_pm2_5 },
        { name: 'PM10', val: aqi_pm10 },
        { name: 'NO2', val: aqi_no2 },
        { name: 'O3', val: aqi_o3 },
        { name: 'CO', val: aqi_co },
        { name: 'SO2', val: aqi_so2 }
    ];

    const maxIndex = indices.reduce((max, curr) => (curr.val > max.val ? curr : max), { name: 'None', val: 0 });

    station.aqi = maxIndex.val;
    station.dominantPollutant = maxIndex.name;

    // Set categorization properties
    const categoryInfo = getAqiCategory(station.aqi);
    station.category = categoryInfo.name;
    station.categoryClass = categoryInfo.class;
}

/**
 * Helper to fetch AQI labels, styles, and details
 */
function getAqiCategory(aqi) {
    if (aqi <= 50) return { name: 'Good', class: 'good', color: 'var(--aqi-good)', glow: 'var(--aqi-good-glow)', text: 'Air quality is satisfactory, and air pollution poses little or no risk.' };
    if (aqi <= 100) return { name: 'Moderate', class: 'moderate', color: 'var(--aqi-moderate)', glow: 'var(--aqi-moderate-glow)', text: 'Air quality is acceptable; however, some pollutants may cause moderate health concern for unusually sensitive individuals.' };
    if (aqi <= 150) return { name: 'Unhealthy for Sensitive', class: 'sensitive', color: 'var(--aqi-sensitive)', glow: 'var(--aqi-sensitive-glow)', text: 'Members of sensitive groups (asthmatics, children, elderly) may experience health effects. General public not likely affected.' };
    if (aqi <= 200) return { name: 'Unhealthy', class: 'unhealthy', color: 'var(--aqi-unhealthy)', glow: 'var(--aqi-unhealthy-glow)', text: 'Everyone may begin to experience health effects; members of sensitive groups may experience more serious health effects.' };
    if (aqi <= 300) return { name: 'Very Unhealthy', class: 'very-unhealthy', color: 'var(--aqi-very-unhealthy)', glow: 'var(--aqi-very-unhealthy-glow)', text: 'Health alert: Everyone may experience more serious health effects. Outdoor activities should be restricted.' };
    return { name: 'Hazardous', class: 'hazardous', color: 'var(--aqi-hazardous)', glow: 'var(--aqi-hazardous-glow)', text: 'Health warning of emergency conditions: Everyone is more likely to experience severe health issues. Avoid all outdoor exposures.' };
}

// ==========================================
// 4. Data Seeding & Simulation Tick
// ==========================================
/**
 * Seeds starting history data to make charts look populated immediately.
 */
function seedHistory() {
    const hours = 24;
    const now = new Date();

    Object.keys(STATIONS).forEach(id => {
        const station = STATIONS[id];
        station.history = [];
        
        for (let i = hours - 1; i >= 0; i--) {
            const histTime = new Date(now.getTime() - i * 60 * 60 * 1000);
            
            // Random variation around default values to simulate history
            const factor = 0.8 + Math.random() * 0.4;
            const histPollutants = {};
            Object.keys(station.basePollutants).forEach(key => {
                histPollutants[key] = Math.round(station.basePollutants[key] * factor * 100) / 100;
            });
            
            const histStation = {
                time: histTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
                basePollutants: histPollutants
            };
            updateStationCalculations(histStation);
            station.history.push(histStation);
        }
        
        // Match current state to the last history item
        const lastHist = station.history[station.history.length - 1];
        station.aqi = lastHist.aqi;
        station.dominantPollutant = lastHist.dominantPollutant;
        station.category = lastHist.category;
        station.categoryClass = lastHist.categoryClass;
    });
}

/**
 * Telemetry Simulation Core Loop
 */
function simulationTick() {
    if (STATE.simulationSpeed === 'paused') return;

    STATE.lastHeartbeat = new Date();
    const clockText = STATE.lastHeartbeat.toLocaleTimeString();
    
    // Logging stream updates
    const logConsole = document.getElementById('telemetry-console');
    
    Object.keys(STATIONS).forEach(id => {
        const station = STATIONS[id];
        
        // 1. Mutate meteorological parameters slightly
        const w = station.weather;
        w.temp += (Math.random() - 0.5) * 0.2;
        w.humidity += Math.round((Math.random() - 0.5) * 2);
        w.humidity = Math.max(10, Math.min(100, w.humidity));
        w.windSpeed += (Math.random() - 0.5) * 0.5;
        w.windSpeed = Math.max(0.5, Math.min(45, w.windSpeed));
        
        // 2. Base pollutant fluctuations
        let driftMultiplier = 1.0;
        
        // Anomaly overrides
        if (station.anomaly === 'fire') {
            driftMultiplier = 4.2;
            station.basePollutants.pm2_5 += Math.random() * 8 + 5;
            station.basePollutants.co += Math.random() * 0.4 + 0.1;
            station.basePollutants.so2 += Math.random() * 1.5 + 0.5;
        } else if (station.anomaly === 'traffic-jam') {
            driftMultiplier = 2.5;
            station.basePollutants.no2 += Math.random() * 4 + 1.5;
            station.basePollutants.pm2_5 += Math.random() * 2 + 0.8;
            station.basePollutants.co += Math.random() * 0.15 + 0.05;
        } else {
            // General brownian walk toward base levels
            Object.keys(station.basePollutants).forEach(key => {
                const baseVal = STATIONS[id].basePollutants[key];
                const curVal = station.basePollutants[key];
                const drift = (baseVal - curVal) * 0.08; // attraction to base
                const noise = (Math.random() - 0.5) * (baseVal * 0.15); // random noise
                
                station.basePollutants[key] = Math.max(0.1, Math.round((curVal + drift + noise) * 100) / 100);
            });
        }
        
        // Ensure values remain caps/floors
        station.basePollutants.pm2_5 = Math.max(0.5, Math.round(station.basePollutants.pm2_5 * 10) / 10);
        station.basePollutants.pm10 = Math.max(1.0, Math.round(station.basePollutants.pm10 * 10) / 10);
        station.basePollutants.no2 = Math.max(0.5, Math.round(station.basePollutants.no2 * 10) / 10);
        station.basePollutants.o3 = Math.max(0.5, Math.round(station.basePollutants.o3 * 10) / 10);
        station.basePollutants.co = Math.max(0.01, Math.round(station.basePollutants.co * 100) / 100);
        station.basePollutants.so2 = Math.max(0.1, Math.round(station.basePollutants.so2 * 10) / 10);

        // Compute updated AQI
        updateStationCalculations(station);
        
        // Save to history (shift oldest out)
        const histItem = {
            time: STATE.lastHeartbeat.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }),
            basePollutants: JSON.parse(JSON.stringify(station.basePollutants)),
            aqi: station.aqi,
            dominantPollutant: station.dominantPollutant,
            category: station.category,
            categoryClass: station.categoryClass
        };
        station.history.push(histItem);
        if (station.history.length > 30) {
            station.history.shift();
        }

        // Check for threshold crossings
        if (station.aqi >= STATE.alertThreshold) {
            triggerAlert(station.name, station.aqi, station.category);
        }
    });

    // Write to Telemetry console (limit line count)
    if (logConsole) {
        const randId = Object.keys(STATIONS)[Math.floor(Math.random() * 5)];
        const targetStation = STATIONS[randId];
        const logLine = document.createElement('div');
        logLine.className = 'console-line';
        if (targetStation.aqi >= 150) {
            logLine.className = 'console-line alert';
        }
        logLine.innerText = `[${clockText}] Feeding node ID: [${targetStation.id}] -> AQI: ${targetStation.aqi} (${targetStation.category}). PM2.5: ${targetStation.basePollutants.pm2_5} ug/m3.`;
        logConsole.appendChild(logLine);
        logConsole.scrollTop = logConsole.scrollHeight;

        if (logConsole.children.length > 25) {
            logConsole.removeChild(logConsole.firstChild);
        }
    }

    // Refresh active panel components
    updateDashboardUI();
    updateMapMarkers();
    updateAnalyticsCharts();
    updateHealthUI();
    
    // Heartbeat online pulse in settings
    const heartbeatNode = document.getElementById('settings-heartbeat');
    if (heartbeatNode) {
        heartbeatNode.innerText = `Online (${clockText})`;
    }
}

// ==========================================
// 5. User Notification Center
// ==========================================
let activeAlerts = new Set(); // Prevent triggering duplicate active alerts in same cycle

function triggerAlert(stationName, aqi, category) {
    const alertKey = `${stationName}-${category}`;
    if (activeAlerts.has(alertKey)) return;
    
    activeAlerts.add(alertKey);
    // Remove from active block after 60s
    setTimeout(() => activeAlerts.delete(alertKey), 60000);

    // 1. Play Simulated Chime
    if (STATE.browserNotifications) {
        playSystemChime();
    }

    // 2. Add to State notifications array
    const newAlert = {
        id: Date.now(),
        type: 'danger',
        title: 'Critical AQI Warning',
        desc: `${stationName} index crossed safety levels to ${aqi} (${category}).`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        unread: true
    };
    STATE.notifications.unshift(newAlert);
    updateNotificationsUI();

    // 3. Spawn Visual Toast Notification
    const container = document.getElementById('toast-container');
    if (container) {
        const toast = document.createElement('div');
        toast.className = 'toast toast-danger';
        toast.innerHTML = `
            <i class="fa-solid fa-triangle-exclamation"></i>
            <div class="toast-body">
                <span class="toast-title">AeroShield Alert</span>
                <span class="toast-text">${stationName} index spiked to ${aqi} (${category}).</span>
            </div>
        `;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(50px) scale(0.9)';
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    // 4. Reveal Header Warning Banner
    const banner = document.getElementById('critical-alert-banner');
    const bannerAqi = document.getElementById('banner-aqi-value');
    const bannerStation = document.getElementById('banner-station-name');
    if (banner && bannerAqi && bannerStation) {
        bannerAqi.innerText = aqi;
        bannerStation.innerText = stationName;
        banner.classList.remove('hidden');
    }
}

function playSystemChime() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5 chord note
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
    } catch(e) {
        console.warn('Audio contextual initialization blocked by user interaction policy.');
    }
}

function updateNotificationsUI() {
    const list = document.getElementById('notification-list');
    const badge = document.getElementById('alert-badge');
    
    if (!list) return;
    
    list.innerHTML = '';
    const unreadCount = STATE.notifications.filter(n => n.unread).length;
    
    if (badge) {
        badge.innerText = unreadCount;
        badge.style.display = unreadCount > 0 ? 'flex' : 'none';
    }

    if (STATE.notifications.length === 0) {
        list.innerHTML = `<div style="padding: 20px; text-align: center; font-size: 11px; color: var(--text-muted);">No active notifications.</div>`;
        return;
    }

    STATE.notifications.forEach(n => {
        const item = document.createElement('div');
        item.className = `notification-item ${n.unread ? 'unread' : ''} ${n.type}`;
        item.innerHTML = `
            <i class="fa-solid ${n.type === 'danger' ? 'fa-triangle-exclamation' : n.type === 'warning' ? 'fa-circle-exclamation' : 'fa-circle-info'}"></i>
            <div class="notification-info">
                <span class="title">${n.title}</span>
                <span class="desc">${n.desc}</span>
                <span class="time">${n.time}</span>
            </div>
        `;
        item.onclick = () => {
            n.unread = false;
            updateNotificationsUI();
        };
        list.appendChild(item);
    });
}

// ==========================================
// 6. Dashboard Panel Updates
// ==========================================
function updateDashboardUI() {
    // Get currently selected station data or compute aggregate city average
    let pm2_5 = 0, pm10 = 0, no2 = 0, o3 = 0, co = 0, so2 = 0, aqi = 0;
    let temp = 0, humidity = 0, windSpeed = 0, pressure = 0, visibility = 0, rainChance = 0;
    let name = 'Overall City Average';
    let windDir = 'NE';
    let count = Object.keys(STATIONS).length;
    let dominant = 'PM2.5';

    if (STATE.selectedStation === 'all') {
        Object.keys(STATIONS).forEach(id => {
            const st = STATIONS[id];
            pm2_5 += st.basePollutants.pm2_5;
            pm10 += st.basePollutants.pm10;
            no2 += st.basePollutants.no2;
            o3 += st.basePollutants.o3;
            co += st.basePollutants.co;
            so2 += st.basePollutants.so2;
            aqi += st.aqi;
            
            temp += st.weather.temp;
            humidity += st.weather.humidity;
            windSpeed += st.weather.windSpeed;
            pressure += st.weather.pressure;
            visibility += st.weather.visibility;
            rainChance += st.weather.rainChance;
        });

        pm2_5 = Math.round((pm2_5 / count) * 10) / 10;
        pm10 = Math.round((pm10 / count) * 10) / 10;
        no2 = Math.round((no2 / count) * 10) / 10;
        o3 = Math.round((o3 / count) * 10) / 10;
        co = Math.round((co / count) * 100) / 100;
        so2 = Math.round((so2 / count) * 10) / 10;
        aqi = Math.round(aqi / count);
        
        temp = Math.round(temp / count);
        humidity = Math.round(humidity / count);
        windSpeed = Math.round((windSpeed / count) * 10) / 10;
        pressure = Math.round(pressure / count);
        visibility = Math.round((visibility / count) * 10) / 10;
        rainChance = Math.round(rainChance / count);
        
        // Find dominant pollutant overall
        const aqi_pm2_5 = calculateAqiIndex(pm2_5, BREAKPOINTS.pm2_5);
        const aqi_pm10 = calculateAqiIndex(pm10, BREAKPOINTS.pm10);
        const aqi_no2 = calculateAqiIndex(no2, BREAKPOINTS.no2);
        const aqi_o3 = calculateAqiIndex(o3 / 2, BREAKPOINTS.o3);
        const aqi_co = calculateAqiIndex(co, BREAKPOINTS.co);
        const aqi_so2 = calculateAqiIndex(so2, BREAKPOINTS.so2);
        const list = [{n:'PM2.5', v:aqi_pm2_5}, {n:'PM10', v:aqi_pm10}, {n:'NO2', v:aqi_no2}, {n:'O3', v:aqi_o3}, {n:'CO', v:aqi_co}, {n:'SO2', v:aqi_so2}];
        dominant = list.reduce((max, c) => (c.v > max.v ? c : max), {n:'PM2.5', v:0}).n;

    } else {
        const st = STATIONS[STATE.selectedStation];
        pm2_5 = st.basePollutants.pm2_5;
        pm10 = st.basePollutants.pm10;
        no2 = st.basePollutants.no2;
        o3 = st.basePollutants.o3;
        co = st.basePollutants.co;
        so2 = st.basePollutants.so2;
        aqi = st.aqi;
        
        temp = Math.round(st.weather.temp);
        humidity = st.weather.humidity;
        windSpeed = Math.round(st.weather.windSpeed * 10) / 10;
        windDir = st.weather.windDir;
        pressure = st.weather.pressure;
        visibility = st.weather.visibility;
        rainChance = st.weather.rainChance;
        
        name = st.name;
        dominant = st.dominantPollutant;
    }

    const cat = getAqiCategory(aqi);

    // Update Overall AQI elements
    const nodeTitle = document.getElementById('dashboard-station-title');
    const nodeAqi = document.getElementById('dashboard-aqi-value');
    const nodeBadge = document.getElementById('dashboard-aqi-badge');
    const nodeHeader = document.getElementById('dashboard-aqi-status-header');
    const nodeDesc = document.getElementById('dashboard-aqi-status-desc');
    const nodeDominant = document.getElementById('dominant-pollutant-name');
    const nodeProgressCircle = document.getElementById('gauge-progress-circle');

    if (nodeTitle) nodeTitle.innerText = name;
    if (nodeAqi) nodeAqi.innerText = aqi;
    if (nodeBadge) {
        nodeBadge.innerText = cat.name;
        nodeBadge.style.backgroundColor = cat.color;
    }
    if (nodeHeader) nodeHeader.innerText = cat.text;
    if (nodeDesc) {
        if (aqi <= 50) nodeDesc.innerText = "Excellent conditions. Outdoor breathing is safe for all groups without any precautions.";
        else if (aqi <= 100) nodeDesc.innerText = "Acceptable air quality. Unusually sensitive people should monitor symptoms like wheezing.";
        else if (aqi <= 150) nodeDesc.innerText = "Sensitive individuals (asthma sufferers, children, elderly) should restrict heavy outdoor exertion.";
        else nodeDesc.innerText = "Health warning: Wear protective breathing filters outdoors and close residential windows.";
    }
    if (nodeDominant) nodeDominant.innerText = dominant;

    // Animate Circular Gauge
    if (nodeProgressCircle) {
        // Circumference is 2 * PI * r = 2 * 3.14159 * 85 = 534
        // Circular progress goes from 0 (good) to 300+ (extreme). Cap max percent at 300.
        const pct = Math.min(100, (aqi / 300) * 100);
        const offset = 534 - (pct / 100) * 534;
        nodeProgressCircle.style.strokeDashoffset = offset;
        nodeProgressCircle.style.stroke = cat.color;
    }

    // Update Meteorological indicators
    const mTemp = document.getElementById('weather-temp');
    const mHumidity = document.getElementById('weather-humidity');
    const mWind = document.getElementById('weather-wind');
    const mWindDir = document.getElementById('weather-wind-dir');
    const mPressure = document.getElementById('weather-pressure');
    const mVisibility = document.getElementById('weather-visibility');
    const mRainChance = document.getElementById('weather-rain-chance');
    const mIcon = document.getElementById('weather-main-icon');

    if (mTemp) mTemp.innerText = temp;
    if (mHumidity) mHumidity.innerText = `${humidity}%`;
    if (mWind) mWind.innerText = `${windSpeed} km/h`;
    if (mWindDir) mWindDir.innerText = `${windDir} (${windDir === 'NE' ? '45' : '90'}\u00B0)`;
    if (mPressure) mPressure.innerText = `${pressure} hPa`;
    if (mVisibility) mVisibility.innerText = `${visibility} km`;
    if (mRainChance) mRainChance.innerText = `${rainChance}%`;
    
    if (mIcon) {
        if (rainChance > 50) mIcon.innerHTML = `<i class="fa-solid fa-cloud-showers-heavy"></i>`;
        else if (windSpeed > 15) mIcon.innerHTML = `<i class="fa-solid fa-wind"></i>`;
        else if (temp > 30) mIcon.innerHTML = `<i class="fa-solid fa-sun text-warning"></i>`;
        else mIcon.innerHTML = `<i class="fa-solid fa-cloud-sun"></i>`;
    }

    // Update Meta panel
    const mSource = document.getElementById('aqi-meta-source');
    const mVentIndex = document.getElementById('aqi-meta-ventilation');
    const mPeak = document.getElementById('aqi-meta-peak');
    
    if (mSource) {
        if (dominant === 'PM2.5' || dominant === 'NO2') mSource.innerHTML = `<i class="fa-solid fa-car"></i> Vehicle flow`;
        else if (dominant === 'SO2' || dominant === 'PM10') mSource.innerHTML = `<i class="fa-solid fa-industry"></i> Industrial soot`;
        else mSource.innerHTML = `<i class="fa-solid fa-solar-panel"></i> Photochemical heat`;
    }
    
    if (mVentIndex) {
        const ventCat = windSpeed < 5 ? 'Poor' : windSpeed < 12 ? 'Moderate' : 'Excellent';
        mVentIndex.innerHTML = `<i class="fa-solid fa-wind"></i> ${ventCat} (${windSpeed} km/h)`;
    }
    
    if (mPeak) {
        let historyArr = STATE.selectedStation === 'all' 
            ? STATIONS.downtown.history 
            : STATIONS[STATE.selectedStation].history;
        if (historyArr && historyArr.length > 0) {
            const peakVal = historyArr.reduce((max, item) => (item.aqi > max ? item.aqi : max), 0);
            mPeak.innerText = peakVal;
        } else {
            mPeak.innerText = aqi;
        }
    }

    // Update 6 Pollutant cards
    updatePollutantCard('pm2_5', pm2_5, 15, BREAKPOINTS.pm2_5);
    updatePollutantCard('pm10', pm10, 45, BREAKPOINTS.pm10);
    updatePollutantCard('no2', no2, 25, BREAKPOINTS.no2);
    updatePollutantCard('o3', o3, 100, BREAKPOINTS.o3);
    updatePollutantCard('co', co, 4, BREAKPOINTS.co);
    updatePollutantCard('so2', so2, 40, BREAKPOINTS.so2);

    // Update Activity check on Dashboard
    const actList = document.getElementById('dashboard-activity-list');
    if (actList) {
        actList.innerHTML = '';
        const guideKey = aqi <= 50 ? 'good' : aqi <= 100 ? 'moderate' : aqi <= 150 ? 'sensitive' : 'unhealthy';
        const generalCohort = HEALTH_GUIDELINES[guideKey].general[0];
        const sensitiveCohort = HEALTH_GUIDELINES[guideKey].sensitive[0];
        
        const items = [
            { title: 'Outdoor Cardio', rec: generalCohort.title, icon: 'fa-person-running', statusClass: aqi <= 100 ? 'ok' : 'avoid' },
            { title: 'Ventilating Rooms', rec: aqi <= 100 ? 'Open windows safe' : 'Avoid draft intakes', icon: 'fa-door-open', statusClass: aqi <= 100 ? 'ok' : 'caution' },
            { title: 'Sensitive Groups', rec: sensitiveCohort.desc, icon: 'fa-users-line', statusClass: aqi <= 50 ? 'ok' : aqi <= 150 ? 'caution' : 'avoid' }
        ];

        items.forEach(item => {
            const row = document.createElement('div');
            row.className = `activity-item ${item.statusClass}`;
            row.innerHTML = `
                <div class="act-icon"><i class="fa-solid ${item.icon}"></i></div>
                <div class="act-info">
                    <span class="act-title">${item.title}</span>
                    <span class="act-recommendation">${item.rec}</span>
                </div>
            `;
            actList.appendChild(row);
        });
    }
}

function updatePollutantCard(id, val, whoLimit, breakpointArray) {
    const valNode = document.getElementById(`${id}-value`);
    const statusNode = document.getElementById(`${id}-status`);
    const barNode = document.getElementById(`${id}-bar`);
    const whoNode = document.getElementById(`${id}-who-pct`);
    const wrapper = document.querySelector(`[data-pollutant="${id}"]`);

    if (!valNode) return;

    valNode.innerText = val;
    
    // Calculate category status
    const compAqi = calculateAqiIndex(id === 'o3' ? val/2 : val, breakpointArray);
    const cat = getAqiCategory(compAqi);

    if (statusNode) {
        statusNode.innerText = cat.name;
    }

    if (barNode) {
        // Limit max bar width ratio to 100%
        const maxLimit = whoLimit * 2.5;
        const widthPct = Math.min(100, Math.round((val / maxLimit) * 100));
        barNode.style.width = `${widthPct}%`;
    }

    if (whoNode) {
        const pct = Math.round((val / whoLimit) * 100);
        whoNode.innerText = `${pct}%`;
    }

    // Toggle color classes on card wrapper
    if (wrapper) {
        wrapper.className = `pollutant-pill-card ${cat.class}`;
    }
}

// ==========================================
// 7. ChartJS Implementation
// ==========================================
let historicalChartInstance = null;
let sharesChartInstance = null;

function initializeCharts() {
    const histCanvas = document.getElementById('historicalChart');
    const sharesCanvas = document.getElementById('sharesChart');

    if (!histCanvas || !sharesCanvas) return;

    // 1. Historical Line Chart
    const ctxHist = histCanvas.getContext('2d');
    const defaultData = getHistoricalDataset();

    historicalChartInstance = new Chart(ctxHist, {
        type: 'line',
        data: {
            labels: defaultData.labels,
            datasets: [{
                label: 'AQI Index Value',
                data: defaultData.values,
                borderColor: '#6366f1',
                borderWidth: 3,
                backgroundColor: 'rgba(99, 102, 241, 0.08)',
                fill: true,
                tension: 0.35,
                pointBackgroundColor: '#818cf8',
                pointRadius: 2,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans', size: 10 } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans', size: 10 } },
                    min: 0,
                    max: 200
                }
            }
        }
    });

    // 2. Shares Polar Chart
    const ctxShares = sharesCanvas.getContext('2d');
    sharesChartInstance = new Chart(ctxShares, {
        type: 'polarArea',
        data: {
            labels: ['PM2.5', 'PM10', 'NO2', 'O3', 'CO', 'SO2'],
            datasets: [{
                data: [83, 120, 72, 43, 11, 8],
                backgroundColor: [
                    'rgba(239, 68, 68, 0.45)', // PM2.5 (Red)
                    'rgba(245, 158, 11, 0.45)', // PM10 (Amber)
                    'rgba(99, 102, 241, 0.45)', // NO2 (Indigo)
                    'rgba(16, 185, 129, 0.45)', // O3 (Green)
                    'rgba(168, 85, 247, 0.45)', // CO (Purple)
                    'rgba(6, 182, 212, 0.45)'   // SO2 (Cyan)
                ],
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.1)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans', size: 9 } }
                }
            },
            scales: {
                r: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    angleLines: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { display: false }
                }
            }
        }
    });

    // Build Diurnal Heat Grid
    generateDiurnalHeatGrid();
}

function getHistoricalDataset() {
    const labels = [];
    const values = [];
    
    let historyArr = [];
    if (STATE.selectedStation === 'all') {
        historyArr = STATIONS.downtown.history; // Fallback
    } else {
        historyArr = STATIONS[STATE.selectedStation].history;
    }

    if (historyArr && historyArr.length > 0) {
        historyArr.forEach(item => {
            labels.push(item.time);
            values.push(item.aqi);
        });
    }

    return { labels, values };
}

function updateAnalyticsCharts() {
    if (STATE.activeTab !== 'analytics') return;
    
    // Update Line Chart dataset
    const pollutantTarget = document.getElementById('chart-pollutant-select').value;
    const stationTarget = document.getElementById('chart-station-select').value;
    const scope = document.getElementById('chart-timeframe-select').value;
    
    const labels = [];
    const values = [];
    
    let baseList = [];
    
    if (stationTarget === 'all') {
        // Average coordinates
        const length = STATIONS.downtown.history.length;
        for (let i = 0; i < length; i++) {
            let sum = 0;
            let timeLabel = '';
            Object.keys(STATIONS).forEach(id => {
                const item = STATIONS[id].history[i];
                if (item) {
                    timeLabel = item.time;
                    if (pollutantTarget === 'aqi') sum += item.aqi;
                    else sum += item.basePollutants[pollutantTarget];
                }
            });
            labels.push(timeLabel);
            values.push(Math.round((sum / 5) * 10) / 10);
        }
    } else {
        const hist = STATIONS[stationTarget].history;
        hist.forEach(item => {
            labels.push(item.time);
            if (pollutantTarget === 'aqi') values.push(item.aqi);
            else values.push(item.basePollutants[pollutantTarget]);
        });
    }

    // Limit slice length depending on scope
    let sliceLen = scope === '24h' ? 24 : scope === '7d' ? 14 : 30;
    const labelsSliced = labels.slice(-sliceLen);
    const valuesSliced = values.slice(-sliceLen);

    if (historicalChartInstance) {
        historicalChartInstance.data.labels = labelsSliced;
        historicalChartInstance.data.datasets[0].data = valuesSliced;
        
        // Dynamic colors matching target pollutant
        let labelName = 'Overall AQI';
        if (pollutantTarget !== 'aqi') {
            labelName = pollutantTarget.toUpperCase().replace('_', '.');
            historicalChartInstance.data.datasets[0].borderColor = '#06b6d4';
            historicalChartInstance.data.datasets[0].backgroundColor = 'rgba(6, 182, 212, 0.08)';
            historicalChartInstance.options.scales.y.max = pollutantTarget.includes('pm') ? 150 : 50;
        } else {
            historicalChartInstance.data.datasets[0].borderColor = '#6366f1';
            historicalChartInstance.data.datasets[0].backgroundColor = 'rgba(99, 102, 241, 0.08)';
            historicalChartInstance.options.scales.y.max = 200;
        }
        
        historicalChartInstance.data.datasets[0].label = `${labelName} Value`;
        historicalChartInstance.update('none'); // silent update
    }

    // Update Stats Summary
    const avgNode = document.getElementById('stat-avg');
    const peakNode = document.getElementById('stat-peak');
    const cleanNode = document.getElementById('stat-clean');

    if (valuesSliced.length > 0) {
        const sum = valuesSliced.reduce((a, b) => a + b, 0);
        const avg = Math.round(sum / valuesSliced.length);
        const peak = Math.max(...valuesSliced);
        
        if (avgNode) avgNode.innerText = avg;
        if (peakNode) peakNode.innerText = peak;
        
        if (cleanNode) {
            // Count clean samples (AQI <= 50 or PM2.5 within guideline)
            const cleanCount = valuesSliced.filter(v => pollutantTarget === 'aqi' ? v <= 50 : v <= 15).length;
            const pct = Math.round((cleanCount / valuesSliced.length) * 100);
            cleanNode.innerText = `${pct}%`;
        }
    }

    // Update Polar shares dataset based on selected station
    if (sharesChartInstance) {
        let sourceStation = stationTarget === 'all' ? STATIONS.downtown : STATIONS[stationTarget];
        const p = sourceStation.basePollutants;
        // WHO percentage shares
        const pm2_5_pct = Math.round((p.pm2_5 / 15) * 100);
        const pm10_pct = Math.round((p.pm10 / 45) * 100);
        const no2_pct = Math.round((p.no2 / 25) * 100);
        const o3_pct = Math.round((p.o3 / 100) * 100);
        const co_pct = Math.round((p.co / 4) * 100);
        const so2_pct = Math.round((p.so2 / 40) * 100);

        sharesChartInstance.data.datasets[0].data = [pm2_5_pct, pm10_pct, no2_pct, o3_pct, co_pct, so2_pct];
        sharesChartInstance.update('none');
    }
}

function generateDiurnalHeatGrid() {
    const grid = document.getElementById('diurnal-grid');
    if (!grid) return;

    grid.innerHTML = '';
    
    // Hour offsets showing general diurnal trends (rush hours peaks, night dip)
    const baseHourFactors = [
        38, 35, 32, 28, 30, 48, 72, 94, 115, 102, 88, 74, 
        68, 62, 58, 64, 78, 108, 122, 105, 84, 68, 52, 42
    ];

    baseHourFactors.forEach((val, hr) => {
        const bar = document.createElement('div');
        bar.className = 'diurnal-bar';
        
        const cat = getAqiCategory(val);
        bar.style.backgroundColor = cat.color;
        
        // Tooltip description
        let padHr = hr % 12 === 0 ? 12 : hr % 12;
        let suffix = hr < 12 ? 'AM' : 'PM';
        bar.setAttribute('data-tooltip', `${padHr} ${suffix}: AQI ~${val} (${cat.name})`);
        
        grid.appendChild(bar);
    });
}

// ==========================================
// 8. AI Prediction Engine Logic
// ==========================================
function updateAIPredictor() {
    // Collect slider inputs
    const temp = parseFloat(document.getElementById('sim-temp').value);
    const humidity = parseInt(document.getElementById('sim-humidity').value);
    const windSpeed = parseFloat(document.getElementById('sim-wind').value);
    const traffic = parseInt(document.getElementById('sim-traffic').value);
    const industrial = parseInt(document.getElementById('sim-industrial').value);
    const rain = document.getElementById('sim-rain').checked;
    const winter = document.getElementById('sim-winter').checked;

    // Trigger UI label texts
    document.getElementById('sim-temp-lbl').innerText = `${Math.round(temp)}\u00B0C`;
    document.getElementById('sim-humidity-lbl').innerText = `${humidity}%`;
    document.getElementById('sim-wind-lbl').innerText = `${Math.round(windSpeed)} km/h`;
    
    const trafficNames = ['Very Low', 'Low', 'Normal', 'Heavy Traffic', 'Gridlock Congestion'];
    const indNames = ['Suspended', 'Eco Operations', 'Normal', 'Intensive Surge', 'Emergency / Peak Output'];
    document.getElementById('sim-traffic-lbl').innerText = trafficNames[traffic - 1];
    document.getElementById('sim-industrial-lbl').innerText = indNames[industrial - 1];

    // Mathematical client-side ML fit prediction model
    // 1. Calculate PM2.5
    let pm25 = (traffic * 11) + (industrial * 6) - (windSpeed * 1.2) + temp * 0.15;
    if (winter) pm25 += 14.0; // Inversions hold soot
    if (rain) pm25 -= 18.0;   // Washout effect
    pm25 = Math.max(1.2, Math.round(pm25 * 10) / 10);

    // 2. Calculate PM10
    let pm10 = (traffic * 6) + (industrial * 14) - (windSpeed * 0.8);
    if (rain) pm10 -= 24.0;
    pm10 = Math.max(3.0, Math.round(pm10 * 10) / 10);

    // 3. Calculate NO2
    let no2 = (traffic * 20) + (industrial * 3) - (windSpeed * 1.6);
    if (rain) no2 -= 8.0;
    no2 = Math.max(0.5, Math.round(no2 * 10) / 10);

    // 4. Calculate O3 (Ozone forms in warm, low wind conditions with VOC precursors)
    let o3 = (temp * 2.4) + ((100 - humidity) * 0.4) - (windSpeed * 0.6) + (traffic * 2);
    if (rain) o3 -= 15;
    o3 = Math.max(1.0, Math.round(o3 * 10) / 10);

    // 5. Calculate CO
    let co = (traffic * 0.5) + (industrial * 0.15) - (windSpeed * 0.04);
    co = Math.max(0.02, Math.round(co * 100) / 100);

    // 6. Calculate SO2
    let so2 = (industrial * 8.5) - (windSpeed * 0.6);
    if (rain) so2 -= 10;
    so2 = Math.max(0.1, Math.round(so2 * 10) / 10);

    // Get individual AQI indexes to locate highest dominant overall AQI
    const idx_pm25 = calculateAqiIndex(pm25, BREAKPOINTS.pm2_5);
    const idx_pm10 = calculateAqiIndex(pm10, BREAKPOINTS.pm10);
    const idx_no2 = calculateAqiIndex(no2, BREAKPOINTS.no2);
    const idx_o3 = calculateAqiIndex(o3 / 2, BREAKPOINTS.o3);
    const idx_co = calculateAqiIndex(co, BREAKPOINTS.co);
    const idx_so2 = calculateAqiIndex(so2, BREAKPOINTS.so2);

    const aqiList = [
        { name: 'PM2.5', val: idx_pm25, conc: pm25, unit: 'ug/m3' },
        { name: 'PM10', val: idx_pm10, conc: pm10, unit: 'ug/m3' },
        { name: 'NO2', val: idx_no2, conc: no2, unit: 'ug/m3' },
        { name: 'O3', val: idx_o3, conc: o3, unit: 'ug/m3' },
        { name: 'CO', val: idx_co, conc: co, unit: 'mg/m3' },
        { name: 'SO2', val: idx_so2, conc: so2, unit: 'ug/m3' }
    ];

    const dominant = aqiList.reduce((max, c) => (c.val > max.val ? c : max), { name: 'PM2.5', val: 0 });
    const predAqi = dominant.val;
    const cat = getAqiCategory(predAqi);

    // Update Sphere Gauge
    const sphere = document.getElementById('pred-aqi-sphere');
    const predAqiValNode = document.getElementById('predicted-aqi');
    const predCatNode = document.getElementById('predicted-category');
    
    if (predAqiValNode) predAqiValNode.innerText = predAqi;
    if (predCatNode) predCatNode.innerText = cat.name;
    if (sphere) {
        sphere.style.borderColor = cat.color;
        sphere.style.boxShadow = `0 0 30px ${cat.glow}`;
    }

    // Update Meteoroligical Dispersion Index
    const dispLabel = document.getElementById('dispersion-index-lbl');
    let dispersion = 'Moderate';
    let dispersionClass = 'orange';
    
    if (windSpeed > 18) {
        dispersion = 'Excellent';
        dispersionClass = 'green';
    } else if (windSpeed < 5 || (winter && temp < 0)) {
        dispersion = 'Stagnant (Inversion Risk)';
        dispersionClass = 'red';
    }
    
    if (dispLabel) {
        dispLabel.innerText = dispersion;
        dispLabel.className = ''; // reset
        if (dispersionClass === 'green') dispLabel.style.color = 'var(--aqi-good)';
        else if (dispersionClass === 'red') dispLabel.style.color = 'var(--aqi-unhealthy)';
        else dispLabel.style.color = 'var(--aqi-moderate)';
    }

    // Build explanatory text
    const explanationParagraph = document.getElementById('pred-explanation-paragraph');
    if (explanationParagraph) {
        let reason = '';
        if (rain) {
            reason += 'Precipitation scavenger rain wash is actively rinsing aerosols and heavy particulates from the low troposphere, significantly improving clarity. ';
        }
        if (windSpeed < 6) {
            reason += 'Extremely low wind dispersion is trapping exhaust fumes and particulate matter close to the surface. ';
        } else if (windSpeed > 20) {
            reason += 'High wind shear is rapidly dispersing urban emissions, carrying chemicals away from residential sectors. ';
        }
        if (traffic >= 4) {
            reason += 'Heavily congested traffic nodes are pumping high concentrations of vehicle NO2 and PM2.5 hydrocarbons. ';
        }
        if (industrial >= 4) {
            reason += 'Intense factory operations are introducing high SO2 combustion plumes and dense PM10 dust particles. ';
        }
        if (temp > 32) {
            reason += 'High UV temperatures are accelerating photochemical VOC reactions, spawning secondary ground-level Ozone (O3) smog. ';
        }
        if (reason === '') {
            reason = 'Meteorological parameters are stable. Ambient wind currents are dispersing residential combustion products efficiently, keeping overall values standard.';
        }
        explanationParagraph.innerText = reason;
    }

    // Render bars grid
    const barGrid = document.getElementById('predicted-pollutants-grid');
    if (barGrid) {
        barGrid.innerHTML = '';
        aqiList.forEach(item => {
            const barItem = document.createElement('div');
            barItem.className = 'pred-bar-item';
            
            const whoLimit = item.name === 'PM2.5' ? 15 : item.name === 'PM10' ? 45 : item.name === 'NO2' ? 25 : item.name === 'O3' ? 100 : item.name === 'CO' ? 4 : 40;
            const pct = Math.min(100, Math.round((item.conc / whoLimit) * 100));
            const subCat = getAqiCategory(item.val);
            
            barItem.innerHTML = `
                <div class="pred-bar-lbl">
                    <span>${item.name}</span>
                    <span>${item.conc} ${item.unit} (${pct}%)</span>
                </div>
                <div class="pred-bar-track">
                    <div class="pred-bar-fill" style="width: ${pct}%; background-color: ${subCat.color};"></div>
                </div>
            `;
            barGrid.appendChild(barItem);
        });
    }

    // Render 5-Day Trend
    const trendContainer = document.getElementById('forecast-5day-container');
    if (trendContainer) {
        trendContainer.innerHTML = '';
        const dayNames = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        // Simulate small weather variances across days
        const weatherVariances = [
            { icon: 'fa-cloud-sun', dWind: 2, dRain: false },
            { icon: 'fa-cloud-showers-heavy', dWind: 6, dRain: true },
            { icon: 'fa-sun', dWind: -4, dRain: false },
            { icon: 'fa-wind', dWind: 10, dRain: false },
            { icon: 'fa-cloud', dWind: 0, dRain: false }
        ];

        weatherVariances.forEach((day, idx) => {
            // Apply delta wind speed & rain factor to prediction
            let forecastWind = Math.max(1, windSpeed + day.dWind);
            let forecastRain = day.dRain ? true : rain;
            
            let fpm2_5 = (traffic * 11) + (industrial * 6) - (forecastWind * 1.2) + temp * 0.15;
            if (winter) fpm2_5 += 14.0;
            if (forecastRain) fpm2_5 -= 18.0;
            fpm2_5 = Math.max(1.5, fpm2_5);
            
            const fAqi = Math.round(calculateAqiIndex(fpm2_5, BREAKPOINTS.pm2_5));
            const fCat = getAqiCategory(fAqi);

            const dayCard = document.createElement('div');
            dayCard.className = 'fore-day-card';
            dayCard.innerHTML = `
                <span class="fore-day-name">${dayNames[idx]}</span>
                <i class="fa-solid ${day.icon} fore-day-icon"></i>
                <div class="fore-day-aqi-badge" style="background-color: ${fCat.color}">${fAqi}</div>
                <span class="fore-day-desc">${fCat.name}</span>
            `;
            trendContainer.appendChild(dayCard);
        });
    }
}

// Preset loadings
function loadPreset(presetName) {
    const tempSlider = document.getElementById('sim-temp');
    const humiditySlider = document.getElementById('sim-humidity');
    const windSlider = document.getElementById('sim-wind');
    const trafficSlider = document.getElementById('sim-traffic');
    const indSlider = document.getElementById('sim-industrial');
    const rainCheckbox = document.getElementById('sim-rain');
    const winterCheckbox = document.getElementById('sim-winter');

    if (presetName === 'sunday') {
        tempSlider.value = 24;
        humiditySlider.value = 50;
        windSlider.value = 16;
        trafficSlider.value = 1; // clear
        indSlider.value = 1;      // closed
        rainCheckbox.checked = false;
        winterCheckbox.checked = false;
    } else if (presetName === 'rushhour') {
        tempSlider.value = 20;
        humiditySlider.value = 75;
        windSlider.value = 5; // stagnant
        trafficSlider.value = 5; // gridlock
        indSlider.value = 3;
        rainCheckbox.checked = false;
        winterCheckbox.checked = false;
    } else if (presetName === 'summer') {
        tempSlider.value = 36; // hot
        humiditySlider.value = 40;
        windSlider.value = 4;
        trafficSlider.value = 4;
        indSlider.value = 4;
        rainCheckbox.checked = false;
        winterCheckbox.checked = false;
    } else if (presetName === 'rain') {
        tempSlider.value = 18;
        humiditySlider.value = 95;
        windSlider.value = 22; // high wind
        trafficSlider.value = 3;
        indSlider.value = 2;
        rainCheckbox.checked = true;
        winterCheckbox.checked = false;
    } else if (presetName === 'factory') {
        tempSlider.value = 22;
        humiditySlider.value = 60;
        windSlider.value = 3; // stagnant
        trafficSlider.value = 2;
        indSlider.value = 5; // peak factories
        rainCheckbox.checked = false;
        winterCheckbox.checked = true;
    }

    updateAIPredictor();
}

// ==========================================
// 9. Leaflet Map Handler
// ==========================================
let leafletMap = null;
let mapMarkers = {};

function initializeMap() {
    const mapNode = document.getElementById('map');
    if (!mapNode) return;

    // Reset loader text
    const loader = document.getElementById('map-loader');
    if (loader) loader.style.display = 'none';

    // Check if Leaflet is defined
    if (typeof L === 'undefined') {
        console.error('Leaflet Map library not loaded.');
        return;
    }

    // Initialize Leaflet Map
    // Coordinates are set around center coordinates
    leafletMap = L.map('map', {
        zoomControl: true,
        scrollWheelZoom: false
    }).setView(MAP_CENTER, 7);

    // Dark styled map tiles (CartoDB Positron Dark)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(leafletMap);

    // Initial station markers
    Object.keys(STATIONS).forEach(id => {
        const station = STATIONS[id];
        const cat = getAqiCategory(station.aqi);

        // Custom pulsing marker icon built in CSS/HTML
        const customIcon = L.divIcon({
            className: 'custom-pulsing-marker',
            iconSize: [24, 24],
            iconAnchor: [12, 12],
            html: `
                <div class="marker-pin-wrapper" id="map-pin-${id}">
                    <div class="marker-inner-circle" style="background-color: ${cat.color};"></div>
                    <div class="marker-pulse-ring" style="background-color: ${cat.color};"></div>
                </div>
            `
        });

        const marker = L.marker(station.coords, { icon: customIcon }).addTo(leafletMap);
        
        // Popup actions
        marker.bindPopup(`
            <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px;">
                <h4 style="margin: 0 0 4px 0; font-size: 13px; font-weight: 700; color: #1f2937;">${station.name}</h4>
                <p style="margin: 0 0 6px 0; font-size: 10px; color: #6b7280;">AQI: <strong>${station.aqi}</strong> (${station.category})</p>
                <button onclick="window.selectStationFromMap('${id}')" style="background: #6366f1; border: none; color: white; padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; cursor: pointer; width: 100%;">Select Node</button>
            </div>
        `);

        mapMarkers[id] = marker;
    });

    // Handle global map selection binding
    window.selectStationFromMap = (id) => {
        showStationDetails(id);
    };

    // Render initial list of stations
    renderStationsList();
}

function updateMapMarkers() {
    if (!leafletMap) return;

    Object.keys(STATIONS).forEach(id => {
        const station = STATIONS[id];
        const cat = getAqiCategory(station.aqi);
        const marker = mapMarkers[id];

        if (marker) {
            // Update DivIcon HTML content dynamically
            const newIcon = L.divIcon({
                className: 'custom-pulsing-marker',
                iconSize: [24, 24],
                iconAnchor: [12, 12],
                html: `
                    <div class="marker-pin-wrapper">
                        <div class="marker-inner-circle" style="background-color: ${cat.color};"></div>
                        <div class="marker-pulse-ring" style="background-color: ${cat.color}; animation-duration: ${station.aqi > 150 ? '0.7s' : '1.5s'};"></div>
                    </div>
                `
            });
            marker.setIcon(newIcon);

            // Update Popup info
            marker.getPopup().setContent(`
                <div style="font-family: 'Plus Jakarta Sans', sans-serif; padding: 4px;">
                    <h4 style="margin: 0 0 4px 0; font-size: 13px; font-weight: 700; color: #1f2937;">${station.name}</h4>
                    <p style="margin: 0 0 6px 0; font-size: 10px; color: #6b7280;">AQI: <strong>${station.aqi}</strong> (${station.category})</p>
                    <button onclick="window.selectStationFromMap('${id}')" style="background: #6366f1; border: none; color: white; padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; cursor: pointer; width: 100%;">Select Node</button>
                </div>
            `);
        }
    });

    renderStationsList();
    
    // If detail pane is active, update values
    const detailActive = document.getElementById('station-detail-active');
    if (detailActive && !detailActive.classList.contains('hidden')) {
        const selectedId = detailActive.getAttribute('data-station-id');
        if (selectedId) showStationDetails(selectedId, true); // update silently without map panning
    }
}

function renderStationsList() {
    const list = document.getElementById('stations-list');
    if (!list) return;

    list.innerHTML = '';
    Object.keys(STATIONS).forEach(id => {
        const st = STATIONS[id];
        const cat = getAqiCategory(st.aqi);

        const row = document.createElement('div');
        row.className = `station-row-item ${STATE.selectedStation === id ? 'active' : ''}`;
        row.innerHTML = `
            <div class="st-row-left">
                <span class="st-row-name">${st.name}</span>
                <span class="st-row-type">${st.type}</span>
            </div>
            <span class="st-row-aqi" style="background-color: ${cat.color}">${st.aqi}</span>
        `;
        row.onclick = () => {
            showStationDetails(id);
        };
        list.appendChild(row);
    });
}

function showStationDetails(id, silentUpdate = false) {
    const placeholder = document.getElementById('station-detail-empty');
    const activeView = document.getElementById('station-detail-active');
    const selectedStation = STATIONS[id];

    if (!activeView || !selectedStation) return;

    if (placeholder) placeholder.classList.add('hidden');
    activeView.classList.remove('hidden');
    activeView.setAttribute('data-station-id', id);

    // Update details values
    document.getElementById('detail-station-name').innerText = selectedStation.name;
    
    const cat = getAqiCategory(selectedStation.aqi);
    const badge = document.getElementById('detail-station-badge');
    badge.innerText = `${cat.name} (${selectedStation.aqi})`;
    badge.style.backgroundColor = cat.color;

    document.getElementById('det-pm25').innerHTML = `${selectedStation.basePollutants.pm2_5} &micro;g/m&sup3;`;
    document.getElementById('det-pm10').innerHTML = `${selectedStation.basePollutants.pm10} &micro;g/m&sup3;`;
    document.getElementById('det-no2').innerHTML = `${selectedStation.basePollutants.no2} &micro;g/m&sup3;`;
    document.getElementById('det-co').innerHTML = `${selectedStation.basePollutants.co} mg/m&sup3;`;

    // Highlight row item in list
    const rows = document.querySelectorAll('.station-row-item');
    rows.forEach(r => r.classList.remove('active'));
    
    // Pan map to marker
    if (!silentUpdate && leafletMap) {
        leafletMap.panTo(selectedStation.coords);
        mapMarkers[id].openPopup();
    }
}

// Inject localized event simulation at station
function injectStationAnomaly(anomalyType) {
    const activeView = document.getElementById('station-detail-active');
    if (!activeView) return;

    const id = activeView.getAttribute('data-station-id');
    const station = STATIONS[id];

    if (!station) return;

    if (anomalyType === 'reset') {
        station.anomaly = null;
        createToast('Normal Operations Resumed', `Station ${station.name} anomaly parameters cleared.`, 'success');
    } else {
        station.anomaly = anomalyType;
        const msg = anomalyType === 'fire' ? 'Simulating local structural fire smoke plumes.' : 'Simulating traffic congestion gridlock.';
        createToast('Anomaly Event Injected', `${station.name}: ${msg}`, 'warning');
    }

    // Force computation tick
    simulationTick();
}

function createToast(title, text, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i>
        <div class="toast-body">
            <span class="toast-title">${title}</span>
            <span class="toast-text">${text}</span>
        </div>
    `;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(50px) scale(0.9)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ==========================================
// 10. Health Advisory checklist UI
// ==========================================
let activeCohort = 'general';

function updateHealthUI() {
    // Read overall simulated AQI
    let currentAqi = 0;
    Object.keys(STATIONS).forEach(id => currentAqi += STATIONS[id].aqi);
    currentAqi = Math.round(currentAqi / 5);

    const contextText = document.getElementById('health-advisor-aqi-context');
    if (contextText) {
        const cat = getAqiCategory(currentAqi);
        contextText.innerHTML = `Overall City AQI: <strong>${currentAqi}</strong> (${cat.name})`;
        contextText.style.color = cat.color;
    }

    // Call dynamic walking features
    updateWalkingFeature();

    const guidelinesContainer = document.getElementById('health-guidelines-list');
    if (!guidelinesContainer) return;

    guidelinesContainer.innerHTML = '';
    
    // Choose advice keys based on current overall AQI
    const guideKey = currentAqi <= 50 ? 'good' : currentAqi <= 100 ? 'moderate' : currentAqi <= 150 ? 'sensitive' : 'unhealthy';
    const cohortItems = HEALTH_GUIDELINES[guideKey][activeCohort];

    cohortItems.forEach(item => {
        const severityClass = currentAqi <= 50 ? 'recommended' : currentAqi <= 100 ? 'caution' : 'danger';
        
        const card = document.createElement('div');
        card.className = `guideline-check-item ${severityClass}`;
        card.innerHTML = `
            <i class="fa-solid ${item.icon}"></i>
            <div class="g-text">
                <span class="g-title">${item.title}</span>
                <span class="g-desc">${item.desc}</span>
            </div>
        `;
        guidelinesContainer.appendChild(card);
    });
}

// ==========================================
// 10.a Pedestrian walking signal & calculator logic
// ==========================================
function getActiveAqiAndPm25() {
    let pm25 = 0;
    let aqi = 0;
    
    if (STATE.selectedStation === 'all') {
        let count = Object.keys(STATIONS).length;
        Object.keys(STATIONS).forEach(id => {
            pm25 += STATIONS[id].basePollutants.pm2_5;
            aqi += STATIONS[id].aqi;
        });
        pm25 = pm25 / count;
        aqi = aqi / count;
    } else {
        const st = STATIONS[STATE.selectedStation];
        if (st) {
            pm25 = st.basePollutants.pm2_5;
            aqi = st.aqi;
        }
    }
    return { aqi: Math.round(aqi), pm25: Math.round(pm25 * 10) / 10 };
}

function updateWalkingFeature() {
    const data = getActiveAqiAndPm25();
    const aqi = data.aqi;

    const redLight = document.getElementById('walk-signal-red');
    const yellowLight = document.getElementById('walk-signal-yellow');
    const greenLight = document.getElementById('walk-signal-green');
    const badge = document.getElementById('walk-status-badge');

    if (!redLight || !yellowLight || !greenLight || !badge) return;

    // Reset active classes
    redLight.classList.remove('active');
    yellowLight.classList.remove('active');
    greenLight.classList.remove('active');
    
    badge.className = 'signal-status-badge';

    if (aqi <= 100) {
        greenLight.classList.add('active');
        badge.classList.add('green');
        badge.innerText = 'WALK SIGNAL IS GREEN (Safe)';
    } else if (aqi <= 150) {
        yellowLight.classList.add('active');
        badge.classList.add('yellow');
        badge.innerText = 'WALK SIGNAL IS YELLOW (Caution)';
    } else {
        redLight.classList.add('active');
        badge.classList.add('red');
        badge.innerText = "WALK SIGNAL IS RED (Don't Walk)";
    }

    updateWalkingCalculator();
}

function updateWalkingCalculator() {
    const durationSlider = document.getElementById('walk-duration');
    const speedSelect = document.getElementById('walk-speed');
    const safetyScoreEl = document.getElementById('calc-safety-score');
    const pm25InhaledEl = document.getElementById('calc-pm25-inhaled');
    const recommendationEl = document.getElementById('calc-recommendation');

    if (!durationSlider || !speedSelect || !safetyScoreEl || !pm25InhaledEl || !recommendationEl) return;

    const duration = parseInt(durationSlider.value);
    const speedType = speedSelect.value;
    const data = getActiveAqiAndPm25();
    const pm25 = data.pm25;
    const aqi = data.aqi;

    // Inhalation rate in Liters/min
    let rate = 20; // brisk walk
    if (speedType === 'leisure') rate = 12;
    else if (speedType === 'jog') rate = 45;

    // Volume of air inhaled in m^3
    const volume = (duration * rate) / 1000;
    // Est PM2.5 inhaled in micrograms
    const inhaledPm25 = Math.round(pm25 * volume * 100) / 100;

    // Safety Score (0 - 100%)
    let safetyScore = 100;
    
    // Deduct for high AQI
    if (aqi > 50) {
        safetyScore -= (aqi - 50) * 0.45;
    }
    // Deduct for duration + PM2.5 exposure
    safetyScore -= inhaledPm25 * 1.8;

    // Speed penalty under high pollution
    if (aqi > 100) {
        if (speedType === 'jog') safetyScore -= 12;
        else if (speedType === 'brisk') safetyScore -= 6;
    }

    safetyScore = Math.max(0, Math.min(100, Math.round(safetyScore)));

    // Update calculator values in the UI
    pm25InhaledEl.innerText = `${inhaledPm25} µg`;
    
    let scoreColor = 'var(--aqi-good)';
    let scoreText = 'Very Safe';
    let recText = 'Excellent conditions for walking. Enjoy your route!';

    if (safetyScore >= 85) {
        scoreColor = 'var(--aqi-good)';
        scoreText = `${safetyScore}% (Very Safe)`;
        recText = 'Enjoy your walk! Ideal atmospheric conditions.';
    } else if (safetyScore >= 70) {
        scoreColor = 'var(--aqi-moderate)';
        scoreText = `${safetyScore}% (Safe)`;
        recText = 'Safe to walk, but sensitive groups should limit duration to under 45 minutes.';
    } else if (safetyScore >= 45) {
        scoreColor = 'var(--aqi-sensitive)';
        scoreText = `${safetyScore}% (Caution)`;
        recText = 'Caution: Elevated pollution. Consider reducing walk duration or wearing a mask.';
    } else {
        scoreColor = 'var(--aqi-unhealthy)';
        scoreText = `${safetyScore}% (Hazardous)`;
        recText = 'Unsafe conditions. Switch to indoor treadmill or postpone the walk.';
    }

    safetyScoreEl.innerText = scoreText;
    safetyScoreEl.style.color = scoreColor;
    recommendationEl.innerText = recText;
}

function setupWalkingFeatureControls() {
    const durationSlider = document.getElementById('walk-duration');
    const durationLabel = document.getElementById('walk-duration-lbl');
    const speedSelect = document.getElementById('walk-speed');

    if (durationSlider) {
        durationSlider.addEventListener('input', () => {
            if (durationLabel) durationLabel.innerText = `${durationSlider.value} mins`;
            updateWalkingCalculator();
        });
    }

    if (speedSelect) {
        speedSelect.addEventListener('change', () => {
            updateWalkingCalculator();
        });
    }
}

// ==========================================
// 11. Core Router & Setup
// ==========================================
function setupRouter() {
    const navItems = document.querySelectorAll('.nav-item');
    const panels = document.querySelectorAll('.panel');

    navItems.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active classes
            navItems.forEach(n => n.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));

            // Add active targets
            btn.classList.add('active');
            
            const targetId = btn.getAttribute('data-target');
            const targetPanel = document.getElementById(`panel-${targetId}`);
            if (targetPanel) {
                targetPanel.classList.add('active');
                STATE.activeTab = targetId;
            }

            // Invalidate leaflet map layout on tab change (required to load map tiles correctly)
            if (targetId === 'map-view' && leafletMap) {
                setTimeout(() => {
                    leafletMap.invalidateSize();
                }, 200);
            }

            // Force refresh of visible visual charts
            if (targetId === 'analytics') {
                setTimeout(() => {
                    updateAnalyticsCharts();
                }, 100);
            }

            if (targetId === 'predictor') {
                updateAIPredictor();
            }
        });
    });

    // Theme Toggle Handler
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const htmlNode = document.documentElement;
            const currentTheme = htmlNode.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            htmlNode.setAttribute('data-theme', newTheme);
            STATE.theme = newTheme;
        });
    }

    // Toggle Notifications Dropdown panel
    const notifBtn = document.getElementById('btn-notifications');
    const notifPanel = document.getElementById('dropdown-notifications');
    if (notifBtn && notifPanel) {
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notifPanel.classList.toggle('show');
        });
        
        document.addEventListener('click', () => {
            notifPanel.classList.remove('show');
        });
    }

    // Dismiss notifications trigger
    const clearAlertsBtn = document.getElementById('btn-clear-alerts');
    if (clearAlertsBtn) {
        clearAlertsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            STATE.notifications = [];
            updateNotificationsUI();
        });
    }

    // Header alert banner dismissal
    const closeBannerBtn = document.getElementById('btn-close-banner');
    const alertBanner = document.getElementById('critical-alert-banner');
    if (closeBannerBtn && alertBanner) {
        closeBannerBtn.addEventListener('click', () => {
            alertBanner.classList.add('hidden');
        });
    }

    // Sidebar Hamburger toggle on mobile
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            sidebar.classList.toggle('show-mobile');
        });
        document.addEventListener('click', () => {
            sidebar.classList.remove('show-mobile');
        });
    }

    // Cohorts navigation selector inside Health tab
    const cohortBtns = document.querySelectorAll('.btn-cohort');
    cohortBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            cohortBtns.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            activeCohort = btn.getAttribute('data-cohort');
            updateHealthUI();
        });
    });

    // Accordions expander inside Health tab
    const accHeaders = document.querySelectorAll('.accordion-header');
    accHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const parent = header.parentElement;
            const isActive = parent.classList.contains('active');
            
            // Close all
            document.querySelectorAll('.accordion-item').forEach(item => item.classList.remove('active'));
            
            if (!isActive) {
                parent.classList.add('active');
            }
        });
    });

    // Search bar filtering station dashboard selections
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            if (query === '') {
                STATE.selectedStation = 'all';
                updateDashboardUI();
                return;
            }
            
            let matchedId = null;
            Object.keys(STATIONS).forEach(id => {
                if (STATIONS[id].name.toLowerCase().includes(query) || 
                    STATIONS[id].id.toLowerCase().includes(query) || 
                    STATIONS[id].type.toLowerCase().includes(query)) {
                    matchedId = id;
                }
            });
            
            if (matchedId) {
                STATE.selectedStation = matchedId;
                updateDashboardUI();
                
                // 1. Update the chart station select dropdown if present
                const chartStationSelect = document.getElementById('chart-station-select');
                if (chartStationSelect) {
                    chartStationSelect.value = matchedId;
                    updateAnalyticsCharts();
                }
                
                // 2. Focus on map marker if map exists
                if (leafletMap && mapMarkers[matchedId]) {
                    // Zoom map closer (zoom 10) and pan
                    leafletMap.setView(STATIONS[matchedId].coords, 10);
                    mapMarkers[matchedId].openPopup();
                    showStationDetails(matchedId, true);
                }
            } else if (query === 'all' || query === 'overall' || query === 'tamil nadu' || query === 'tamilnadu') {
                STATE.selectedStation = 'all';
                updateDashboardUI();
                
                const chartStationSelect = document.getElementById('chart-station-select');
                if (chartStationSelect) {
                    chartStationSelect.value = 'all';
                    updateAnalyticsCharts();
                }

                if (leafletMap) {
                    leafletMap.setView(MAP_CENTER, 7);
                }
            }
        });
    }
}

function setupPredictorControls() {
    const inputs = ['sim-temp', 'sim-humidity', 'sim-wind', 'sim-traffic', 'sim-industrial', 'sim-rain', 'sim-winter'];
    inputs.forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('input', updateAIPredictor);
            if (input.type === 'checkbox') {
                input.addEventListener('change', updateAIPredictor);
            }
        }
    });

    // Preset selector buttons
    const presetBtns = document.querySelectorAll('.btn-preset');
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            presetBtns.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            loadPreset(btn.getAttribute('data-preset'));
        });
    });
}

function setupAnalyticsControls() {
    const refreshTriggerIds = ['chart-pollutant-select', 'chart-timeframe-select', 'chart-station-select'];
    refreshTriggerIds.forEach(id => {
        const select = document.getElementById(id);
        if (select) {
            select.addEventListener('change', updateAnalyticsCharts);
        }
    });

    // Export Data Report simulation
    const btnExport = document.getElementById('btn-export-data');
    if (btnExport) {
        btnExport.addEventListener('click', () => {
            const docText = `AeroShield Sensor Data Report - ${new Date().toLocaleDateString()}\nStations Selected: ${document.getElementById('chart-station-select').value.toUpperCase()}\nAverage values: PM2.5=${STATIONS.downtown.basePollutants.pm2_5} ug/m3.\nReport exported successfully.`;
            
            // Create virtual downloadable file anchor
            const blob = new Blob([docText], { type: 'text/plain' });
            const anchor = document.createElement('a');
            anchor.download = 'aeroshield_sensor_report.txt';
            anchor.href = window.URL.createObjectURL(blob);
            anchor.click();
            createToast('Report Exported', 'Downloaded aeroshield_sensor_report.txt successfully.', 'success');
        });
    }
}

function setupSettingsControls() {
    // Telemetry Simulation speed buttons
    const speedBtns = document.querySelectorAll('.btn-speed-opt');
    speedBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            speedBtns.forEach(s => s.classList.remove('active'));
            btn.classList.add('active');
            
            const speed = btn.getAttribute('data-speed');
            STATE.simulationSpeed = speed;
            
            const sidebarStatus = document.querySelector('.status-text');
            if (sidebarStatus) {
                sidebarStatus.innerText = speed === 'paused' ? 'Feed Paused' : speed === 'demo' ? 'Fast Feeding (10x)' : 'Active Feeding (1x)';
            }
            
            // Reconfigure loop timers if demo speed
            clearInterval(simulationIntervalId);
            const ms = speed === 'demo' ? 1000 : 5000;
            simulationIntervalId = setInterval(simulationTick, ms);

            createToast('Simulation Rate Adjusted', `Ingestion timer speed set to: ${speed.toUpperCase()}`, 'success');
        });
    });

    // Customize Alert Threshold
    const thresholdInput = document.getElementById('setting-alert-threshold');
    if (thresholdInput) {
        thresholdInput.addEventListener('change', (e) => {
            const val = parseInt(e.target.value);
            STATE.alertThreshold = isNaN(val) ? 150 : val;
            createToast('Alert Threshold Configured', `Warning system trigger adjusted to ${STATE.alertThreshold} AQI`, 'success');
        });
    }

    // Chime checkbox toggle
    const chimeCheck = document.getElementById('setting-browser-notifications');
    if (chimeCheck) {
        chimeCheck.addEventListener('change', (e) => {
            STATE.browserNotifications = e.target.checked;
        });
    }

    // Reset Simulation
    const btnReset = document.getElementById('btn-reset-simulation');
    if (btnReset) {
        btnReset.addEventListener('click', () => {
            Object.keys(STATIONS).forEach(id => {
                STATIONS[id].anomaly = null;
            });
            seedHistory();
            createToast('Databases Flushed', 'Simulated telemetry log buffer cleared.', 'success');
            simulationTick();
        });
    }

    // Seed Random Dust Storm
    const btnSeedStorm = document.getElementById('btn-seed-anomaly');
    if (btnSeedStorm) {
        btnSeedStorm.addEventListener('click', () => {
            Object.keys(STATIONS).forEach(id => {
                STATIONS[id].basePollutants.pm10 += 120;
                STATIONS[id].basePollutants.pm2_5 += 45;
            });
            createToast('Environmental Storm Seeded', 'High coarse particulate dust storm detected across city grids.', 'warning');
            simulationTick();
        });
    }

    // Map anomaly injectors detail binds
    const btnFire = document.getElementById('btn-anomaly-fire');
    const btnTraffic = document.getElementById('btn-anomaly-traffic');
    const btnResetNode = document.getElementById('btn-anomaly-reset');

    if (btnFire) btnFire.onclick = () => injectStationAnomaly('fire');
    if (btnTraffic) btnTraffic.onclick = () => injectStationAnomaly('traffic-jam');
    if (btnResetNode) btnResetNode.onclick = () => injectStationAnomaly('reset');
}

// ==========================================
// 12. Dynamic Clock & Date Updater
// ==========================================
function updateClock() {
    const timeNode = document.querySelector('#header-clock .time');
    const dateNode = document.querySelector('#header-clock .date');
    if (!timeNode || !dateNode) return;

    const now = new Date();
    
    // Format Time: HH:MM:SS AM/PM
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; 
    const padHours = String(hours).padStart(2, '0');
    
    timeNode.innerText = `${padHours}:${minutes}:${seconds} ${ampm}`;

    // Format Date (Indian English Standard style): e.g. Tuesday, 14 July 2026
    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    dateNode.innerText = now.toLocaleDateString('en-IN', options);
}

// ==========================================
// 13. Application Bootstrapper
// ==========================================
let simulationIntervalId = null;

// ==========================================
// 14. Secure Login & Session Controls
// ==========================================
function setupLoginControls() {
    const btnLogin = document.getElementById('btn-login');
    const modal = document.getElementById('login-modal');
    const btnClose = document.getElementById('close-login-modal');
    const form = document.getElementById('login-form');
    
    if (!btnLogin || !modal || !btnClose || !form) return;
    
    btnLogin.addEventListener('click', (e) => {
        e.preventDefault();
        if (STATE.isLoggedIn) {
            // Logout logic
            STATE.isLoggedIn = false;
            STATE.username = null;
            
            // Revert header link style & text
            btnLogin.innerText = 'Login';
            btnLogin.style.color = 'var(--text-primary)';
            btnLogin.setAttribute('title', 'Login to AeroShield');
            
            // Revert sidebar status
            const sidebarUser = document.querySelector('.status-user');
            const sidebarStatusText = document.querySelector('.status-text');
            if (sidebarUser) sidebarUser.innerText = "Mugilan's Team";
            if (sidebarStatusText) sidebarStatusText.innerText = 'Developed & Calibrated';
            
            createToast('Logged Out', 'You have been successfully logged out.', 'success');
        } else {
            // Open login modal
            modal.style.display = 'flex';
        }
    });
    
    btnClose.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    // Close modal if user clicks outside of it
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const username = document.getElementById('login-username').value.trim();
        
        // Log in the user
        STATE.isLoggedIn = true;
        STATE.username = username;
        
        // Update header link style & text to Logout
        btnLogin.innerText = 'Logout';
        btnLogin.style.color = '#ef4444'; // Red logout text
        btnLogin.setAttribute('title', 'Logout from session');
        
        // Update sidebar status
        const sidebarUser = document.querySelector('.status-user');
        const sidebarStatusText = document.querySelector('.status-text');
        if (sidebarUser) sidebarUser.innerText = username;
        if (sidebarStatusText) sidebarStatusText.innerText = 'Admin Session Active';
        
        // Hide modal
        modal.style.display = 'none';
        
        // Reset form inputs
        form.reset();
        
        // Trigger Toast
        createToast('Access Granted', `Welcome back, Admin ${username}!`, 'success');
    });
}

window.addEventListener('DOMContentLoaded', () => {
    // 1. Initial Seeding of data history
    seedHistory();

    // 2. Setup structural routers & event listeners
    setupRouter();
    setupPredictorControls();
    setupAnalyticsControls();
    setupSettingsControls();
    setupLoginControls();
    setupWalkingFeatureControls();

    // 3. Initialize visual plugins
    initializeCharts();
    initializeMap();

    // 4. Force initial UI refresh
    updateDashboardUI();
    updateNotificationsUI();
    updateHealthUI();
    
    // Start dynamic clock updater
    updateClock();
    setInterval(updateClock, 1000);

    // 5. Fire up Telemetry Loop (every 5 seconds)
    simulationIntervalId = setInterval(simulationTick, 5000);
});
