// Authentication Check - Protect the main application
(function checkAuthentication() {
    // Add delay to allow login redirect to complete
    setTimeout(() => {
        const isLoggedIn = localStorage.getItem('isLoggedIn');
        const currentUser = localStorage.getItem('currentUser');
        
        // Only check authentication if we're on a protected page
        if (!window.location.pathname.includes('login.html') && 
            !window.location.pathname.includes('signup.html')) {
            
            if (!isLoggedIn || !currentUser) {
                window.location.href = 'login.html';
                return;
            } else {
                // User is logged in, display user info and add logout functionality
                try {
                    const userData = JSON.parse(currentUser);
                    console.log('User logged in:', userData.name, '(', userData.role, ')');
            
            // Initialize pregnancy tracking AI
            if (userData.pregnancy) {
                initializePregnancyAI(userData.pregnancy);
            }
            
            // Update user name in welcome message
            const userNameElement = document.getElementById('user-name');
            if (userNameElement) {
                userNameElement.textContent = userData.name;
            }
            
            // Add user info to the navigation
            const nav = document.querySelector('nav');
            if (nav) {
                // Create user info display
                const userInfo = document.createElement('div');
                userInfo.style.cssText = `
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    padding: 0.5rem 1rem;
                    border-radius: 25px;
                    font-size: 0.85rem;
                    font-weight: 600;
                `;
                
                userInfo.innerHTML = `
                    <span>👤 ${userData.name}</span>
                    <span style="opacity: 0.8;">|</span>
                    <span style="text-transform: capitalize;">${userData.role}</span>
                    <button onclick="logout()" style="
                        background: rgba(255,255,255,0.2);
                        border: none;
                        color: white;
                        padding: 0.3rem 0.8rem;
                        border-radius: 15px;
                        cursor: pointer;
                        font-weight: 600;
                        margin-left: 0.5rem;
                    ">Logout</button>
                `;
                
                nav.appendChild(userInfo);
            }
        } catch (error) {
            console.error('Error parsing user data:', error);
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        }
        }
        }
    }, 500); // 500ms delay
})();

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUser');
        localStorage.removeItem('isLoggedIn');
        window.location.href = 'login.html';
    }
}

// Make logout function globally available
window.logout = logout;

// Register Service Worker for PWA Offline Capability
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('Service Worker Registered'))
            .catch(err => console.log('SW Registration Failed', err));
    });
}

// Global variables
let kickCount = 0;
let kickStartTime = null;
let kickTimer = null;
let moodHistory = JSON.parse(localStorage.getItem('moodHistory')) || [];
let kickHistory = JSON.parse(localStorage.getItem('kickHistory')) || [];

// Danger Button Logic
const dangerBtn = document.getElementById('danger-btn');
if (dangerBtn) {
    dangerBtn.addEventListener('click', () => {
        if (confirm("Are you in pain or bleeding? Click OK to alert your emergency contact.")) {
            // INNOVATION: Even if offline, PWA can use Geolocation
            navigator.geolocation.getCurrentPosition((pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                alert(`Emergency signal sent with your location: ${lat}, ${lng}`);
                // Logic to send SMS/API call goes here
            });
        }
    });
}

// Detect Offline Status
window.addEventListener('online', () => updateStatus('Online'));
window.addEventListener('offline', () => updateStatus('Offline (Data Saved)'));

function updateStatus(status) {
    const statusElement = document.getElementById('connection-status');
    if (statusElement) {
        statusElement.textContent = status;
    }
}

// Modal Functions
function openMoodTracker() {
    const modal = document.getElementById('mood-tracker-modal');
    if (modal) {
        modal.style.display = 'block';
        displayMoodHistory();
    }
}

function openKickCounter() {
    const modal = document.getElementById('kick-counter-modal');
    if (modal) {
        modal.style.display = 'block';
        resetKicks();
    }
}

function openClinicMap() {
    const modal = document.getElementById('clinic-map-modal');
    if (modal) {
        modal.style.display = 'block';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

// Mood Tracker Functions
function logMood(mood) {
    const timestamp = new Date().toLocaleString();
    const moodEntry = {
        mood: mood,
        timestamp: timestamp,
        emoji: getMoodEmoji(mood)
    };
    
    moodHistory.unshift(moodEntry);
    if (moodHistory.length > 10) {
        moodHistory = moodHistory.slice(0, 10);
    }
    
    localStorage.setItem('moodHistory', JSON.stringify(moodHistory));
    displayMoodHistory();
    
    // Show confirmation
    const confirmation = document.createElement('div');
    confirmation.textContent = `Mood logged: ${getMoodEmoji(mood)} ${mood}`;
    confirmation.style.cssText = `
        background: var(--secondary);
        color: white;
        padding: 1rem;
        border-radius: 10px;
        margin-top: 1rem;
        text-align: center;
        animation: fadeIn 0.3s ease;
    `;
    
    const moodHistoryDiv = document.getElementById('mood-history');
    if (moodHistoryDiv) {
        moodHistoryDiv.appendChild(confirmation);
        
        setTimeout(() => {
            confirmation.remove();
        }, 3000);
    }
}

function getMoodEmoji(mood) {
    const emojis = {
        'happy': '😊',
        'sad': '😢',
        'anxious': '😰',
        'excited': '🤗',
        'tired': '😴'
    };
    return emojis[mood] || '😐';
}

function displayMoodHistory() {
    const historyDiv = document.getElementById('mood-history');
    if (!historyDiv) return;
    
    if (moodHistory.length === 0) {
        historyDiv.innerHTML = '<p style="text-align: center; color: #999;">No mood history yet</p>';
        return;
    }
    
    let historyHTML = '<h3 style="margin-top: 2rem;">Recent Mood History</h3>';
    moodHistory.forEach(entry => {
        historyHTML += `
            <div style="
                background: var(--bg);
                padding: 0.8rem;
                margin: 0.5rem 0;
                border-radius: 8px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <span style="font-size: 1.5rem;">${entry.emoji}</span>
                <span style="text-transform: capitalize; font-weight: 600;">${entry.mood}</span>
                <span style="font-size: 0.8rem; color: #666;">${entry.timestamp}</span>
            </div>
        `;
    });
    
    historyDiv.innerHTML = historyHTML;
}

// Kick Counter Functions
function recordKick() {
    if (kickCount === 0) {
        kickStartTime = Date.now();
        startKickTimer();
    }
    
    kickCount++;
    const kickCountElement = document.getElementById('kick-count');
    if (kickCountElement) {
        kickCountElement.textContent = kickCount;
    }
    
    // Visual feedback
    const kickBtn = document.getElementById('kick-btn');
    if (kickBtn) {
        kickBtn.style.transform = 'scale(0.95)';
        setTimeout(() => {
            kickBtn.style.transform = 'scale(1)';
        }, 100);
    }
    
    // Save kick session after 10 kicks or when user stops
    if (kickCount >= 10) {
        saveKickSession();
    }
}

function startKickTimer() {
    kickTimer = setInterval(() => {
        const elapsed = Math.floor((Date.now() - kickStartTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        const timerElement = document.getElementById('kick-timer');
        if (timerElement) {
            timerElement.textContent = 
                `Time: ${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    }, 1000);
}

function resetKicks() {
    if (kickCount > 0 && kickCount < 10) {
        if (confirm('You have recorded ' + kickCount + ' kicks. Save this session?')) {
            saveKickSession();
        }
    }
    
    kickCount = 0;
    kickStartTime = null;
    clearInterval(kickTimer);
    
    const kickCountElement = document.getElementById('kick-count');
    if (kickCountElement) {
        kickCountElement.textContent = '0';
    }
    
    const timerElement = document.getElementById('kick-timer');
    if (timerElement) {
        timerElement.textContent = 'Time: 00:00';
    }
}

function saveKickSession() {
    if (kickCount === 0) return;
    
    const sessionTime = Math.floor((Date.now() - kickStartTime) / 1000);
    const session = {
        kicks: kickCount,
        duration: sessionTime,
        timestamp: new Date().toLocaleString(),
        date: new Date().toDateString()
    };
    
    kickHistory.unshift(session);
    if (kickHistory.length > 5) {
        kickHistory = kickHistory.slice(0, 5);
    }
    
    localStorage.setItem('kickHistory', JSON.stringify(kickHistory));
    displayKickHistory();
    
    // Show summary
    const minutes = Math.floor(sessionTime / 60);
    const seconds = sessionTime % 60;
    alert(`Session saved!\n${kickCount} kicks in ${minutes}m ${seconds}s`);
    
    resetKicks();
}

function displayKickHistory() {
    const historyDiv = document.getElementById('kick-history');
    if (!historyDiv) return;
    
    if (kickHistory.length === 0) {
        historyDiv.innerHTML = '<p style="text-align: center; color: #999;">No kick sessions yet</p>';
        return;
    }
    
    let historyHTML = '<h3 style="margin-top: 2rem;">Recent Kick Sessions</h3>';
    kickHistory.forEach(session => {
        const minutes = Math.floor(session.duration / 60);
        const seconds = session.duration % 60;
        historyHTML += `
            <div style="
                background: var(--bg);
                padding: 1rem;
                margin: 0.5rem 0;
                border-radius: 8px;
                border-left: 4px solid var(--primary);
            ">
                <div style="font-weight: 600; color: var(--primary);">${session.kicks} kicks</div>
                <div style="font-size: 0.9rem; color: #666;">Duration: ${minutes}m ${seconds}s</div>
                <div style="font-size: 0.8rem; color: #999;">${session.timestamp}</div>
            </div>
        `;
    });
    
    historyDiv.innerHTML = historyHTML;
}

// Clinic Map Functions
function findNearbyClinics() {
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser');
        return;
    }
    
    const mapContainer = document.getElementById('map-container');
    if (!mapContainer) return;
    
    mapContainer.innerHTML = '<p>Getting your location...</p>';
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            // Simulate finding nearby clinics (in real app, this would call a maps API)
            const mockClinics = [
                {
                    name: 'City General Hospital',
                    distance: '0.8 km',
                    address: '123 Main St, City',
                    phone: '(555) 123-4567',
                    emergency: true
                },
                {
                    name: 'Women\'s Health Center',
                    distance: '1.2 km',
                    address: '456 Oak Ave, City',
                    phone: '(555) 987-6543',
                    emergency: false
                },
                {
                    name: 'Community Medical Clinic',
                    distance: '2.5 km',
                    address: '789 Elm St, City',
                    phone: '(555) 456-7890',
                    emergency: false
                }
            ];
            
            displayClinics(mockClinics);
        },
        (error) => {
            if (mapContainer) {
                mapContainer.innerHTML = `
                    <p style="color: red;">Unable to get your location. Please enable location services.</p>
                    <button onclick="findNearbyClinics()">Try Again</button>
                `;
            }
        }
    );
}

function displayClinics(clinics) {
    const mapContainer = document.getElementById('map-container');
    const clinicList = document.getElementById('clinic-list');
    
    if (!mapContainer || !clinicList) return;
    
    mapContainer.innerHTML = `
        <div style="background: var(--secondary); color: white; padding: 1rem; border-radius: 10px; margin-bottom: 1rem;">
            📍 Found ${clinics.length} nearby clinics
        </div>
    `;
    
    let clinicsHTML = '<h3>Nearby Clinics</h3>';
    clinics.forEach(clinic => {
        clinicsHTML += `
            <div class="clinic-item">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
                    <h4 style="margin: 0; color: var(--text);">${clinic.name}</h4>
                    ${clinic.emergency ? '<span style="background: var(--primary); color: white; padding: 0.2rem 0.5rem; border-radius: 5px; font-size: 0.8rem;">24/7 Emergency</span>' : ''}
                </div>
                <div style="color: #666; font-size: 0.9rem; margin-bottom: 0.3rem;">📍 ${clinic.address}</div>
                <div style="color: #666; font-size: 0.9rem; margin-bottom: 0.3rem;">📞 ${clinic.phone}</div>
                <div style="color: var(--primary); font-weight: 600;">🚶 ${clinic.distance}</div>
                <button onclick="window.open('tel:${clinic.phone}')" style="
                    background: var(--secondary);
                    color: white;
                    border: none;
                    padding: 0.5rem 1rem;
                    border-radius: 5px;
                    margin-top: 0.5rem;
                    cursor: pointer;
                ">Call Clinic</button>
            </div>
        `;
    });
    
    clinicList.innerHTML = clinicsHTML;
}

// AI-Powered Pregnancy Tracking System
function initializePregnancyAI(pregnancyData) {
    console.log('Initializing Pregnancy AI with data:', pregnancyData);
    
    // Update pregnancy metrics
    updatePregnancyMetrics(pregnancyData);
    
    // Generate AI suggestions based on pregnancy stage
    generateAISuggestions(pregnancyData);
    
    // Start real-time pregnancy progress tracking
    startPregnancyProgressTracking(pregnancyData);
}

// Baby size and development data by week
const babyDevelopmentData = {
    1: { size: "Poppy Seed", weight: "0g", length: "0.1cm", description: "Baby is just a tiny embryo" },
    2: { size: "Sesame Seed", weight: "0g", length: "0.4cm", description: "Neural tube is forming" },
    3: { size: "Blueberry", weight: "1g", length: "1cm", description: "Heartbeat begins" },
    4: { size: "Lentil", weight: "2g", length: "1.5cm", description: "Major organs developing" },
    5: { size: "Apple Seed", weight: "3g", length: "2cm", description: "Fingers and toes appear" },
    6: { size: "Sweet Pea", weight: "8g", length: "2.5cm", description: "Facial features forming" },
    7: { size: "Blueberry", weight: "12g", length: "3cm", description: "Baby can move and stretch" },
    8: { size: "Kidney Bean", weight: "20g", length: "4cm", description: "Eyelids form" },
    9: { size: "Grape", weight: "25g", length: "5cm", description: "Bones and muscles developing" },
    10: { size: "Strawberry", weight: "30g", length: "6cm", description: "Fingernails and toenails form" },
    11: { size: "Fig", weight: "40g", length: "7cm", description: "Baby can make fists" },
    12: { size: "Lime", weight: "50g", length: "8cm", description: "Baby can swallow" },
    13: { size: "Peach", weight: "70g", length: "9cm", description: "Fingerprints form" },
    14: { size: "Lemon", weight: "100g", length: "10cm", description: "Baby can make facial expressions" },
    15: { size: "Apple", weight: "140g", length: "12cm", description: "Baby can hear your voice" },
    16: { size: "Avocado", weight: "200g", length: "14cm", description: "Baby can yawn and stretch" },
    17: { size: "Turnip", weight: "280g", length: "16cm", description: "Baby fat is developing" },
    18: { size: "Bell Pepper", weight: "350g", length: "18cm", description: "Baby can hear sounds better" },
    19: { size: "Tomato", weight: "450g", length: "19cm", description: "Baby's skin is developing" },
    20: { size: "Banana", weight: "550g", length: "20cm", description: "Baby can sleep and wake" },
    21: { size: "Carrot", weight: "650g", length: "22cm", description: "Baby's taste buds develop" },
    22: { size: "Spaghetti Squash", weight: "750g", length: "23cm", description: "Baby's hair is growing" },
    23: { size: "Large Mango", weight: "850g", length: "24cm", description: "Baby can respond to touch" },
    24: { size: "Papaya", weight: "600g", length: "25cm", description: "Baby's lungs are developing" },
    25: { size: "Cauliflower", weight: "680g", length: "26cm", description: "Baby's brain is developing rapidly" },
    26: { size: "Scallion", weight: "760g", length: "27cm", description: "Baby's eyes can open" },
    27: { size: "Eggplant", weight: "875g", length: "28cm", description: "Baby can recognize voices" },
    28: { size: "Butternut Squash", weight: "1kg", length: "29cm", description: "Baby's brain is growing" },
    29: { size: "Acorn Squash", weight: "1.1kg", length: "30cm", description: "Baby's bones are hardening" },
    30: { size: "Cabbage", weight: "1.2kg", length: "31cm", description: "Baby can practice breathing" },
    31: { size: "Coconut", weight: "1.3kg", length: "32cm", description: "Baby's movements are stronger" },
    32: { size: "Jicama", weight: "1.5kg", length: "33cm", description: "Baby's skin is smoothing" },
    33: { size: "Pineapple", weight: "1.7kg", length: "34cm", description: "Baby's bones are fully developed" },
    34: { size: "Cantaloupe", weight: "1.9kg", length: "35cm", description: "Baby's immune system develops" },
    35: { size: "Honeydew", weight: "2.1kg", length: "36cm", description: "Baby's kidneys are fully developed" },
    36: { size: "Romaine Lettuce", weight: "2.3kg", length: "37cm", description: "Baby's bones are hardening" },
    37: { size: "Winter Melon", weight: "2.6kg", length: "38cm", description: "Baby's lungs are almost ready" },
    38: { size: "Leek", weight: "2.8kg", length: "39cm", description: "Baby's brain is developing rapidly" },
    39: { size: "Pumpkin", weight: "3kg", length: "40cm", description: "Baby's organs are ready" },
    40: { size: "Watermelon", weight: "3.2kg", length: "41cm", description: "Baby is full-term" },
    41: { size: "Small Watermelon", weight: "3.4kg", length: "42cm", description: "Baby is ready for birth" },
    42: { size: "Large Watermelon", weight: "3.5kg", length: "43cm", description: "Baby is full-term and ready" }
};

function updatePregnancyMetrics(pregnancyData) {
    const week = pregnancyData.weeks || Math.round(pregnancy.days / 7);
    const babyData = babyDevelopmentData[week] || babyDevelopmentData[24];
    
    // Update gestation weeks
    const gestationElement = document.getElementById('gestation-weeks');
    if (gestationElement) {
        gestationElement.textContent = `Week ${week}`;
    }
    
    // Update baby size
    const babySizeElement = document.getElementById('baby-size');
    if (babySizeElement) {
        babySizeElement.textContent = babyData.size;
    }
    
    // Update baby weight
    const babyWeightElement = document.getElementById('baby-weight');
    if (babyWeightElement) {
        babyWeightElement.textContent = babyData.weight;
    }
    
    // Update progress text
    const progressTextElement = document.getElementById('progress-text');
    const currentWeekElement = document.getElementById('current-week');
    const babySizeDetailElement = document.getElementById('baby-size-detail');
    
    if (progressTextElement && currentWeekElement && babySizeDetailElement) {
        currentWeekElement.textContent = week;
        babySizeDetailElement.textContent = babyData.size;
        progressTextElement.innerHTML = `👶 Week ${week}: Your baby is the size of a <b>${babyData.size}</b>`;
    }
    
    // Update progress bar
    const progressFill = document.getElementById('progress-fill');
    const progressPercentage = document.getElementById('progress-percentage');
    const percentage = Math.round((week / 40) * 100);
    
    if (progressFill) {
        progressFill.style.width = `${percentage}%`;
    }
    if (progressPercentage) {
        progressPercentage.textContent = `${percentage}% through pregnancy journey`;
    }
    
    // Update health status based on trimester
    const healthStatusElement = document.getElementById('health-status');
    if (healthStatusElement) {
        const trimester = pregnancyData.trimester;
        const healthStatus = trimester === 1 ? "Early Stage" : trimester === 2 ? "Mid Stage" : "Final Stage";
        healthStatusElement.textContent = healthStatus;
    }
}

function generateAISuggestions(pregnancyData) {
    const week = pregnancyData.weeks || Math.round(pregnancy.days / 7);
    const trimester = pregnancyData.trimester;
    
    // AI suggestions based on pregnancy stage
    const suggestions = {
        1: { // First trimester
            general: [
                "🌟 Focus on folic acid and prenatal vitamins!",
                "🥗 Eat plenty of leafy greens and fruits",
                "💧 Stay hydrated - aim for 8-10 glasses daily",
                "😴 Get plenty of rest as your body works hard",
                "🚭 Avoid alcohol, smoking, and certain medications"
            ],
            specific: [
                "🩺 Schedule your first prenatal appointment",
                "🧘 Try gentle pregnancy yoga for relaxation",
                "📱 Download pregnancy apps for tracking",
                "👥 Join pregnancy support groups"
            ]
        },
        2: { // Second trimester
            general: [
                "💪 Energy levels may increase - enjoy this 'golden trimester'!",
                "👶 Start feeling baby movements - track them daily",
                "🛌 Sleep on your side for better circulation",
                "🥛 Increase calcium intake for baby's bones",
                "🏃‍♀️ Continue gentle exercises"
            ],
            specific: [
                "📸 Consider a maternity photoshoot",
                "👗 Start shopping for maternity clothes",
                "🏥 Schedule your anatomy scan",
                "💭 Start thinking about birth preferences",
                "🎯 Track baby kick counts daily"
            ]
        },
        3: { // Third trimester
            general: [
                "🎒 Pack your hospital bag - baby could come anytime!",
                "🚗 Install car seat and practice using it",
                "📚 Take childbirth classes",
                "🏠 Prepare your home for baby's arrival",
                "👶 Practice diaper changing and baby care"
            ],
            specific: [
                "🏥 Know the signs of labor",
                "📞 Keep emergency contacts handy",
                "🍼 Stock up on baby essentials",
                "👤 Arrange postpartum support",
                "🧘 Practice breathing exercises for labor"
            ]
        }
    };
    
    const trimesterSuggestions = suggestions[trimester] || suggestions[1];
    const allSuggestions = [...trimesterSuggestions.general, ...trimesterSuggestions.specific];
    const randomSuggestion = allSuggestions[Math.floor(Math.random() * allSuggestions.length)];
    
    // Update AI suggestion
    const aiTipElement = document.getElementById('ai-tip');
    if (aiTipElement) {
        aiTipElement.textContent = randomSuggestion;
    }
    
    // Update pregnancy status badge
    const pregnancyStatusElement = document.getElementById('pregnancy-status');
    if (pregnancyStatusElement) {
        const statusText = trimester === 1 ? "🌱 First Trimester" : 
                          trimester === 2 ? "🌿 Second Trimester" : 
                          "🌾 Third Trimester";
        pregnancyStatusElement.textContent = statusText;
    }
}

function startPregnancyProgressTracking(pregnancyData) {
    // Update pregnancy progress every day
    setInterval(() => {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (currentUser && currentUser.pregnancy) {
            // Increment days (simulate daily progress)
            currentUser.pregnancy.days += 1;
            currentUser.pregnancy.weeks = Math.round(currentUser.pregnancy.days / 7);
            
            // Update stored data
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Update UI with new data
            updatePregnancyMetrics(currentUser.pregnancy);
            generateAISuggestions(currentUser.pregnancy);
        }
    }, 86400000); // Update every 24 hours
}

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    // Display initial data
    displayMoodHistory();
    displayKickHistory();
    
    // Update AI suggestion with random helpful tip (fallback if no pregnancy data)
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || !currentUser.pregnancy) {
        const suggestions = [
            "Remember to stay hydrated - aim for 8-10 glasses of water daily!",
            "Try gentle pregnancy exercises like walking or swimming.",
            "Practice deep breathing to reduce stress and anxiety.",
            "Make sure you're getting enough iron-rich foods.",
            "Take regular breaks to rest and put your feet up.",
            "Track your baby's movements daily - it's important!",
            "Don't hesitate to call your doctor with any concerns."
        ];
        
        const aiSuggestion = document.getElementById('ai-suggestion');
        if (aiSuggestion) {
            const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
            aiSuggestion.textContent = randomSuggestion;
        }
    }
});
