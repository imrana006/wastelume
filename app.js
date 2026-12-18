        /* ==========================================================
           1. SCIENTIFIC WASTE & ODOUR CLASSIFICATION DATABASE
           ========================================================== */
        const WASTE_PROFILES = {
            MEAT_PROTEIN: {
                key: "MEAT_PROTEIN",
                name: "Spoiled Meat & Protein Waste",
                icon: "🥩",
                desc: "Animal protein putrefaction (poultry, fish, beef, dairy)",
                dominant: "Hydrogen Sulfide (H₂S) & Ammonia (NH₃)",
                smellTitle: "Severe Putrid & Rotten Egg Stench",
                smellDesc: "Intense volatile sulfur & amine compounds with sharp stinging odor.",
                odourLevel: "VERY HIGH",
                toxicity: "HARMFUL / HIGH BACTERIAL RISK",
                toxicityBadge: "badge-danger",
                healthTitle: "Harmful to Humans (Airborne Irritant)",
                healthDesc: "Can induce nausea, headaches, eye & respiratory tract irritation. High risk of pathogenic bacterial transmission.",
                urgency: "CRITICAL IMMEDIATE COLLECTION",
                urgencyBadge: "badge-danger",
                actionRecommendation: "Collect bin within 2 hours. Ventilate area and disinfect container.",
                compostVerdict: "UNSUITABLE FOR REGULAR COMPOST (Attracts vermin & causes anaerobic rot).",
                compostBadge: "badge-danger",
                isHarmful: true
            },
            ORGANIC_FOOD: {
                key: "ORGANIC_FOOD",
                name: "Organic Wet Food Scraps",
                icon: "🍎",
                desc: "Fruits, vegetables, bread, grains, and kitchen leftovers",
                dominant: "Volatile Organic Acids & Mild Methane (CH₄)",
                smellTitle: "Sour / Fermenting Organic Odour",
                smellDesc: "Acidic, vinegary, fermented smell from aerobic/anaerobic microbial activity.",
                odourLevel: "MEDIUM",
                toxicity: "MILD IRRITANT / NON-TOXIC",
                toxicityBadge: "badge-warn",
                healthTitle: "Low Toxicity / Nuisance Odor",
                healthDesc: "Non-hazardous in ventilated spaces. Can cause mild nausea; rapidly breeds fruit flies and gnats.",
                urgency: "COLLECTION RECOMMENDED TODAY",
                urgencyBadge: "badge-warn",
                actionRecommendation: "Collect within 12-24 hours before odor and pest escalation.",
                compostVerdict: "EXCELLENT COMPOST MATERIAL (High organic nitrogen & moisture).",
                compostBadge: "badge-safe",
                isHarmful: false
            },
            CHEMICAL_HAZARD: {
                key: "CHEMICAL_HAZARD",
                name: "Hazardous Chemical / Solvent Waste",
                icon: "☣️",
                desc: "Solvents, paints, cleaning detergents, battery leakage, or chemicals",
                dominant: "Volatile Organic Compounds (VOCs) & Hydrocarbons",
                smellTitle: "Acrid Solvent / Toxic Chemical Vapors",
                smellDesc: "Sharp, pungent synthetic vapor; harsh chemical odor stinging nasal membranes.",
                odourLevel: "HIGH",
                toxicity: "TOXIC / HIGH HAZARD",
                toxicityBadge: "badge-toxic",
                healthTitle: "Dangerous / Toxic Inhalation Risk",
                healthDesc: "Toxic vapors! Can cause acute dizziness, chemical inhalation injury, and mucous membrane damage. Potential fire hazard.",
                urgency: "EMERGENCY HAZARD DISPATCH",
                urgencyBadge: "badge-toxic",
                actionRecommendation: "Do not breathe directly. Evacuate proximity and notify chemical safety officers.",
                compostVerdict: "STRICTLY PROHIBITED (Will kill all compost microbes and contaminate soil).",
                compostBadge: "badge-danger",
                isHarmful: true
            },
            DRY_RECYCLABLE: {
                key: "DRY_RECYCLABLE",
                name: "Dry Clean Recyclables",
                icon: "📦",
                desc: "Clean paper, cardboard, PET plastics, aluminum cans, or glass",
                dominant: "Ambient Clean Air (Zero volatile gas)",
                smellTitle: "Neutral / Low Odour",
                smellDesc: "Inert clean materials with no biological decomposition.",
                odourLevel: "LOW",
                toxicity: "SAFE / NON-TOXIC",
                toxicityBadge: "badge-safe",
                healthTitle: "Completely Safe for Humans",
                healthDesc: "Zero hazardous gases or toxic volatile chemicals detected. Safe for long-term indoor occupancy.",
                urgency: "ROUTINE COLLECTION",
                urgencyBadge: "badge-safe",
                actionRecommendation: "No rush; collect only when physical fill volume reaches 85%.",
                compostVerdict: "NON-BIODEGRADABLE / SEPARATE RECYCLING REQUIRED.",
                compostBadge: "badge-warn",
                isHarmful: false
            },
            GREEN_WASTE: {
                key: "GREEN_WASTE",
                name: "Garden & Green Vegetation",
                icon: "🌿",
                desc: "Fallen leaves, grass clippings, weeds, and small twigs",
                dominant: "Geosmin & Terpenes (Earthy compounds)",
                smellTitle: "Earthy / Natural Compost Odour",
                smellDesc: "Pleasant natural damp forest and soil fragrance.",
                odourLevel: "LOW",
                toxicity: "SAFE / BENEFICIAL",
                toxicityBadge: "badge-safe",
                healthTitle: "Safe & Natural",
                healthDesc: "Completely harmless natural biological material.",
                urgency: "ROUTINE GARDEN CYCLE",
                urgencyBadge: "badge-safe",
                actionRecommendation: "Ideal for outdoor composting pile.",
                compostVerdict: "PREMIUM COMPOST BROWN/GREEN BALANCE.",
                compostBadge: "badge-safe",
                isHarmful: false
            },
            EMPTY_BIN: {
                key: "EMPTY_BIN",
                name: "Empty / Clean Receptacle",
                icon: "🧹",
                desc: "Sanitized container ready for waste disposal",
                dominant: "Fresh Ambient Air",
                smellTitle: "Clean & Odour-Free",
                smellDesc: "No waste presence detected in the sensor chamber.",
                odourLevel: "ZERO",
                toxicity: "SAFE / STERILE",
                toxicityBadge: "badge-safe",
                healthTitle: "Optimal Air Quality",
                healthDesc: "Container clean and ready for usage.",
                urgency: "NO COLLECTION NEEDED",
                urgencyBadge: "badge-safe",
                actionRecommendation: "Normal standby monitoring.",
                compostVerdict: "BIN IS CURRENTLY EMPTY.",
                compostBadge: "badge-safe",
                isHarmful: false
            }
        };

        function diagnoseWasteState(telemetry) {
            let { level, weight, gas, moisture, temp } = telemetry;
            level = Number(level) || 0;
            weight = Number(weight) || 0;
            gas = Number(gas) || 0;
            moisture = Number(moisture) || 35;
            temp = Number(temp) || 24;

            let effectiveGas = gas;
            if (gas > 600) {
                effectiveGas = Math.floor(gas * 0.5);
            }

            if (level < 15 && weight < 1.5 && effectiveGas < 70) {
                return {
                    profile: WASTE_PROFILES.EMPTY_BIN,
                    h2s: "0.0",
                    nh3: 0,
                    ch4: 0,
                    voc: Math.max(5, Math.floor(effectiveGas * 0.15)),
                    confidence: 99
                };
            }

            if (effectiveGas > 260 && moisture < 48) {
                return {
                    profile: WASTE_PROFILES.CHEMICAL_HAZARD,
                    h2s: (Math.random() * 0.8).toFixed(1),
                    nh3: Math.floor(effectiveGas * 0.1),
                    ch4: Math.floor(effectiveGas * 0.08),
                    voc: Math.floor(effectiveGas * 0.82),
                    confidence: 94
                };
            }

            if (effectiveGas > 190 && moisture >= 55 && temp >= 27) {
                const h2sVal = (effectiveGas * 0.05 + Math.random() * 3).toFixed(1);
                return {
                    profile: WASTE_PROFILES.MEAT_PROTEIN,
                    h2s: h2sVal,
                    nh3: Math.floor(effectiveGas * 0.28),
                    ch4: Math.floor(effectiveGas * 0.35),
                    voc: Math.floor(effectiveGas * 0.32),
                    confidence: 96
                };
            }

            if (moisture >= 50 && effectiveGas >= 75) {
                return {
                    profile: WASTE_PROFILES.ORGANIC_FOOD,
                    h2s: (Math.random() * 0.5).toFixed(1),
                    nh3: Math.floor(effectiveGas * 0.12),
                    ch4: Math.floor(effectiveGas * 0.45),
                    voc: Math.floor(effectiveGas * 0.40),
                    confidence: 92
                };
            }

            if (moisture >= 45 && effectiveGas < 90) {
                return {
                    profile: WASTE_PROFILES.GREEN_WASTE,
                    h2s: "0.0",
                    nh3: Math.floor(effectiveGas * 0.08),
                    ch4: Math.floor(effectiveGas * 0.30),
                    voc: Math.floor(effectiveGas * 0.25),
                    confidence: 90
                };
            }

            return {
                profile: WASTE_PROFILES.DRY_RECYCLABLE,
                h2s: "0.0",
                nh3: Math.floor(effectiveGas * 0.05),
                ch4: Math.floor(effectiveGas * 0.08),
                voc: Math.floor(effectiveGas * 0.2),
                confidence: 95
            };
        }

        /* ==========================================================
           2. APPLICATION STATE & LOCAL-FIRST SIMULATION ENGINE
           ========================================================== */
        let isSimulating = true;
        let simInterval = null;
        let agingHourCounter = 14;
        let currentTelemetry = {
            level: 60,
            gas: 190,
            weight: 12.0,
            moisture: 75,
            temp: 30,
            status: "WARNING"
        };

        function runOrganicAgingSimulationStep() {
            agingHourCounter += 2;

            if (agingHourCounter < 8) {
                currentTelemetry.level = Math.min(88, currentTelemetry.level + 4);
                currentTelemetry.weight = (parseFloat(currentTelemetry.weight) + 0.8).toFixed(1);
                currentTelemetry.gas = Math.min(110, currentTelemetry.gas + 8);
                currentTelemetry.moisture = 60;
                currentTelemetry.temp = 25;
            } else if (agingHourCounter < 20) {
                currentTelemetry.level = Math.min(92, currentTelemetry.level + 3);
                currentTelemetry.weight = (parseFloat(currentTelemetry.weight) + 0.5).toFixed(1);
                currentTelemetry.gas = Math.min(230, currentTelemetry.gas + 18);
                currentTelemetry.moisture = 74;
                currentTelemetry.temp = 31;
            } else if (agingHourCounter < 36) {
                currentTelemetry.gas = Math.min(390, currentTelemetry.gas + 25);
                currentTelemetry.moisture = 80;
                currentTelemetry.temp = 36;
                currentTelemetry.level = Math.min(95, currentTelemetry.level + 1);
            } else {
                agingHourCounter = 0;
                currentTelemetry.level = 10;
                currentTelemetry.gas = 40;
                currentTelemetry.weight = 2.0;
                currentTelemetry.moisture = 30;
                currentTelemetry.temp = 24;
                showSMS("🧹 Bin Was Emptied & Sanitized by Custodial Staff");
            }

            syncSliderControls();
            dispatchStateUpdate(currentTelemetry);
        }

        function toggleSimulation() {
            isSimulating = !isSimulating;
            const btn = document.getElementById('simBtn');
            if (isSimulating) {
                btn.innerHTML = "Simulation: ON";
                btn.style.background = "#34495e";
                if (!simInterval) simInterval = setInterval(runOrganicAgingSimulationStep, 3500);
            } else {
                btn.innerHTML = "Simulation: OFF";
                btn.style.background = "#95a5a6";
                if (simInterval) { clearInterval(simInterval); simInterval = null; }
            }
        }

        /* Backward Compatibility with your original buttons: manualSet(level, gas, weight) */
        function manualSet(level, gas, weight) {
            currentTelemetry.level = Number(level);
            currentTelemetry.gas = Number(gas);
            currentTelemetry.weight = Number(weight);
            currentTelemetry.status = (level > 85 ? "FULL" : level > 50 ? "HALF" : "NORMAL");
            
            if (gas > 250) {
                currentTelemetry.moisture = 80;
                currentTelemetry.temp = 34;
            } else if (gas > 100) {
                currentTelemetry.moisture = 65;
                currentTelemetry.temp = 29;
            } else {
                currentTelemetry.moisture = 30;
                currentTelemetry.temp = 23;
            }

            syncSliderControls();
            dispatchStateUpdate(currentTelemetry);
        }

        /* Preset Scenarios */
        function applyWastePreset(type) {
            switch (type) {
                case 'meat':
                    currentTelemetry = { level: 75, gas: 360, weight: 16.5, moisture: 82, temp: 34, status: "CRITICAL" };
                    agingHourCounter = 28;
                    break;
                case 'organic':
                    currentTelemetry = { level: 60, gas: 190, weight: 12.0, moisture: 75, temp: 30, status: "WARNING" };
                    agingHourCounter = 14;
                    break;
                case 'chemical':
                    currentTelemetry = { level: 40, gas: 410, weight: 6.8, moisture: 25, temp: 27, status: "CRITICAL" };
                    agingHourCounter = 0;
                    break;
                case 'recycle':
                    currentTelemetry = { level: 50, gas: 35, weight: 4.2, moisture: 22, temp: 23, status: "NORMAL" };
                    agingHourCounter = 0;
                    break;
                case 'green':
                    currentTelemetry = { level: 65, gas: 70, weight: 8.5, moisture: 54, temp: 32, status: "NORMAL" };
                    agingHourCounter = 0;
                    break;
                case 'empty':
                default:
                    currentTelemetry = { level: 10, gas: 40, weight: 2.0, moisture: 25, temp: 22, status: "NORMAL" };
                    agingHourCounter = 0;
                    break;
            }

            syncSliderControls();
            dispatchStateUpdate(currentTelemetry);
        }

        function onManualSlider() {
            currentTelemetry.level = parseInt(document.getElementById('sliderLevel').value);
            currentTelemetry.weight = parseFloat(document.getElementById('sliderWeight').value).toFixed(1);
            currentTelemetry.gas = parseInt(document.getElementById('sliderGas').value);
            currentTelemetry.moisture = parseInt(document.getElementById('sliderMoisture').value);
            
            document.getElementById('lblLevel').innerText = currentTelemetry.level + "%";
            document.getElementById('lblWeight').innerText = currentTelemetry.weight + " kg";
            document.getElementById('lblGas').innerText = currentTelemetry.gas + " ppm";
            document.getElementById('lblMoisture').innerText = currentTelemetry.moisture + "%";

            dispatchStateUpdate(currentTelemetry);
        }

        function syncSliderControls() {
            const slLevel = document.getElementById('sliderLevel');
            const slWeight = document.getElementById('sliderWeight');
            const slGas = document.getElementById('sliderGas');
            const slMoisture = document.getElementById('sliderMoisture');

            if (slLevel) slLevel.value = currentTelemetry.level;
            if (slWeight) slWeight.value = currentTelemetry.weight;
            if (slGas) slGas.value = currentTelemetry.gas;
            if (slMoisture) slMoisture.value = currentTelemetry.moisture;

            const l1 = document.getElementById('lblLevel');
            const l2 = document.getElementById('lblWeight');
            const l3 = document.getElementById('lblGas');
            const l4 = document.getElementById('lblMoisture');

            if (l1) l1.innerText = currentTelemetry.level + "%";
            if (l2) l2.innerText = currentTelemetry.weight + " kg";
            if (l3) l3.innerText = currentTelemetry.gas + " ppm";
            if (l4) l4.innerText = currentTelemetry.moisture + "%";
        }

        /* Instant UI update and background sync */
        function dispatchStateUpdate(data) {
            const diagnosis = diagnoseWasteState(data);
            const enrichedPayload = {
                level: Number(data.level),
                gas: Number(data.gas),
                weight: Number(data.weight),
                moisture: Number(data.moisture),
                temp: Number(data.temp),
                status: data.level > 85 || data.gas > 260 ? "CRITICAL" : data.level > 50 || data.gas > 140 ? "WARNING" : "NORMAL",
                wasteCategory: diagnosis.profile.name,
                odourLevel: diagnosis.profile.odourLevel,
                smellTitle: diagnosis.profile.smellTitle,
                isHarmful: diagnosis.profile.isHarmful,
                toxicity: diagnosis.profile.toxicity,
                urgency: diagnosis.profile.urgency,
                h2s: diagnosis.h2s,
                nh3: diagnosis.nh3,
                ch4: diagnosis.ch4,
                voc: diagnosis.voc,
                timestamp: Date.now()
            };

            // 1. ALWAYS update local UI immediately
            renderUI(enrichedPayload, diagnosis);

            // 2. Asynchronously sync to Firebase RTDB in background
            if (firebaseAvailable && db) {
                db.ref("wastelume").set(enrichedPayload).then(() => {
                    setFirebaseBadge(true, "Firebase: Live Connected");
                }).catch(err => {
                    setFirebaseBadge(false, "Firebase: Permission Denied (Click for fix)");
                });
            }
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

        /* ==========================================================
           3. UI RENDERING & DIAGNOSTIC VISUALIZATION
           ========================================================== */
        let peakGasLogged = 190;
        let lastAlertTriggerTime = 0;

        function renderUI(d, diagnosisOverride) {
            const diagnosis = diagnosisOverride || diagnoseWasteState(d);
            const prof = diagnosis.profile;

            // 1. Core Metrics
            const elLevel = document.getElementById("level");
            const elGas = document.getElementById("gas");
            const elWeight = document.getElementById("weight");
            const elProgress = document.getElementById("progress");

            if (elLevel) elLevel.innerText = d.level + "%";
            if (elGas) elGas.innerText = d.gas + " PPM";
            if (elWeight) elWeight.innerText = d.weight + " KG";
            if (elProgress) elProgress.style.width = Math.min(100, Math.max(0, d.level)) + "%";

            // Status Styling
            const statusEl = document.getElementById("status");
            if (statusEl) {
                statusEl.innerText = d.status;
                statusEl.className = "value " + (d.status === "CRITICAL" ? "bad" : d.status === "WARNING" ? "mid" : "good");
            }
            
            const sysDesc = document.getElementById("systemStatusDesc");
            if (sysDesc) {
                sysDesc.innerText = d.status === "CRITICAL" ? "Immediate Attention Required" : d.status === "WARNING" ? "Needs attention soon" : "Operational & Balanced";
            }

            // 2. Waste Classification Intelligence Card
            const elIcon = document.getElementById("wasteIcon");
            const elWName = document.getElementById("wasteTypeName");
            const elWDesc = document.getElementById("wasteTypeDesc");
            const elConf = document.getElementById("confidenceBadge");
            const elDecomp = document.getElementById("decompStage");

            if (elIcon) elIcon.innerText = prof.icon;
            if (elWName) elWName.innerText = prof.name;
            if (elWDesc) elWDesc.innerText = prof.desc;
            if (elConf) elConf.innerText = diagnosis.confidence + "% Match";
            if (elDecomp) {
                elDecomp.innerText = prof.key === "EMPTY_BIN" ? "Zero Decomposition" : prof.key === "DRY_RECYCLABLE" ? "Inert / Non-Decomposing" : prof.key === "ORGANIC_FOOD" ? "Active Fermentation (Acidic)" : prof.key === "MEAT_PROTEIN" ? "Anaerobic Putrefaction (High Odour)" : "Chemical Off-Gassing";
            }

            // 3. Odour & Smell Characterization
            const elSTitle = document.getElementById("smellTitle");
            const elSDesc = document.getElementById("smellDesc");
            const elDom = document.getElementById("dominantCompound");
            const odourBadge = document.getElementById("odourBadge");

            if (elSTitle) elSTitle.innerText = prof.smellTitle;
            if (elSDesc) elSDesc.innerText = prof.smellDesc;
            if (elDom) elDom.innerText = prof.dominant;
            
            if (odourBadge) {
                odourBadge.innerText = "Odour: " + prof.odourLevel;
                odourBadge.className = "badge " + (prof.odourLevel === "VERY HIGH" || prof.odourLevel === "HIGH" ? "badge-danger" : prof.odourLevel === "MEDIUM" ? "badge-warn" : "badge-safe");
            }

            // 4. Human Health Toxicity & Hazard Card
            const toxicityBadge = document.getElementById("toxicityBadge");
            if (toxicityBadge) {
                toxicityBadge.innerText = prof.toxicity;
                toxicityBadge.className = "badge " + prof.toxicityBadge;
            }

            const healthTitle = document.getElementById("healthTitle");
            if (healthTitle) {
                healthTitle.innerText = prof.healthTitle;
                healthTitle.className = prof.isHarmful ? "bad" : prof.toxicityBadge === "badge-warn" ? "mid" : "good";
            }
            const elHDesc = document.getElementById("healthDesc");
            const elAction = document.getElementById("actionRecommendation");
            if (elHDesc) elHDesc.innerText = prof.healthDesc;
            if (elAction) elAction.innerText = prof.actionRecommendation;

            // 5. Collection Urgency
            const urgBadge = document.getElementById("urgencyBadge");
            if (urgBadge) {
                urgBadge.innerText = "Dispatch: " + prof.urgency;
                urgBadge.className = "badge " + prof.urgencyBadge;
            }

            // 6. Gas Compound Meters
            const elCH4 = document.getElementById("valCH4");
            const elH2S = document.getElementById("valH2S");
            const elNH3 = document.getElementById("valNH3");
            const elVOC = document.getElementById("valVOC");

            if (elCH4) elCH4.innerText = diagnosis.ch4 + " ppm";
            if (elH2S) elH2S.innerText = diagnosis.h2s + " ppm";
            if (elNH3) elNH3.innerText = diagnosis.nh3 + " ppm";
            if (elVOC) elVOC.innerText = diagnosis.voc + " ppm";

            const bCH4 = document.getElementById("barCH4");
            const bH2S = document.getElementById("barH2S");
            const bNH3 = document.getElementById("barNH3");
            const bVOC = document.getElementById("barVOC");

            if (bCH4) bCH4.style.width = Math.min(100, (diagnosis.ch4 / 150) * 100) + "%";
            if (bH2S) bH2S.style.width = Math.min(100, (diagnosis.h2s / 25) * 100) + "%";
            if (bNH3) bNH3.style.width = Math.min(100, (diagnosis.nh3 / 80) * 100) + "%";
            if (bVOC) bVOC.style.width = Math.min(100, (diagnosis.voc / 250) * 100) + "%";

            // 7. Alerts Indicators
            const elOdour = document.getElementById("odour");
            const elLoad = document.getElementById("load");
            if (elOdour) elOdour.innerText = prof.odourLevel;
            if (elLoad) elLoad.innerText = d.weight > 22 ? "OVERLOAD" : d.weight > 14 ? "HEAVY" : "NORMAL";
            
            let criticalText = "NONE";
            if (prof.isHarmful) {
                criticalText = prof.key === "CHEMICAL_HAZARD" ? "CHEMICAL TOXICITY" : "DANGEROUS ODOUR";
            } else if (d.level > 88) {
                criticalText = "BIN OVERFLOW";
            } else if (d.weight > 22) {
                criticalText = "WEIGHT OVERLOAD";
            }

            const critBox = document.getElementById("critical");
            if (critBox) {
                critBox.innerText = criticalText;
                critBox.className = "value " + (criticalText !== "NONE" ? "flash-red" : "good");
            }

            const pMeat = document.getElementById("protocolMeat");
            const pChem = document.getElementById("protocolChemical");
            const pOrg = document.getElementById("protocolOrganic");
            const pSafe = document.getElementById("protocolSafe");

            if (pMeat) pMeat.style.display = prof.key === "MEAT_PROTEIN" ? "block" : "none";
            if (pChem) pChem.style.display = prof.key === "CHEMICAL_HAZARD" ? "block" : "none";
            if (pOrg) pOrg.style.display = prof.key === "ORGANIC_FOOD" ? "block" : "none";
            if (pSafe) pSafe.style.display = !prof.isHarmful && prof.key !== "ORGANIC_FOOD" ? "block" : "none";

            // 8. Compost Tab Telemetry
            const elMoist = document.getElementById("moisture");
            const elTemp = document.getElementById("temp");
            if (elMoist) elMoist.innerText = d.moisture + "%";
            if (elTemp) elTemp.innerText = d.temp + "°C";

            let compostHealth = "OPTIMAL", compostClass = "good", compostDesc = "Breaking down nicely";
            if (d.moisture < 45) { compostHealth = "TOO DRY"; compostClass = "mid"; compostDesc = "Low moisture slowing bacteria"; }
            else if (d.moisture > 78) { compostHealth = "SATURATED"; compostClass = "mid"; compostDesc = "Excess water risking anaerobic rot"; }
            if (d.temp > 42) { compostHealth = "THERMOPHILIC SPIKE"; compostClass = "mid"; compostDesc = "High heat phase"; }
            if (prof.isHarmful) { compostHealth = "CONTAMINATED"; compostClass = "bad"; compostDesc = "Hazardous compounds present - do not use as soil fertilizer"; }

            const healthEl = document.getElementById("health");
            if (healthEl) {
                healthEl.innerText = compostHealth;
                healthEl.className = "value " + compostClass;
            }
            const elMDesc = document.getElementById("microbialSummary");
            if (elMDesc) elMDesc.innerText = compostDesc;

            const elCBadge = document.getElementById("compostSuitabilityBadge");
            const elCText = document.getElementById("compostSuitabilityText");
            if (elCBadge) {
                elCBadge.innerText = prof.compostBadge === "badge-safe" ? "Ready for Compost" : "Compost Warning";
                elCBadge.className = "badge " + prof.compostBadge;
            }
            if (elCText) elCText.innerText = prof.compostVerdict;

            // 9. Analytics Updates
            if (d.gas > peakGasLogged) { peakGasLogged = d.gas; }
            const elPeak = document.getElementById("analyticsPeakGas");
            const elDomA = document.getElementById("analyticsDominant");
            const expEl = document.getElementById("analyticsExposure");

            if (elPeak) elPeak.innerText = peakGasLogged + " PPM";
            if (elDomA) elDomA.innerText = prof.dominant.split(' ')[0] || "Clean Air";
            if (expEl) {
                expEl.innerText = prof.isHarmful ? "UNHEALTHY" : prof.toxicityBadge === "badge-warn" ? "MODERATE" : "SAFE";
                expEl.className = "value " + (prof.isHarmful ? "bad" : prof.toxicityBadge === "badge-warn" ? "mid" : "good");
            }

            // Chart update
            pushChartData(d.level, d.gas);

            // Automated Health SMS Dispatching (debounced every 12 seconds)
            const now = Date.now();
            if (now - lastAlertTriggerTime > 12000) {
                if (prof.key === "CHEMICAL_HAZARD") {
                    showSMS("🚨 [CRITICAL HAZARD] Chemical Vapors Detected! Inhalation danger - dispatch hazmat team.");
                    lastAlertTriggerTime = now;
                } else if (prof.key === "MEAT_PROTEIN" && d.gas > 280) {
                    showSMS("⚠ [URGENT DISPATCH] Toxic Rotten Meat (H₂S) Stench. High biohazard - collect immediately.");
                    lastAlertTriggerTime = now;
                } else if (d.level > 90) {
                    showSMS("🚨 [OVERFLOW ALERT] Dustbin is 90%+ Full. Routine collection requested.");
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
            if (typeof firebase !== 'undefined') {
                firebase.initializeApp(firebaseConfig);
                db = firebase.database();
                firebaseAvailable = true;
                setFirebaseBadge(false, "Connecting to Firebase...");

                db.ref("wastelume").on("value", snap => {
                    const data = snap.val();
                    if (data) {
                        setFirebaseBadge(true, "Firebase: Live Connected");
                        currentTelemetry = {
                            level: data.level !== undefined ? data.level : 0,
                            gas: data.gas !== undefined ? data.gas : 0,
                            weight: data.weight !== undefined ? data.weight : 0,
                            moisture: data.moisture !== undefined ? data.moisture : 35,
                            temp: data.temp !== undefined ? data.temp : 24,
                            status: data.status || "NORMAL"
                        };
                        syncSliderControls();
                        renderUI(currentTelemetry);
                    }
                }, error => {
                    setFirebaseBadge(false, "Firebase: Permission Denied (Click for fix)");
                });
            } else {
                setFirebaseBadge(false, "Local Mode (No Firebase SDK)");
            }
        } catch (e) {
            setFirebaseBadge(false, "Local Mode (Offline)");
        }

        /* ==========================================================
           5. MULTI-SERIES CHART.JS ANALYTICS
           ========================================================== */
        let labels = [];
        let fillData = [];
        let gasData = [];
        let analyticsChart = null;

        function initChartSafe() {
            if (analyticsChart) return;
            const chartCanvas = document.getElementById('chart');
            if (!chartCanvas || typeof Chart === 'undefined') return;

            try {
                const chartCtx = chartCanvas.getContext('2d');
                analyticsChart = new Chart(chartCtx, {
                    type: 'line',
                    data: {
                        labels: labels,
                        datasets: [
                            {
                                label: 'Fill Volume (%)',
                                data: fillData,
                                borderColor: '#00b894',
                                backgroundColor: 'rgba(0,184,148,0.12)',
                                fill: true,
                                tension: 0.35,
                                yAxisID: 'y'
                            },
                            {
                                label: 'Gas Level (PPM)',
                                data: gasData,
                                borderColor: '#e74c3c',
                                backgroundColor: 'rgba(231,76,60,0.06)',
                                fill: true,
                                tension: 0.35,
                                yAxisID: 'y1'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        interaction: { mode: 'index', intersect: false },
                        scales: {
                            x: { grid: { display: false } },
                            y: {
                                type: 'linear', display: true, position: 'left',
                                title: { display: true, text: 'Fill %' },
                                min: 0, max: 100
                            },
                            y1: {
                                type: 'linear', display: true, position: 'right',
                                title: { display: true, text: 'Gas PPM' },
                                min: 0, max: 500,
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
            labels.push(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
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
            const diag = diagnoseWasteState(currentTelemetry);
            showSMS(`🚨 [MANUAL DISPATCH] Custodial team dispatched for ${diag.profile.name} (${currentTelemetry.level}% Full).`);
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
            applyWastePreset('organic');

            if (isSimulating && !simInterval) {
                simInterval = setInterval(runOrganicAgingSimulationStep, 3500);
            }
        }

        function showPage(pageId) {
            document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
            document.querySelectorAll('nav button').forEach(b => b.classList.remove('nav-active'));
            
            const targetPage = document.getElementById(pageId);
            const targetNav = document.getElementById('nav-' + pageId) || document.querySelector(`nav button[onclick*="${pageId}"]`);
            if (targetPage) targetPage.classList.add('active');
            if (targetNav) targetNav.classList.add('nav-active');

            if (pageId === 'analytics') {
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
        const particleContainer = document.getElementById('particle-container');
        const particleIcons = ['🍃', '🌿', '♻️', '🍂', '🌱', '🍎', '📦'];
        
        function createParticle() {
            if (!particleContainer) return;
            const part = document.createElement('div');
            part.innerHTML = particleIcons[Math.floor(Math.random() * particleIcons.length)];
            part.style.position = 'fixed';
            part.style.left = Math.random() * 100 + 'vw';
            part.style.top = '-60px';
            part.style.fontSize = (Math.random() * 20 + 22) + 'px';
            part.style.opacity = '0.65';
            part.style.pointerEvents = 'none';
            particleContainer.appendChild(part);

            if (typeof gsap !== 'undefined' && gsap.to) {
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
           8. IMMEDIATE INITIALIZATION ON PAGE LOAD (No More Zeros!)
           ========================================================== */
        // Run immediately so the dashboard is NEVER blank or zero!
        renderUI(currentTelemetry);
        syncSliderControls();
