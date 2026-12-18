/* ==========================================================
   1. CONFIGURABLE SENSOR THRESHOLDS & VALIDATION HELPERS
   ========================================================== */
const SENSOR_THRESHOLDS = {
    gasElevated: 150,      // Configurable MQ-135 threshold for Elevated status
    gasHigh: 260,          // Configurable MQ-135 threshold for High status
    fillWarning: 50,       // Configurable ultrasonic fill % for Warning
    fillAttention: 85,     // Configurable ultrasonic fill % for Attention Required
    weightHeavy: 15,       // Configurable load threshold (KG) for Heavy status
    weightOverload: 22     // Configurable load threshold (KG) for Overload status
};

function hasValidNumber(val) {
    return val !== undefined && val !== null && val !== "" && Number.isFinite(Number(val));
}

function normalizeTelemetry(raw) {
    if (!raw || typeof raw !== "object") {
        return { level: null, gas: null, weight: null, moisture: null, temp: null };
    }
    return {
        level: hasValidNumber(raw.level) ? Number(raw.level) : null,
        gas: hasValidNumber(raw.gas) ? Number(raw.gas) : null,
        weight: hasValidNumber(raw.weight) ? Number(raw.weight) : null,
        moisture: hasValidNumber(raw.moisture) ? Number(raw.moisture) : null,
        temp: hasValidNumber(raw.temp) ? Number(raw.temp) : null
    };
}

function hasAnyCoreSensor(telemetry) {
    return telemetry.level !== null || telemetry.gas !== null || telemetry.weight !== null;
}

/* Evaluates Air Quality Status, Environmental Alert, and System State strictly from configured rules */
function evaluateSensorStatus(telemetry) {
    const { level, gas, weight } = telemetry;

    // 1. Air Quality Status (MQ-135 sensor reading)
    let airStatus = "Sensor Data Unavailable";
    let airBadge = "Unavailable";
    let airBadgeClass = "badge-warn";
    let airTextClass = "unavailable";
    let airDesc = "MQ-135 sensor data is currently unavailable.";

    if (gas !== null) {
        if (gas >= SENSOR_THRESHOLDS.gasHigh) {
            airStatus = "High";
            airBadge = "High";
            airBadgeClass = "badge-danger";
            airTextClass = "bad";
            airDesc = "High gas response detected. Please inspect the dustbin.";
        } else if (gas >= SENSOR_THRESHOLDS.gasElevated) {
            airStatus = "Elevated";
            airBadge = "Elevated";
            airBadgeClass = "badge-warn";
            airTextClass = "mid";
            airDesc = "Increased gas response detected. Monitoring is recommended.";
        } else {
            airStatus = "Normal";
            airBadge = "Normal";
            airBadgeClass = "badge-safe";
            airTextClass = "good";
            airDesc = "Air-quality sensor reading is within the configured normal range.";
        }
    }

    // 2. System State (derived from available Ultrasonic, MQ-135, and Weight rules)
    let systemState = "Sensor Data Unavailable";
    let systemClass = "unavailable";
    let systemDesc = "Waiting for Firebase sensor readings";

    if (hasAnyCoreSensor(telemetry)) {
        const isHighGas = gas !== null && gas >= SENSOR_THRESHOLDS.gasHigh;
        const isHighFill = level !== null && level >= SENSOR_THRESHOLDS.fillAttention;
        const isOverload = weight !== null && weight >= SENSOR_THRESHOLDS.weightOverload;

        const isElevGas = gas !== null && gas >= SENSOR_THRESHOLDS.gasElevated;
        const isWarnFill = level !== null && level >= SENSOR_THRESHOLDS.fillWarning;
        const isHeavyLoad = weight !== null && weight >= SENSOR_THRESHOLDS.weightHeavy;

        if (isHighGas || isHighFill || isOverload) {
            systemState = "Attention Required";
            systemClass = "bad";
            systemDesc = "Threshold exceeded — inspection recommended";
        } else if (isElevGas || isWarnFill || isHeavyLoad) {
            systemState = "Warning";
            systemClass = "mid";
            systemDesc = "Increased reading — monitoring recommended";
        } else {
            systemState = "Normal";
            systemClass = "good";
            systemDesc = "Sensor readings within normal range";
        }
    }

    // 3. Environmental Alert (general monitoring messages only)
    let envTitle = "Sensor Data Unavailable";
    let envBadge = "Unavailable";
    let envBadgeClass = "badge-warn";
    let envTitleClass = "unavailable";
    let envDesc = "Waiting for live sensor data from Firebase.";
    let envAction = "Check hardware connection or use the Simulation Test Bench.";

    if (systemState === "Attention Required") {
        envTitle = "Attention Required";
        envBadge = "Attention Required";
        envBadgeClass = "badge-danger";
        envTitleClass = "bad";
        envDesc = "Please inspect the bin and ensure adequate ventilation.";
        envAction = "Inspect the bin, check fill level, and ensure adequate ventilation.";
    } else if (systemState === "Warning") {
        envTitle = "Warning";
        envBadge = "Warning";
        envBadgeClass = "badge-warn";
        envTitleClass = "mid";
        envDesc = (gas !== null && gas >= SENSOR_THRESHOLDS.gasElevated)
            ? "An increase in gas sensor response has been detected."
            : "Bin fill level is elevated and approaching capacity.";
        envAction = "Monitor readings and plan routine bin inspection.";
    } else if (systemState === "Normal") {
        envTitle = "Normal";
        envBadge = "Normal";
        envBadgeClass = "badge-safe";
        envTitleClass = "good";
        envDesc = "No unusual sensor response detected.";
        envAction = "Normal monitoring active.";
    }

    return {
        airStatus,
        airBadge,
        airBadgeClass,
        airTextClass,
        airDesc,
        systemState,
        systemClass,
        systemDesc,
        envTitle,
        envBadge,
        envBadgeClass,
        envTitleClass,
        envDesc,
        envAction
    };
}

/* ==========================================================
   2. APPLICATION STATE (LIVE VS SIMULATION SEPARATION)
   ========================================================== */
let dataMode = "unavailable";      // "live" | "simulation" | "unavailable"
let lastLiveTelemetry = null;      // Latest normalized real Firebase reading
let isAutoSimulating = false;
let simInterval = null;
let simStepCounter = 0;

let simTelemetry = {
    level: 0,
    gas: 45,
    weight: 0,
    moisture: 40,
    temp: 24
};

function enterSimulationMode() {
    if (dataMode !== "simulation") {
        resetChartData();
        peakGasLogged = null;
    }
    dataMode = "simulation";
}

function switchToLiveMode() {
    isAutoSimulating = false;
    if (simInterval) {
        clearInterval(simInterval);
        simInterval = null;
    }
    updateSimButtonUI();
    resetChartData();
    peakGasLogged = null;

    if (lastLiveTelemetry && hasAnyCoreSensor(lastLiveTelemetry)) {
        dataMode = "live";
        renderUI(lastLiveTelemetry, "live");
    } else {
        dataMode = "unavailable";
        renderUI(normalizeTelemetry(null), "unavailable");
    }
}

function runSimulationStep() {
    if (!isAutoSimulating) return;
    simStepCounter += 1;
    const phase = simStepCounter % 12;

    if (phase < 4) {
        simTelemetry = {
            level: Math.min(45, 15 + phase * 8),
            gas: 65 + phase * 18,
            weight: Number((2.5 + phase * 1.5).toFixed(1)),
            moisture: 45 + phase * 3,
            temp: 25 + phase
        };
    } else if (phase < 8) {
        simTelemetry = {
            level: Math.min(82, 52 + (phase - 4) * 7),
            gas: 165 + (phase - 4) * 22,
            weight: Number((10.5 + (phase - 4) * 2.0).toFixed(1)),
            moisture: 62 + (phase - 4) * 3,
            temp: 28 + (phase - 4)
        };
    } else {
        simTelemetry = {
            level: Math.min(96, 86 + (phase - 8) * 3),
            gas: 270 + (phase - 8) * 25,
            weight: Number((20.0 + (phase - 8) * 1.4).toFixed(1)),
            moisture: 74,
            temp: 32
        };
    }

    enterSimulationMode();
    syncSliderControls();
    renderUI(simTelemetry, "simulation");
}

function updateSimButtonUI() {
    const btn = document.getElementById("simBtn");
    if (!btn) return;
    if (isAutoSimulating) {
        btn.innerHTML = "Simulation: ON";
        btn.style.background = "#d97706";
    } else {
        btn.innerHTML = "Simulation: OFF";
        btn.style.background = "#34495e";
    }
}

function toggleSimulation() {
    isAutoSimulating = !isAutoSimulating;
    updateSimButtonUI();

    if (isAutoSimulating) {
        enterSimulationMode();
        if (!simInterval) {
            simInterval = setInterval(runSimulationStep, 3500);
        }
        runSimulationStep();
    } else {
        switchToLiveMode();
    }
}

/* Simulation Preset Buttons (SIMULATION ONLY — Local Memory, Never Written to Firebase) */
function manualSet(level, gas, weight) {
    simTelemetry.level = Number(level);
    simTelemetry.gas = Number(gas);
    simTelemetry.weight = Number(weight);

    if (gas >= SENSOR_THRESHOLDS.gasHigh) {
        simTelemetry.moisture = 74;
        simTelemetry.temp = 32;
    } else if (gas >= SENSOR_THRESHOLDS.gasElevated) {
        simTelemetry.moisture = 62;
        simTelemetry.temp = 28;
    } else {
        simTelemetry.moisture = 38;
        simTelemetry.temp = 24;
    }

    enterSimulationMode();
    syncSliderControls();
    renderUI(simTelemetry, "simulation");
}

function applyWastePreset(type) {
    switch (type) {
        case "meat":
            simTelemetry = { level: 75, gas: 310, weight: 16.5, moisture: 78, temp: 33 };
            break;
        case "organic":
            simTelemetry = { level: 60, gas: 185, weight: 12.0, moisture: 68, temp: 29 };
            break;
        case "chemical":
            simTelemetry = { level: 40, gas: 380, weight: 6.8, moisture: 28, temp: 26 };
            break;
        case "recycle":
            simTelemetry = { level: 45, gas: 45, weight: 4.2, moisture: 25, temp: 23 };
            break;
        case "green":
            simTelemetry = { level: 40, gas: 70, weight: 6.5, moisture: 55, temp: 27 };
            break;
        case "empty":
        default:
            simTelemetry = { level: 0, gas: 35, weight: 0, moisture: 30, temp: 24 };
            break;
    }

    enterSimulationMode();
    syncSliderControls();
    renderUI(simTelemetry, "simulation");
}

function onManualSlider() {
    simTelemetry.level = parseInt(document.getElementById("sliderLevel").value, 10);
    simTelemetry.weight = Number(parseFloat(document.getElementById("sliderWeight").value).toFixed(1));
    simTelemetry.gas = parseInt(document.getElementById("sliderGas").value, 10);
    simTelemetry.moisture = parseInt(document.getElementById("sliderMoisture").value, 10);

    enterSimulationMode();
    syncSliderControls();
    renderUI(simTelemetry, "simulation");
}

function syncSliderControls() {
    const slLevel = document.getElementById("sliderLevel");
    const slWeight = document.getElementById("sliderWeight");
    const slGas = document.getElementById("sliderGas");
    const slMoisture = document.getElementById("sliderMoisture");

    if (slLevel) slLevel.value = simTelemetry.level;
    if (slWeight) slWeight.value = simTelemetry.weight;
    if (slGas) slGas.value = simTelemetry.gas;
    if (slMoisture) slMoisture.value = simTelemetry.moisture;

    const l1 = document.getElementById("lblLevel");
    const l2 = document.getElementById("lblWeight");
    const l3 = document.getElementById("lblGas");
    const l4 = document.getElementById("lblMoisture");

    if (l1) l1.innerText = simTelemetry.level + "%";
    if (l2) l2.innerText = simTelemetry.weight + " kg";
    if (l3) l3.innerText = simTelemetry.gas;
    if (l4) l4.innerText = simTelemetry.moisture + "%";
}

function setFirebaseBadge(isOk, text) {
    const b = document.getElementById("fbBadge");
    const d = document.getElementById("fbDot");
    const t = document.getElementById("fbText");
    if (!b) return;
    if (isOk) {
        b.className = "fb-status-badge fb-status-ok";
        if (d) d.innerText = "🟢";
        if (t) t.innerText = text;
    } else {
        b.className = "fb-status-badge fb-status-warn";
        if (d) d.innerText = "⚠️";
        if (t) t.innerText = text;
    }
}

function updateModeIndicators(mode) {
    const liveBadge = document.getElementById("liveBadge");
    const syncStatus = document.getElementById("syncStatus");
    const banner = document.getElementById("modeBanner");
    const bannerText = document.getElementById("modeBannerText");
    const returnBtn = document.getElementById("returnLiveBtn");

    if (mode === "simulation") {
        if (liveBadge) liveBadge.className = "live-badge is-sim";
        if (syncStatus) syncStatus.innerText = "SIMULATION ONLY";
        if (banner) banner.className = "mode-banner mode-banner-sim";
        if (bannerText) {
            bannerText.innerText = "⚠️ Simulation Mode – Displayed readings are simulated, not live hardware measurements.";
        }
        if (returnBtn) returnBtn.style.display = "inline-block";
    } else if (mode === "live") {
        if (liveBadge) liveBadge.className = "live-badge";
        if (syncStatus) syncStatus.innerText = "FIREBASE SENSOR DATA";
        if (banner) banner.className = "mode-banner mode-banner-live";
        if (bannerText) {
            bannerText.innerText = "🟢 Firebase Sensor Data – Showing values received from Firebase (hardware freshness not verified).";
        }
        if (returnBtn) returnBtn.style.display = "none";
    } else {
        if (liveBadge) liveBadge.className = "live-badge is-off";
        if (syncStatus) syncStatus.innerText = "LIVE DATA UNAVAILABLE";
        if (banner) banner.className = "mode-banner mode-banner-off";
        if (bannerText) {
            bannerText.innerText = "📡 Live Sensor Data Unavailable – Waiting for Firebase hardware readings. Use the Test Bench below for simulation.";
        }
        if (returnBtn) returnBtn.style.display = "none";
    }
}

/* ==========================================================
   3. UI RENDERING
   ========================================================== */
let peakGasLogged = null;
let lastAlertTriggerTime = 0;

function renderUI(rawTelemetry, modeOverride) {
    const mode = modeOverride || dataMode;
    const d = normalizeTelemetry(rawTelemetry);
    const evalResult = evaluateSensorStatus(d);
    const simTag = mode === "simulation" ? " (Simulated)" : "";

    updateModeIndicators(mode);

    // 1. Core Metrics
    const elLevel = document.getElementById("level");
    const elGas = document.getElementById("gas");
    const elWeight = document.getElementById("weight");
    const elProgress = document.getElementById("progress");
    const elFillSub = document.getElementById("fillStatusText");
    const elGasSub = document.getElementById("gasIndexText");
    const elWeightSub = document.getElementById("densityText");

    if (elLevel) {
        if (d.level !== null) {
            elLevel.innerText = d.level + "%";
            elLevel.className = "value " + (d.level >= SENSOR_THRESHOLDS.fillAttention ? "bad" : d.level >= SENSOR_THRESHOLDS.fillWarning ? "mid" : "good");
        } else {
            elLevel.innerText = "Sensor Data Unavailable";
            elLevel.className = "value unavailable";
        }
    }
    if (elFillSub) elFillSub.innerText = d.level !== null ? "Ultrasonic sensor reading" + simTag : "Ultrasonic sensor data unavailable";

    if (elGas) {
        if (d.gas !== null) {
            elGas.innerText = String(d.gas);
            elGas.className = "value " + evalResult.airTextClass;
        } else {
            elGas.innerText = "Sensor Data Unavailable";
            elGas.className = "value unavailable";
        }
    }
    if (elGasSub) elGasSub.innerText = d.gas !== null ? "MQ-135 sensor reading" + simTag : "MQ-135 sensor data unavailable";

    if (elWeight) {
        if (d.weight !== null) {
            elWeight.innerText = d.weight + " KG";
            elWeight.className = "value " + (d.weight >= SENSOR_THRESHOLDS.weightOverload ? "bad" : d.weight >= SENSOR_THRESHOLDS.weightHeavy ? "mid" : "good");
        } else {
            elWeight.innerText = "Sensor Data Unavailable";
            elWeight.className = "value unavailable";
        }
    }
    if (elWeightSub) elWeightSub.innerText = (d.weight !== null ? "Load sensor reading" + simTag : "Load sensor not reporting");

    if (elProgress) {
        elProgress.style.width = d.level !== null ? Math.min(100, Math.max(0, d.level)) + "%" : "0%";
    }

    // System State Card
    const statusEl = document.getElementById("status");
    const sysDesc = document.getElementById("systemStatusDesc");
    if (statusEl) {
        statusEl.innerText = evalResult.systemState;
        statusEl.className = "value " + evalResult.systemClass;
    }
    if (sysDesc) {
        sysDesc.innerText = evalResult.systemDesc + (mode === "simulation" ? " (Simulation)" : "");
    }

    // Section Status Badge
    const urgBadge = document.getElementById("urgencyBadge");
    if (urgBadge) {
        urgBadge.innerText = (mode === "simulation" ? "Simulated: " : "Status: ") + evalResult.systemState;
        urgBadge.className = "badge " + evalResult.envBadgeClass;
    }

    // 2. Air Quality Status Card
    const airBadge = document.getElementById("airQualityBadge");
    const airReading = document.getElementById("airQualityReading");
    const airTitle = document.getElementById("airQualityStatusTitle");
    const airDesc = document.getElementById("airQualityDesc");
    const threshSum = document.getElementById("thresholdSummary");

    if (airBadge) {
        airBadge.innerText = evalResult.airBadge;
        airBadge.className = "badge " + evalResult.airBadgeClass;
    }
    if (airReading) {
        airReading.innerText = d.gas !== null ? (d.gas + (mode === "simulation" ? " (Simulated)" : " (Firebase MQ-135)")) : "Sensor Data Unavailable";
    }
    if (airTitle) {
        airTitle.innerText = evalResult.airStatus;
        airTitle.className = evalResult.airTextClass;
    }
    if (airDesc) airDesc.innerText = evalResult.airDesc;
    if (threshSum) {
        threshSum.innerText = `Normal < ${SENSOR_THRESHOLDS.gasElevated} · Elevated ≥ ${SENSOR_THRESHOLDS.gasElevated} and < ${SENSOR_THRESHOLDS.gasHigh} · High ≥ ${SENSOR_THRESHOLDS.gasHigh} (user-configured raw sensor units, not calibrated limits)`;
    }

    // 3. Environmental Alert Card
    const envBadge = document.getElementById("envAlertBadge");
    const envTitle = document.getElementById("envAlertTitle");
    const envDesc = document.getElementById("envAlertDesc");
    const envAction = document.getElementById("envActionNote");

    if (envBadge) {
        envBadge.innerText = evalResult.envBadge;
        envBadge.className = "badge " + evalResult.envBadgeClass;
    }
    if (envTitle) {
        envTitle.innerText = evalResult.envTitle;
        envTitle.className = evalResult.envTitleClass;
    }
    if (envDesc) envDesc.innerText = evalResult.envDesc;
    if (envAction) envAction.innerText = evalResult.envAction;

    // 4. Alerts Tab Indicators & Cards
    const elOdour = document.getElementById("odour");
    const elLoad = document.getElementById("load");
    if (elOdour) {
        elOdour.innerText = evalResult.airStatus;
        elOdour.className = "value " + evalResult.airTextClass;
    }
    if (elLoad) {
        if (d.level === null && d.weight === null) {
            elLoad.innerText = "Sensor Data Unavailable";
            elLoad.className = "value unavailable";
        } else if ((d.weight !== null && d.weight >= SENSOR_THRESHOLDS.weightOverload) || (d.level !== null && d.level >= SENSOR_THRESHOLDS.fillAttention)) {
            elLoad.innerText = "HIGH / FULL";
            elLoad.className = "value bad";
        } else if ((d.weight !== null && d.weight >= SENSOR_THRESHOLDS.weightHeavy) || (d.level !== null && d.level >= SENSOR_THRESHOLDS.fillWarning)) {
            elLoad.innerText = "ELEVATED";
            elLoad.className = "value mid";
        } else {
            elLoad.innerText = "NORMAL";
            elLoad.className = "value good";
        }
    }

    const critBox = document.getElementById("critical");
    if (critBox) {
        if (evalResult.systemState === "Sensor Data Unavailable") {
            critBox.innerText = "Sensor Data Unavailable";
            critBox.className = "value unavailable";
        } else if (evalResult.systemState === "Attention Required") {
            critBox.innerText = "ATTENTION REQUIRED";
            critBox.className = "value flash-red";
        } else if (evalResult.systemState === "Warning") {
            critBox.innerText = "WARNING";
            critBox.className = "value mid";
        } else {
            critBox.innerText = "NORMAL";
            critBox.className = "value good";
        }
    }

    const pAtt = document.getElementById("protocolAttention");
    const pWarn = document.getElementById("protocolWarning");
    const pSafe = document.getElementById("protocolSafe");
    const pUnavail = document.getElementById("protocolUnavailable");

    if (pAtt) pAtt.style.display = evalResult.systemState === "Attention Required" ? "block" : "none";
    if (pWarn) pWarn.style.display = evalResult.systemState === "Warning" ? "block" : "none";
    if (pSafe) pSafe.style.display = evalResult.systemState === "Normal" ? "block" : "none";
    if (pUnavail) pUnavail.style.display = evalResult.systemState === "Sensor Data Unavailable" ? "block" : "none";

    // 5. Compost / Environmental Tab (Only show real moisture/temp when present, or simulated when in simulation mode)
    const elMoist = document.getElementById("moisture");
    const elTemp = document.getElementById("temp");
    const healthEl = document.getElementById("health");
    const elMDesc = document.getElementById("microbialSummary");
    const elCBadge = document.getElementById("compostSuitabilityBadge");
    const elCText = document.getElementById("compostSuitabilityText");

    if (elMoist) {
        if (d.moisture !== null) {
            elMoist.innerText = d.moisture + "%";
            elMoist.className = "value " + (d.moisture < 45 || d.moisture > 78 ? "mid" : "good");
        } else {
            elMoist.innerText = "Sensor Data Unavailable";
            elMoist.className = "value unavailable";
        }
    }
    if (elTemp) {
        if (d.temp !== null) {
            elTemp.innerText = d.temp + "°C";
            elTemp.className = "value " + (d.temp > 40 ? "mid" : "good");
        } else {
            elTemp.innerText = "Sensor Data Unavailable";
            elTemp.className = "value unavailable";
        }
    }

    if (d.moisture !== null && d.temp !== null) {
        let envCond = "NORMAL";
        let envCondClass = "good";
        let envCondDesc = "Moisture and temperature within typical range" + simTag;
        if (d.moisture < 45) {
            envCond = "LOW MOISTURE";
            envCondClass = "mid";
            envCondDesc = "Dry reading (< 45%)" + simTag;
        } else if (d.moisture > 78) {
            envCond = "HIGH MOISTURE";
            envCondClass = "mid";
            envCondDesc = "Wet reading (> 78%)" + simTag;
        }
        if (d.temp > 42) {
            envCond = "ELEVATED TEMP";
            envCondClass = "mid";
            envCondDesc = "Elevated temperature (> 42°C)" + simTag;
        }

        if (healthEl) {
            healthEl.innerText = envCond;
            healthEl.className = "value " + envCondClass;
        }
        if (elMDesc) elMDesc.innerText = envCondDesc;
        if (elCBadge) {
            elCBadge.innerText = mode === "simulation" ? "Simulated Preview" : "Sensors Active";
            elCBadge.className = "badge " + (mode === "simulation" ? "badge-warn" : "badge-safe");
        }
        if (elCText) {
            elCText.innerText = mode === "simulation"
                ? "Simulation Mode: Showing example moisture and temperature values for demonstration."
                : "Live moisture and temperature sensor readings received from hardware.";
        }
    } else {
        if (healthEl) {
            healthEl.innerText = "Sensor Data Unavailable";
            healthEl.className = "value unavailable";
        }
        if (elMDesc) elMDesc.innerText = "Requires moisture & temperature readings";
        if (elCBadge) {
            elCBadge.innerText = "Unavailable";
            elCBadge.className = "badge badge-warn";
        }
        if (elCText) {
            elCText.innerText = "Sensor Data Unavailable — dedicated moisture and temperature sensors are not currently reporting live data.";
        }
    }

    // 6. Analytics Updates
    if (d.gas !== null) {
        if (peakGasLogged === null || d.gas > peakGasLogged) {
            peakGasLogged = d.gas;
        }
    }
    const elPeak = document.getElementById("analyticsPeakGas");
    const elDomA = document.getElementById("analyticsDominant");
    const expEl = document.getElementById("analyticsExposure");

    if (elPeak) {
        if (peakGasLogged !== null) {
            elPeak.innerText = String(peakGasLogged);
            elPeak.className = "value " + (peakGasLogged >= SENSOR_THRESHOLDS.gasHigh ? "bad" : peakGasLogged >= SENSOR_THRESHOLDS.gasElevated ? "mid" : "good");
        } else {
            elPeak.innerText = "Sensor Data Unavailable";
            elPeak.className = "value unavailable";
        }
    }
    if (elDomA) {
        elDomA.innerText = evalResult.airStatus;
        elDomA.className = "value " + evalResult.airTextClass;
    }
    if (expEl) {
        expEl.innerText = evalResult.systemState;
        expEl.className = "value " + evalResult.systemClass;
    }

    // Push to chart ONLY if valid real or simulated readings exist
    if (mode !== "unavailable" && (d.level !== null || d.gas !== null)) {
        pushChartData(d.level, d.gas);
    }

    // Debounced Monitoring Alerts (General messages only, clearly tagged in simulation)
    const now = Date.now();
    if (mode !== "unavailable" && now - lastAlertTriggerTime > 12000) {
        const prefix = mode === "simulation" ? "[SIMULATION] " : "";
        if (evalResult.systemState === "Attention Required") {
            showSMS(`${prefix}⚠️ Attention Required: High sensor response or near-full bin detected. Please inspect the bin.`);
            lastAlertTriggerTime = now;
        }
    }
}

/* ==========================================================
   4. FIREBASE CONFIGURATION & FAILSAFE REALTIME LISTENER
   ========================================================== */
const firebaseConfig = {
    apiKey: "AIzaSyCfS98c3xLnrT50xz9CxNedKLgpkweKE0U",
    authDomain: "wastelume-31f7c.firebaseapp.com",
    databaseURL: "https://wastelume-31f7c-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "wastelume-31f7c"
};

let db = null;
let firebaseAvailable = false;

try {
    if (typeof firebase !== "undefined") {
        firebase.initializeApp(firebaseConfig);
        db = firebase.database();
        firebaseAvailable = true;
        setFirebaseBadge(false, "Connecting to Firebase...");

        db.ref("wastelume").on("value", snap => {
            const raw = snap.val();
            const normalized = normalizeTelemetry(raw);

            if (raw && hasAnyCoreSensor(normalized)) {
                setFirebaseBadge(true, "Firebase: Readings Received");
                lastLiveTelemetry = normalized;

                // Only update dashboard automatically if NOT in simulation mode
                if (dataMode !== "simulation") {
                    dataMode = "live";
                    renderUI(lastLiveTelemetry, "live");
                }
            } else {
                setFirebaseBadge(false, "Firebase: Sensor Data Unavailable");
                lastLiveTelemetry = null;
                if (dataMode !== "simulation") {
                    dataMode = "unavailable";
                    renderUI(normalizeTelemetry(null), "unavailable");
                }
            }
        }, error => {
            setFirebaseBadge(false, "Firebase: Read Error (Check Access)");
            lastLiveTelemetry = null;
            if (dataMode !== "simulation") {
                dataMode = "unavailable";
                renderUI(normalizeTelemetry(null), "unavailable");
            }
        });
    } else {
        setFirebaseBadge(false, "Firebase SDK Unavailable");
    }
} catch (e) {
    setFirebaseBadge(false, "Firebase Offline");
}

/* ==========================================================
   5. MULTI-SERIES CHART.JS ANALYTICS
   ========================================================== */
let labels = [];
let fillData = [];
let gasData = [];
let analyticsChart = null;

function resetChartData() {
    labels.length = 0;
    fillData.length = 0;
    gasData.length = 0;
    if (analyticsChart) {
        analyticsChart.update();
    }
}

function initChartSafe() {
    if (analyticsChart) return;
    const chartCanvas = document.getElementById("chart");
    if (!chartCanvas || typeof Chart === "undefined") return;

    try {
        const chartCtx = chartCanvas.getContext("2d");
        analyticsChart = new Chart(chartCtx, {
            type: "line",
            data: {
                labels: labels,
                datasets: [
                    {
                        label: "Fill Level (%)",
                        data: fillData,
                        borderColor: "#00b894",
                        backgroundColor: "rgba(0,184,148,0.12)",
                        fill: true,
                        tension: 0.35,
                        yAxisID: "y"
                    },
                    {
                        label: "MQ-135 Reading",
                        data: gasData,
                        borderColor: "#e74c3c",
                        backgroundColor: "rgba(231,76,60,0.06)",
                        fill: true,
                        tension: 0.35,
                        yAxisID: "y1"
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                scales: {
                    x: { grid: { display: false } },
                    y: {
                        type: "linear", display: true, position: "left",
                        title: { display: true, text: "Fill %" },
                        min: 0, max: 100
                    },
                    y1: {
                        type: "linear", display: true, position: "right",
                        title: { display: true, text: "MQ-135 Reading" },
                        min: 0, suggestedMax: 600,
                        grid: { drawOnChartArea: false }
                    }
                }
            }
        });
    } catch (err) {
        console.warn("Chart.js initialization notice:", err);
    }
}

function pushChartData(level, gas) {
    if (!analyticsChart) initChartSafe();
    if (!analyticsChart) return;

    if (labels.length > 18) {
        labels.shift();
        fillData.shift();
        gasData.shift();
    }
    labels.push(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    fillData.push(level);
    gasData.push(gas);
    analyticsChart.update();
}

/* ==========================================================
   6. NOTIFICATION & TAB LOGIC
   ========================================================== */
function showSMS(message) {
    const box = document.getElementById("smsBox");
    if (!box) return;
    document.getElementById("smsText").innerText = message;
    document.getElementById("smsTime").innerText = new Date().toLocaleTimeString();
    box.style.display = "block";
    box.style.opacity = "1";
    box.style.transform = "translateX(0)";
    setTimeout(() => {
        box.style.opacity = "0";
        box.style.transform = "translateX(120%)";
        setTimeout(() => { box.style.display = "none"; }, 400);
    }, 4500);
}

function triggerManualDispatchAlert() {
    if (dataMode === "unavailable") {
        showSMS("📡 Sensor Data Unavailable: Connect live hardware or activate Simulation Mode to preview alert notifications.");
        return;
    }
    const activeData = dataMode === "simulation" ? simTelemetry : lastLiveTelemetry;
    const evalResult = evaluateSensorStatus(normalizeTelemetry(activeData));
    const prefix = dataMode === "simulation" ? "[SIMULATION] " : "";
    showSMS(`${prefix}🔔 System State: ${evalResult.systemState} — ${evalResult.envDesc}`);
}

function enterApp() {
    const intro = document.getElementById("intro-page");
    const app = document.getElementById("main-app");

    if (intro) intro.style.display = "none";
    if (app) {
        app.style.display = "block";
        app.style.opacity = "1";
    }

    initChartSafe();

    if (lastLiveTelemetry && hasAnyCoreSensor(lastLiveTelemetry)) {
        dataMode = "live";
        renderUI(lastLiveTelemetry, "live");
    } else {
        dataMode = "unavailable";
        renderUI(normalizeTelemetry(null), "unavailable");
    }
}

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.querySelectorAll("nav button").forEach(b => b.classList.remove("nav-active"));

    const targetPage = document.getElementById(pageId);
    const targetNav = document.getElementById("nav-" + pageId) || document.querySelector(`nav button[onclick*="${pageId}"]`);
    if (targetPage) targetPage.classList.add("active");
    if (targetNav) targetNav.classList.add("nav-active");

    if (pageId === "analytics") {
        setTimeout(() => {
            if (analyticsChart) analyticsChart.resize();
            else initChartSafe();
        }, 50);
    }
}

function openFirebaseGuide() {
    const m = document.getElementById("firebaseModal");
    if (m) m.style.display = "flex";
}
function closeFirebaseGuide() {
    const m = document.getElementById("firebaseModal");
    if (m) m.style.display = "none";
}

/* ==========================================================
   7. FLOATING ECO PARTICLES SYSTEM
   ========================================================== */
const particleContainer = document.getElementById("particle-container");
const particleIcons = ["🍃", "🌿", "♻️", "🍂", "🌱", "📦"];

function createParticle() {
    if (!particleContainer) return;
    const part = document.createElement("div");
    part.innerHTML = particleIcons[Math.floor(Math.random() * particleIcons.length)];
    part.style.position = "fixed";
    part.style.left = Math.random() * 100 + "vw";
    part.style.top = "-60px";
    part.style.fontSize = (Math.random() * 20 + 22) + "px";
    part.style.opacity = "0.65";
    part.style.pointerEvents = "none";
    particleContainer.appendChild(part);

    if (typeof gsap !== "undefined" && gsap.to) {
        gsap.to(part, {
            y: window.innerHeight + 80,
            x: "+=" + (Math.random() * 160 - 80),
            rotation: Math.random() * 360,
            duration: Math.random() * 7 + 6,
            ease: "none",
            onComplete: () => part.remove()
        });
    } else {
        setTimeout(() => part.remove(), 8000);
    }
}
setInterval(createParticle, 1200);

/* ==========================================================
   8. INITIALIZE HONEST DEFAULT STATE
   ========================================================== */
syncSliderControls();
renderUI(normalizeTelemetry(null), "unavailable");
